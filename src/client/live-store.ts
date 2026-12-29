import type { Content } from "@/domain/content";
import { applyCommand, soldOutItems, type Command, type Restaurant } from "@/domain/restaurant";
import type { ApiError, FullSnapshot, Snapshot } from "@/shared/protocol";
import type { RestaurantApi } from "./api";

export type Connection =
  | "live"
  /** Requests are failing; retrying by itself. */
  | "offline"
  /** The server no longer knows this screen (a staff session ended). It stops asking until reloaded. */
  | "signed_out";

export type LiveView = {
  /** The server's state with this device's unconfirmed commands already applied. */
  restaurant: Restaurant;
  /** The restaurant's facts and menu as the owner last published them. */
  content: Content;
  /** Ids of the dishes that cannot be ordered now. */
  soldOut: readonly string[];
  /** Ids of orders that the server has not confirmed yet. */
  sending: ReadonlySet<string>;
  connection: Connection;
  problem: ApiError | null;
};

export type LiveStore = ReturnType<typeof createLiveStore>;

export const POLL_MS = 1_700;
const MAX_BACKOFF_MS = 30_000;
const SEND_RETRY_MS = [400, 1_500];

type Pending = { command: Command; at: number };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Keeps one screen in step with the server. Commands show at once by running the same domain
 * function the server runs, then the server's answer replaces the guess.
 */
export function createLiveStore(options: { snapshot: FullSnapshot; api: RestaurantApi }) {
  const { api } = options;
  let server: Pick<Snapshot, "version" | "state"> = options.snapshot;
  let published = options.snapshot.published;
  let pending: readonly Pending[] = [];
  let connection: Connection = "live";
  let problem: ApiError | null = null;

  let clockOffset = options.snapshot.now - Date.now();
  let clock = options.snapshot.now;
  let queue: Promise<unknown> = Promise.resolve();
  let pollTimer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let running = false;

  const listeners = new Set<() => void>();
  const clockListeners = new Set<() => void>();
  let clockTimer: ReturnType<typeof setInterval> | undefined;

  const buildView = (): LiveView => {
    const { content } = published;
    const restaurant = pending.reduce((state, { command, at }) => {
      const outcome = applyCommand(state, command, at, content);
      return outcome.ok ? outcome.state : state;
    }, server.state);
    return {
      restaurant,
      content,
      soldOut: soldOutItems(restaurant, content.menu),
      sending: new Set(
        pending.flatMap(({ command }) => (command.type === "placeOrder" ? [command.orderId] : [])),
      ),
      connection,
      problem,
    };
  };
  let view = buildView();

  const emit = () => {
    view = buildView();
    for (const listener of listeners) listener();
  };

  const now = () => Date.now() + clockOffset;

  const known = () => ({ restaurant: server.version, content: published.version });

  // Answers can arrive out of order; an older one must never undo a newer one. The restaurant and
  // the content change independently.
  const accept = (snapshot: Snapshot) => {
    if (snapshot.published && snapshot.published.version > published.version) {
      published = snapshot.published;
    }
    // A new service day starts again at version 1, and must not be taken for an old answer.
    const sameDay = snapshot.state.openedAt === server.state.openedAt;
    if (sameDay && snapshot.version <= server.version) return;
    server = snapshot;
    clockOffset = snapshot.now - Date.now();
  };

  const setConnection = (next: Connection, reason: ApiError | null = null) => {
    if (connection === next && problem?.code === reason?.code) return;
    connection = next;
    problem = reason;
    emit();
  };

  async function deliver(command: Command): Promise<ApiError | null> {
    for (let attempt = 0; ; attempt++) {
      const reply = await api.send(command, known());
      if (reply.ok) {
        accept(reply.value);
        return null;
      }
      if (reply.snapshot) accept(reply.snapshot);
      // Every command is safe to repeat, so a lost answer can simply be asked for again.
      const worthRetrying = reply.error.code === "offline" || reply.error.code === "busy";
      const delay = SEND_RETRY_MS[attempt];
      if (!worthRetrying || delay === undefined) {
        if (reply.error.code === "signed_out") setConnection("signed_out");
        return reply.error;
      }
      await wait(delay);
    }
  }

  /** Resolves to null once the server agrees, or to the reason it did not happen. */
  function dispatch(command: Command): Promise<ApiError | null> {
    const at = now();
    const guess = applyCommand(view.restaurant, command, at, published.content);
    if (!guess.ok) {
      schedulePoll(0); // Our copy may be behind; catch up before the next try.
      return Promise.resolve(guess.error);
    }
    const entry: Pending = { command, at };
    pending = [...pending, entry];
    emit();

    // One at a time, so "preparing" always reaches the server before "ready".
    const sent = queue.then(() => deliver(command));
    queue = sent;
    return sent.then((error) => {
      pending = pending.filter((p) => p !== entry);
      emit();
      return error;
    });
  }

  async function poll() {
    const reply = await api.poll(known());
    if (!running) return;
    if (!reply.ok && reply.error.code === "signed_out") return setConnection("signed_out");
    if (!reply.ok) {
      failures += 1;
      // One slow answer is normal on mobile networks; only a second one is worth showing.
      if (failures > 1) setConnection("offline", reply.error);
      return schedulePoll(Math.min(POLL_MS * 2 ** failures, MAX_BACKOFF_MS));
    }
    failures = 0;
    const before = { server, published };
    if (reply.value) accept(reply.value);
    if (connection !== "live") setConnection("live");
    else if (server !== before.server || published !== before.published) emit();
    schedulePoll(POLL_MS);
  }

  function schedulePoll(delay: number) {
    clearTimeout(pollTimer);
    if (!running || connection === "signed_out" || document.visibilityState === "hidden") return;
    pollTimer = setTimeout(poll, delay);
  }

  function start() {
    running = true;
    const wake = () => {
      failures = 0;
      schedulePoll(0);
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    // The page may have been drawn from a copy that was already a moment old.
    schedulePoll(0);
    return () => {
      running = false;
      clearTimeout(pollTimer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }

  return {
    getView: () => view,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Whole seconds in server time, so every screen shows the same wait. */
    getClock: () => clock,
    subscribeClock(listener: () => void) {
      clockListeners.add(listener);
      clockTimer ??= setInterval(() => {
        clock = Math.floor(now() / 1000) * 1000;
        for (const notify of clockListeners) notify();
      }, 1000);
      return () => {
        clockListeners.delete(listener);
        if (clockListeners.size > 0) return;
        clearInterval(clockTimer);
        clockTimer = undefined;
      };
    },
    dispatch,
    start,
  };
}
