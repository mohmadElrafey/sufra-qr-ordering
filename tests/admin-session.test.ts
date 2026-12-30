import { describe, expect, it } from "vitest";
import {
  createToken,
  passwordMatches,
  readAdminConfig,
  readDemoConfig,
  readKitchenConfig,
  SESSION_MS,
  tokenIsValid,
} from "@/server/admin-session";
import { isSameOrigin } from "@/server/same-origin";
import { trySignIn } from "@/server/sign-in";
import { createMemoryStore } from "@/server/store/memory";
import { NOW } from "./helpers";

const config = {
  password: "correct horse battery",
  secret: "s".repeat(32),
  scope: "admin",
} as const;

describe("configuration", () => {
  it("is missing unless both values are long enough", () => {
    const { password, secret } = config;
    const staff = "the kitchen's own";
    expect(readKitchenConfig({ ADMIN_PASSWORD: password, SESSION_SECRET: secret })).toEqual({
      ...config,
      scope: "kitchen",
    });
    expect(
      readKitchenConfig({
        KITCHEN_PASSWORD: staff,
        ADMIN_PASSWORD: password,
        SESSION_SECRET: secret,
      }),
    ).toEqual({ password: staff, secret, scope: "kitchen" });
    expect(readKitchenConfig({ KITCHEN_PASSWORD: staff })).toBeNull();
    expect(
      readKitchenConfig({
        KITCHEN_PASSWORD: "short",
        ADMIN_PASSWORD: password,
        SESSION_SECRET: secret,
      }),
    ).toBeNull();
    const read = (ADMIN_PASSWORD?: string, SESSION_SECRET?: string) =>
      readAdminConfig({ ADMIN_PASSWORD, SESSION_SECRET });
    expect(read(password, secret)).toEqual(config);
    expect(read()).toBeNull();
    expect(read(password)).toBeNull();
    expect(read("elevenchars", secret)).toBeNull();
    expect(read(password, "s".repeat(31))).toBeNull();
  });
});

describe("the public demo's door to the kitchen", () => {
  const secret = "s".repeat(32);

  it("is closed unless it is switched on, and needs the secret", () => {
    expect(readDemoConfig({ SESSION_SECRET: secret })).toBeNull();
    expect(readDemoConfig({ KITCHEN_DEMO: "true", SESSION_SECRET: secret })).toBeNull();
    expect(readDemoConfig({ KITCHEN_DEMO: "1" })).toBeNull();
    expect(readDemoConfig({ KITCHEN_DEMO: "1", SESSION_SECRET: secret })).toMatchObject({
      scope: "demo",
    });
  });

  it("gives a session that opens neither the dashboard nor a password session's place", () => {
    const demo = readDemoConfig({ KITCHEN_DEMO: "1", SESSION_SECRET: secret });
    if (!demo) throw new Error("no demo");
    const token = createToken(demo, NOW);
    expect(tokenIsValid(demo, token, NOW)).toBe(true);
    for (const scope of ["admin", "kitchen"] as const) {
      expect(tokenIsValid({ password: "", secret, scope }, token, NOW)).toBe(false);
      expect(tokenIsValid({ password: "correct horse battery", secret, scope }, token, NOW)).toBe(
        false,
      );
    }
  });
});

describe("session", () => {
  const token = createToken(config, NOW);

  it("lasts seven days", () => {
    expect(tokenIsValid(config, token, NOW)).toBe(true);
    expect(tokenIsValid(config, token, NOW + SESSION_MS - 1)).toBe(true);
    expect(tokenIsValid(config, token, NOW + SESSION_MS)).toBe(false);
  });

  it("cannot be extended or forged", () => {
    const [expiresAt = "", signature = ""] = token.split(".");
    const flipped = (signature.startsWith("A") ? "B" : "A") + signature.slice(1);
    for (const bad of [
      undefined,
      "",
      "x",
      expiresAt,
      `${Number(expiresAt) + 1}.${signature}`,
      `${expiresAt}.${flipped}`,
      `${expiresAt}.`,
      `${token}x`,
    ]) {
      expect(tokenIsValid(config, bad, NOW)).toBe(false);
    }
  });

  it("of the staff does not open the dashboard, even with the same password", () => {
    const kitchen = { ...config, scope: "kitchen" } as const;
    expect(tokenIsValid(kitchen, createToken(kitchen, NOW), NOW)).toBe(true);
    expect(tokenIsValid(config, createToken(kitchen, NOW), NOW)).toBe(false);
    expect(tokenIsValid(kitchen, token, NOW)).toBe(false);
  });

  it("ends when the password or the secret changes", () => {
    expect(tokenIsValid({ ...config, password: "another password" }, token, NOW)).toBe(false);
    expect(tokenIsValid({ ...config, secret: "t".repeat(32) }, token, NOW)).toBe(false);
  });
});

describe("signing in", () => {
  const open = () => createMemoryStore({ liveDemos: 3, demoLifetimeMs: 1000 });

  it("accepts only the password itself", () => {
    expect(passwordMatches(config, config.password)).toBe(true);
    for (const wrong of ["", "Correct horse battery", `${config.password} `]) {
      expect(passwordMatches(config, wrong)).toBe(false);
    }
  });

  it("stops one visitor after 8 attempts, even with the right password, but not the others", async () => {
    const store = open();
    const attempt = (visitor: string, password = "wrong") =>
      trySignIn(store, config, visitor, password, NOW);
    for (let i = 0; i < 8; i++) expect(await attempt("a")).toBe("wrong_password");
    expect(await attempt("a", config.password)).toBe("too_many_attempts");
    for (let i = 0; i < 100; i++) await attempt("a");
    expect(await attempt("b", config.password)).toBe("ok");
    expect(await trySignIn(store, config, "a", config.password, NOW + 10 * 60_000)).toBe("ok");
  });

  it("stops many visitors together after 60 attempts", async () => {
    const store = open();
    for (let i = 0; i < 60; i++) await trySignIn(store, config, `v${i}`, "wrong", NOW);
    expect(await trySignIn(store, config, "new", config.password, NOW)).toBe("too_many_attempts");
  });
});

it("takes writes only from its own pages", () => {
  const from = (origin?: string) =>
    isSameOrigin(new Headers({ host: "sufra.example", ...(origin && { origin }) }));
  expect(from("https://sufra.example")).toBe(true);
  for (const origin of [
    undefined,
    "null",
    "https://evil.example",
    "https://sufra.example.evil.com",
  ])
    expect(from(origin)).toBe(false);
});
