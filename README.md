# Sufra (سفرة)

**Live demo:** https://sufra-qr-ordering.vercel.app

QR table ordering with a live kitchen screen, in English and Arabic.

In a small restaurant, orders are taken on paper, get misheard, and guests wait for a waiter. Delivery apps solve that for a commission. With Sufra the guest scans the code on the table, orders from their own phone, and the ticket appears in the kitchen at once. As the kitchen moves the ticket, the guest sees it without asking.

![The guest's phone and the kitchen rail side by side](docs/screenshot.webp)

## What it does

| Address | Who | What |
| --- | --- | --- |
| `/` | Visitor | A private demo restaurant with both sides live on one page. Scan the code to join the same table from a real phone. |
| `/t/<demo>/<table>` | Guest | Menu, options and notes, cart, several rounds, live status, call a waiter, ask for the bill, running bill with VAT |
| `/k/<demo>` | Kitchen | Tickets by status with waiting time and late warning, ticking items, undo, sold-out switches, optional sound |
| `/m/<demo>` | Owner | Today's numbers from the real orders, open tables, QR cards to print (four to an A4 page) |
| `/admin` | Site owner | Sign-in with one password, then the content of the whole site: restaurant name, menu, options, prices, tables, VAT and the late-ticket times |

## How it is built

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zod, `pg`, `uqr` for the QR matrix.

```
src/domain      Pure rules: content and its edits, prices, order states, commands, statistics, seed data. No I/O.
src/shared      What travels over the network, with its zod schemas.
src/server      Storage drivers, creating demos, executing commands, published content, the owner's session.
src/client      Live store (optimistic updates and polling), cart, sound.
src/components  guest, kitchen, owner, admin, demo (the home page), ui, dishes (SVG illustrations).
src/i18n        Both dictionaries. Arabic is typed against English, so a missing text does not compile.
```

## Decisions worth discussing

**One function decides, on both sides.** Every change is a command, and `applyCommand(state, command, now, content)` is the only thing that changes a restaurant. The server runs it to decide. The browser runs the same function to show the result immediately, then replaces its guess with the server's answer. Every command is safe to repeat: an order carries an id made on the guest's device, so a lost answer can be retried without ordering twice. The server takes prices only from its own menu, and refuses an order whose total is not the one the guest was shown.

**Polling instead of WebSocket or SSE.** Vercel functions do not hold connections open cheaply, and pushing between instances would need another service. Each visible screen asks every 1.7 seconds with the versions it has of the restaurant and of the menu (`If-None-Match`) and normally gets an empty 304 that costs one query with two primary-key lookups. Polling stops in hidden tabs and backs off on errors. The price is up to about two seconds of delay *between devices* (never on the device that acts) and steady small traffic. For a restaurant with many screens open all day I would move to a managed push channel; only `live-store.ts` and one route would change.

**A demo is one versioned JSON document.** Writes are compare-and-swap: read, decide, update only if the version is unchanged, otherwise decide again. No locks are held, and it behaves the same with many serverless instances and a connection pooler. This suits a sandbox that is capped at 80 orders and lives for 24 hours. A real restaurant needs orders as rows, for history and reporting across days. The storage interface has an in-memory and a Postgres driver, and one contract suite runs against both, using PGlite for real Postgres behaviour.

**The menu is published, not copied.** What the owner saves in `/admin` is a second versioned document. A demo does not contain the menu, only its orders, so a save reaches every open screen with its next poll, about two seconds later, including demos created before the edit. The menu travels only when its version changed. In return an order line keeps its own copy of the name, options, drawing and unit price, so changing or deleting a dish never alters a ticket, a bill or the day's numbers. VAT is the exception: an unpaid bill always shows the current rate. A guest whose cart holds a dish that has changed, gone or become more expensive is told so before sending.

**Nothing an owner can save breaks the site.** One zod schema guards the form, every write and every read. A stored document that no longer fits is logged and the original menu from the source code is used, as it is when nothing was ever saved or the database cannot be reached. Saves are compare-and-swap, so a second window with an old copy gets a conflict, not a silent overwrite. Seeded orders adapt to the menu there is, down to a single dish.

Also: the first response already contains a seeded restaurant, and the stored copy is created afterwards by the browser. The first paint is never empty, and crawlers and link previews do not create data. Other sites cannot do it through their visitors either: the request must carry this site's `Origin`.

## Run it

```bash
npm install
npm run dev      # http://localhost:4101, in-memory storage
npm run check    # types, lint, tests
npm run build && ALLOW_MEMORY_STORE=1 npm start
```

To scan the code with a real phone during development, start with `DEV_ORIGIN=<your LAN address> npm run dev` and open `http://<your LAN address>:4101` on the computer too, because the code contains the address of the page.

| Variable | |
| --- | --- |
| `DATABASE_URL` | Postgres connection string, required in production. Use the pooled one on serverless. Tables are created on first use and start with `sufra_`. |
| `ALLOW_MEMORY_STORE` | `1` allows production without a database, for a single process only. |
| `ADMIN_PASSWORD` | Password of `/admin`, at least 12 characters. |
| `SESSION_SECRET` | Signs the owner's session, at least 32 random characters (`openssl rand -hex 32`). |

`/admin` stays closed until both of the last two are set. Changing either one signs everybody out. The session is a signed, HttpOnly, SameSite=Strict cookie for 7 days; every write checks it and the `Origin` header on the server. Sign-in allows 8 attempts per address and 60 in total in 10 minutes. The page is not linked from the site and is not indexed.

Without a database or `ALLOW_MEMORY_STORE`, a production server says so in its log and on the page. `vercel.json` places functions in Frankfurt; keep the database in the same region.

## What is simulated

- The restaurant, its original menu and the orders already on the board are invented. The orders are created relative to the moment of the visit.
- Guests, kitchen and the owner's view have no accounts; only `/admin` has a sign-in. Whoever has a demo's link (128 random bits) can open all its screens. A real product would put staff behind a login and give each table a signed link.
- "Paid" closes the table; no payment is taken.
- Limits: 24 hours per demo, 80 orders per demo, 30 items per order, 120 dishes in 15 sections, 400 demos at a time, 20 new demos per address in 10 minutes.
