"use client";

import { useRef, useState } from "react";
import { useLive, useRestaurantEvents } from "@/client/live-context";
import type { Cart } from "@/domain/cart";
import { findItem, type MenuItem } from "@/domain/menu";
import { useI18n } from "@/i18n/provider";
import { BillSheet } from "./bill-sheet";
import { CartBar } from "./cart-bar";
import { CartSheet } from "./cart-sheet";
import { ItemSheet } from "./item-sheet";
import { Masthead } from "./masthead";
import { MenuList } from "./menu-list";
import { OrderStrip } from "./order-strip";
import { useGuest } from "./use-guest";

type OpenSheet = { kind: "item"; item: MenuItem } | { kind: "cart" } | { kind: "bill" };

const EMPTY: Cart = [];

/** The guest's whole screen. Fills its container, whether that is a real phone or the one on the home page. */
export function GuestApp(props: { table: number; initialCart?: Cart; standalone?: boolean }) {
  const { table, initialCart = EMPTY, standalone = false } = props;
  const { t } = useI18n();
  const guest = useGuest(table, initialCart);
  const { menu } = useLive().content;
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [paid, setPaid] = useState(false);
  const openItem = sheet?.kind === "item" ? findItem(menu, sheet.item.id) : undefined;
  const strip = useRef<HTMLButtonElement>(null);
  const close = () => setSheet(null);
  const send = () => {
    close();
    void guest.send();
    // The send button disappears with the cart; carry on from the status that takes its place.
    requestAnimationFrame(() => strip.current?.focus({ preventScroll: true }));
  };

  useRestaurantEvents((events) => {
    if (events.some((e) => e.type === "billPaid" && e.table === table)) {
      setPaid(true);
      setSheet(null);
    } else if (events.some((e) => e.type === "orderArrived" && e.order.table === table)) {
      setPaid(false);
    }
  });

  return (
    <div className="relative h-full overflow-hidden bg-enamel">
      <div inert={sheet !== null} className="flex h-full flex-col">
        <Masthead guest={guest} standalone={standalone} />
        {paid && (
          <p role="status" className="bg-olive px-4 py-2.5 font-semibold text-white">
            {t.guest.paid}
          </p>
        )}
        <OrderStrip
          ref={strip}
          orders={guest.orders}
          sending={guest.sending}
          onOpen={() => setSheet({ kind: "bill" })}
        />
        <MenuList
          idPrefix={`table-${table}`}
          soldOut={guest.soldOut}
          onChoose={(item) => setSheet({ kind: "item", item })}
        />
        <CartBar
          guest={guest}
          onSend={send}
          onOpenCart={() => setSheet({ kind: "cart" })}
          onOpenBill={() => setSheet({ kind: "bill" })}
        />
      </div>
      {sheet?.kind === "item" && (
        <ItemSheet
          item={openItem ?? sheet.item}
          offMenu={!openItem}
          cart={guest.cart}
          soldOut={guest.soldOut.includes(sheet.item.id)}
          onAdd={guest.updateCart}
          onClose={close}
        />
      )}
      {sheet?.kind === "cart" && <CartSheet guest={guest} onSend={send} onClose={close} />}
      {sheet?.kind === "bill" && <BillSheet guest={guest} onClose={close} />}
    </div>
  );
}
