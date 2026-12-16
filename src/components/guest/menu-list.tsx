"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useLive } from "@/client/live-context";
import { DishArt } from "@/components/dishes";
import type { Category, Menu, MenuItem } from "@/domain/menu";
import { useI18n } from "@/i18n/provider";

const NAV_HEIGHT = 52;

const sectionId = (prefix: string, category: Category) => `${prefix}-${category.id}`;

export function MenuList(props: {
  /** Keeps ids unique when two menus are on one page. */
  idPrefix: string;
  soldOut: readonly string[];
  onChoose: (item: MenuItem) => void;
}) {
  const { t, pick } = useI18n();
  const { menu, vatPercent } = useLive().content;
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <CategoryNav menu={menu} idPrefix={props.idPrefix} scroller={scroller} />
      <div className="space-y-7 px-4 pb-8 pt-4">
        {menu.map((category) => (
          <section key={category.id} id={sectionId(props.idPrefix, category)}>
            <h3 className="mb-1 font-display text-2xl text-ink">{pick(category.name)}</h3>
            <ul className="divide-y divide-line">
              {category.items.map((item) => (
                <MenuRow
                  key={item.id}
                  item={item}
                  soldOut={props.soldOut.includes(item.id)}
                  onChoose={() => props.onChoose(item)}
                />
              ))}
            </ul>
          </section>
        ))}
        <p className="font-menu text-lg leading-snug text-ink-soft">
          {t.guest.currencyNote(vatPercent)} {t.app.invented}
        </p>
      </div>
    </div>
  );
}

function MenuRow(props: { item: MenuItem; soldOut: boolean; onChoose: () => void }) {
  const { t, pick, format } = useI18n();
  const { item, soldOut } = props;
  return (
    <li>
      <button
        type="button"
        onClick={props.onChoose}
        disabled={soldOut}
        className="group flex w-full items-center gap-3 py-2.5 text-start"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5">
            <span
              className={`font-menu text-[1.45rem] font-bold leading-tight ${soldOut ? "text-ink-soft line-through" : "group-hover:text-tomato"}`}
            >
              {pick(item.name)}
            </span>
            <span className="leader" />
            {soldOut ? (
              <span className="font-bold text-tomato">{t.guest.soldOut}</span>
            ) : (
              <span className="tabular text-lg font-bold">
                <span aria-hidden="true">{format.figure(item.price)}</span>
                <span className="sr-only">{format.price(item.price)}</span>
              </span>
            )}
          </span>
          <span className="mt-0.5 block font-menu text-[1.1rem] leading-[1.2] text-ink-soft">
            {pick(item.description)}
          </span>
        </span>
        <DishArt
          art={item.art}
          className={`size-[4.75rem] shrink-0 transition-transform duration-300 group-hover:rotate-12 ${soldOut ? "opacity-40 grayscale" : ""}`}
        />
      </button>
    </li>
  );
}

function CategoryNav(props: {
  menu: Menu;
  idPrefix: string;
  scroller: RefObject<HTMLDivElement | null>;
}) {
  const { menu, idPrefix, scroller } = props;
  const { t, pick } = useI18n();
  const [active, setActive] = useState(menu[0]?.id);

  useEffect(() => {
    // A section is current while it crosses a thin band below the navigation.
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((e) => e.isIntersecting)?.target.id;
        if (entered) setActive(entered.slice(idPrefix.length + 1));
      },
      { root: scroller.current, rootMargin: "-15% 0px -80% 0px" },
    );
    for (const category of menu) {
      const section = document.getElementById(sectionId(idPrefix, category));
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [menu, idPrefix, scroller]);

  // Scrolls the menu only; scrollIntoView would also move the page around the phone.
  const jump = (category: Category) => {
    const section = document.getElementById(sectionId(idPrefix, category));
    if (section)
      scroller.current?.scrollTo({ top: section.offsetTop - NAV_HEIGHT, behavior: "smooth" });
  };

  return (
    <nav
      aria-label={t.guest.categories}
      className="no-scrollbar sticky top-0 z-10 flex overflow-x-auto border-b-2 border-rim bg-enamel px-2"
    >
      {menu.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => jump(category)}
          aria-current={active === category.id ? "true" : undefined}
          className="min-h-11 whitespace-nowrap px-2 text-[0.95rem] font-semibold text-ink-soft hover:text-ink aria-[current]:text-tomato aria-[current]:shadow-[inset_0_-4px_0_var(--color-tomato)]"
        >
          {pick(category.name)}
        </button>
      ))}
    </nav>
  );
}
