import type { ReactNode } from "react";

/** A full page with one message and one way on: expired links, unknown addresses, crashes. */
export function MessagePage(props: { title: string; body: string; children: ReactNode }) {
  return (
    <main className="oilcloth grid min-h-dvh place-items-center p-5">
      <div className="w-full max-w-md bg-enamel p-3 shadow-card">
        <div className="border-2 border-rim px-6 py-9 text-center">
          <h1 className="font-display text-4xl leading-tight text-tomato">{props.title}</h1>
          <p className="mt-3 text-lg leading-snug">{props.body}</p>
          <div className="mt-6">{props.children}</div>
        </div>
      </div>
    </main>
  );
}

export const messageAction =
  "on-dark inline-flex min-h-12 items-center rounded-lg bg-rim px-6 text-lg font-bold text-white hover:brightness-125";
