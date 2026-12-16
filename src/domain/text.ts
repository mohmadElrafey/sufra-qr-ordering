export type Locale = "en" | "ar";

/** A piece of content that exists in both languages. */
export type Text = Readonly<Record<Locale, string>>;
