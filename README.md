# Sufra (سفرة)

**Live demo:** https://sufra-qr-ordering.vercel.app

QR table ordering with a live kitchen screen, in English and Arabic.

In a small restaurant, orders are taken on paper, get misheard, and guests wait for a waiter. Delivery apps solve that for a commission. With Sufra the guest scans the code on the table, orders from their own phone, and the ticket appears in the kitchen at once. As the kitchen moves the ticket, the guest sees it without asking.

![The guest's phone and the kitchen rail](docs/screenshot.webp)

## What it does

| Address | Who | What |
| --- | --- | --- |
| `/` | Visitor | The guest's screen, at a table picked for this visitor. They see their own orders and nobody else's. Beside it is a QR code of their own that opens the same table on their phone. |
| `/t/<table>` | Guest | Where a table's QR code leads: menu, options and notes, cart, several rounds, live status, call a waiter, ask for the bill, running bill with VAT |
| `/kitchen` | Kitchen staff | Behind the staff sign-in. Every guest's tickets by status with waiting time and late warning, ticking items, undo, sold-out switches, optional sound |
| `/m` | Owner | Behind the staff sign-in. Today's numbers from the real orders, open tables, QR cards to print (four to an A4 page) |
| `/admin` | Site owner | Sign-in with one password, then the content of the whole site: restaurant name, menu, options, prices, tables, VAT and the late-ticket times |

## How it is built

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zod, `pg`, `uqr` for the QR matrix.

```
src/domain      Pure rules: content and its edits, prices, order states, commands, statistics. No I/O.
src/shared      What travels over the network, with its zod schemas.
src/server      Storage drivers, executing commands, published content, who is asking (guest or staff), sessions.
src/client      Live store (optimistic updates and polling), cart, sound.
src/components  guest, kitchen, owner, staff (the sign-in), admin, ui, dishes (SVG illustrations).
src/i18n        Both dictionaries. Arabic is typed against English, so a missing text does not compile.
```

## Decisions worth discussing

**One function decides, on both sides.** Every change is a command, and `applyCommand(state, command, now, content)` is the only thing that changes a restaurant. The server runs it to decide. The browser runs the same function to show the result immediately, then replaces its guess with the server's answer. Every command is safe to repeat: an order carries an id made on the guest's device, so a lost answer can be retried without ordering twice. The server takes prices only from its own menu, and refuses an order whose total is not the one the guest was shown.

**Polling instead of WebSocket or SSE.** Vercel functions do not hold connections open cheaply, and pushing between instances would need another service. Each visible screen asks every 1.7 seconds with the versions it has of the restaurant and of the menu (`If-None-Match`) and normally gets an empty 304 that costs one query with two primary-key lookups. Polling stops in hidden tabs and backs off on errors. The price is up to about two seconds of delay *between devices* (never on the device that acts) and steady small traffic. For a restaurant with many screens open all day I would move to a managed push channel; only `live-store.ts` and one route would change.

**Guests and staff are different people to the server.** Every browser gets a guest id in an HttpOnly cookie on its first page. An order or a call carries that id, and the server accepts one only when it matches the cookie. What a guest's screen receives is cut down on the server to that guest's own orders and calls, so another guest's order is never in the response, not even for someone at the same table. Moving a ticket, undoing, ticking a line, the sold-out switches and closing a call need a staff session, and so do the kitchen and the owner's pages: without one they render the sign-in form and no order data at all. The rule lives in one route, `api/restaurant/commands`, and in `viewForGuest`.

**The code on the home page is the visitor's own.** It holds a link that makes a phone the same guest as the screen it was scanned from, so both show the same orders. The link holds the guest's id and an expiry of one day, encrypted and authenticated with AES-256-GCM. So it shows nothing to someone who sees it, cannot be made for somebody else, and is worth nothing after its day. A link followed from another site is refused, so nobody can be made a guest of somebody else's choosing by a page they visit.

**The restaurant is one versioned JSON document per service day.** Writes are compare-and-swap: read, decide, update only if the version is unchanged, otherwise decide again. No locks are held, and it behaves the same with many serverless instances and a connection pooler. The first request of a day opens it; 24 hours later the next request opens a new, empty one. This suits a demo that is capped at 150 orders a day. A real restaurant needs orders as rows, for history and reporting across days. The storage interface has an in-memory and a Postgres driver, and one contract suite runs against both, using PGlite for real Postgres behaviour.

**The menu is published, not copied.** What the owner saves in `/admin` is a second versioned document. The restaurant's document does not contain the menu, only its orders, so a save reaches every open screen with its next poll, about two seconds later. The menu travels only when its version changed. In return an order line keeps its own copy of the name, options, drawing and unit price, so changing or deleting a dish never alters a ticket, a bill or the day's numbers. VAT is the exception: an unpaid bill always shows the current rate. A guest whose cart holds a dish that has changed, gone or become more expensive is told so before sending.

**Nothing an owner can save breaks the site.** One zod schema guards the form, every write and every read. A stored document that no longer fits is logged and the original menu from the source code is used, as it is when nothing was ever saved or the database cannot be reached. Saves are compare-and-swap, so a second window with an old copy gets a conflict, not a silent overwrite.

Also: other sites cannot order or work the kitchen through their visitors: every write must carry this site's `Origin`, and the staff's cookie is SameSite=Strict.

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
| `KITCHEN_PASSWORD` | Password of the kitchen and the owner's view (`/kitchen`, `/m`), at least 12 characters. Optional: while it is empty, `ADMIN_PASSWORD` opens them too. |
| `KITCHEN_DEMO` | `1` opens `/kitchen/demo`: a link that starts a kitchen session without a password, for a public demo. Leave it empty for a real restaurant. |
| `SESSION_SECRET` | Signs the sessions and the visitors' own QR codes, at least 32 random characters (`openssl rand -hex 32`). Without it the home page shows no code. |

`/admin`, `/kitchen` and `/m` stay closed until a password and the secret are set. Changing either one signs everybody out. A staff session does not open `/admin`, even when both use the same password, and neither does a session from the demo link. Removing `KITCHEN_DEMO` ends every demo session at once. The session is a signed, HttpOnly, SameSite=Strict cookie for 7 days; every write checks it and the `Origin` header on the server. Sign-in allows 8 attempts per address and 60 in total in 10 minutes. The page is not linked from the site and is not indexed.

Without a database or `ALLOW_MEMORY_STORE`, a production server says so in its log and on the page. `vercel.json` places functions in Frankfurt; keep the database in the same region.

## What is simulated

- The restaurant and its original menu are invented. The board starts empty; every ticket on it was sent by a visitor.
- A guest is a browser, not an account: clearing cookies starts a new guest, and the old orders stay with the kitchen. The staff share one password. A real product would give each staff member a login and each table a signed link.
- On the live demo the kitchen is also open through `/kitchen/demo` without a password, so that a visitor can follow an order to the other side. A real restaurant would leave that off.
- "Paid" settles that guest's bill; no payment is taken.
- Limits: one service day of 24 hours, 150 orders a day, 6 unpaid orders per guest, 40 calls waiting at a time, 12 new orders per address in an hour, 30 guest actions per address in 10 minutes, 30 items per order, 120 dishes in 15 sections.
