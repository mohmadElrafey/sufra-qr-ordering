"use client";

import { useLive } from "@/client/live-context";
import { useMediaQuery } from "@/client/use-browser";
import { GuestApp } from "@/components/guest/guest-app";
import { KitchenBoard } from "@/components/kitchen/kitchen-board";
import { ForwardIcon } from "@/components/ui/icons";
import { openOrders } from "@/domain/restaurant";
import { sampleCart } from "@/domain/seed";
import { useI18n } from "@/i18n/provider";
import { ConnectionBanner } from "./connection-banner";
import { DemoHeader } from "./demo-header";
import { TentCard } from "./invite";
import { SideTabs } from "./side-tabs";
import { useSideSignals, type Notice, type Side } from "./use-side-signals";

/** The home page: one restaurant seen from both sides of the pass. */
export function DemoStage() {
  const { t } = useI18n();
  const { generation, restaurant, content } = useLive();
  const table = restaurant.visitorTable;
  const { side, unseen, notice, show } = useSideSignals();
  // Matches the `md` breakpoint below. Drawing a code that a phone never shows would slow it down.
  const hasRoomForCard = useMediaQuery("(min-width: 48rem)");
  const firstCart =
    openOrders(restaurant, table).length === 0 ? sampleCart(restaurant, content.menu) : undefined;

  return (
    <div className="flex h-dvh min-h-[34rem] flex-col">
      <DemoHeader />
      <ConnectionBanner onHome />
      <SideTabs side={side} unseen={unseen} onShow={show} />
      <main key={generation} className="relative flex min-h-0 flex-1 border-t-2 border-ink">
        <section
          aria-label={t.stage.phoneRegion(table)}
          className={`oilcloth min-h-0 w-full items-center justify-center gap-5 sm:p-5 min-[75rem]:flex min-[75rem]:w-auto min-[85rem]:gap-7 min-[85rem]:px-7 ${side === "guest" ? "flex" : "hidden"}`}
        >
          <div className="hidden md:block max-[75rem]:[@media(max-height:40rem)]:hidden">
            {hasRoomForCard && <TentCard />}
          </div>
          <Phone>
            <GuestApp table={table} initialCart={firstCart} />
          </Phone>
        </section>
        <section
          aria-label={t.stage.kitchenRegion}
          className={`min-w-0 flex-1 border-ink min-[75rem]:block min-[75rem]:border-s-4 ${side === "kitchen" ? "block" : "hidden"}`}
        >
          <KitchenBoard ownTable={table} />
        </section>
        {notice && <SideNotice notice={notice} onShow={show} />}
      </main>
    </div>
  );
}

/** A plain bezel around the guest's screen. On a real phone the screen simply fills the page. */
function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-full w-full sm:max-h-[54rem] sm:w-[23rem] min-[85rem]:w-[25rem] sm:rounded-[2.75rem] sm:bg-ink sm:p-2.5 sm:shadow-phone">
      <div className="h-full overflow-hidden sm:rounded-[2.2rem]">{children}</div>
    </div>
  );
}

/** Only on small screens: the other side is hidden, so say what just happened there. */
function SideNotice({ notice, onShow }: { notice: Notice; onShow: (side: Side) => void }) {
  const { t } = useI18n();
  const { on, order } = notice;
  return (
    <button
      type="button"
      onClick={() => onShow(on)}
      className="sheet-in on-dark absolute inset-x-3 bottom-20 z-30 flex min-h-13 items-center justify-between gap-3 rounded-lg bg-ink px-4 py-2 text-start font-semibold leading-tight text-white shadow-card sm:inset-x-auto sm:bottom-6 sm:end-6 min-[75rem]:hidden"
    >
      <span role="status">
        {on === "kitchen"
          ? t.stage.ticketLanded(order.number)
          : t.stage.guestSees(t.guest.status[order.status])}
      </span>
      <span className="flex items-center gap-1 whitespace-nowrap font-bold text-saffron">
        {on === "kitchen" ? t.stage.seeKitchen : t.stage.seeGuest}
        <ForwardIcon className="size-4" />
      </span>
    </button>
  );
}
