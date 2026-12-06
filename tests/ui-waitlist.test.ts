/*
 * The waiting list's rules (docs/ui/UPDATES-05.md §3, §6; lib/ui/waitlist.ts): availability,
 * each join answer -> state (the committed real answers where one exists), the source tag,
 * and the copy: the API's invalid-address messages are never copied into the frontend, and no
 * sentence promises an email or a removal.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { checkEmail } from "@/lib/waitlist/email";
import { stringsFor } from "@/lib/ui/strings";
import { WIDE_MIN_PX, joinBody, readAvailability, readJoinAnswer, readSource, type WaitlistAnswer } from "@/lib/ui/waitlist";

const strings = stringsFor("en");

function example(name: string): WaitlistAnswer {
  const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
  return { http: e.http_status, body: e.body };
}
const answer = (http: number, body: unknown): WaitlistAnswer => ({ http, body });

describe("availability (GET /api/waitlist)", () => {
  it("available only when the API says true", () => {
    expect(readAvailability(answer(200, { waitlist_available: true }), true)).toBe(true);
    expect(readAvailability(example("get-waitlist"), true)).toBe(false); // the real answer: false
    expect(readAvailability(answer(200, { waitlist_available: "true" }), true)).toBe(false);
    expect(readAvailability(answer(500, { waitlist_available: true }), true)).toBe(false);
    expect(readAvailability(answer(200, null), true)).toBe(false);
    expect(readAvailability("timeout", true)).toBe(false);
  });

  it("no answer: available when offline (the person may reconnect), unavailable when online", () => {
    expect(readAvailability("no_answer", false)).toBe(true);
    expect(readAvailability("no_answer", true)).toBe(false);
  });
});

describe("join answers (POST /api/waitlist)", () => {
  it("joined and already joined are both successes", () => {
    expect(readJoinAnswer(answer(200, { status: "joined" }))).toEqual({ state: "joined" });
    expect(readJoinAnswer(answer(200, { status: "already_joined" }))).toEqual({ state: "already" });
  });

  it("invalid shows the API's own message (the real answer)", () => {
    expect(readJoinAnswer(example("waitlist-invalid-email"))).toEqual({ state: "invalid", message: "That address is missing an @." });
    expect(readJoinAnswer(answer(400, { status: "invalid_email", error: "Any text the API writes." }))).toEqual({
      state: "invalid",
      message: "Any text the API writes.",
    });
  });

  it("unavailable (the real answer)", () => {
    expect(readJoinAnswer(example("waitlist-unavailable"))).toEqual({ state: "unavailable" });
  });

  it("no answer is offline; everything else is failed, and no other error text is shown", () => {
    expect(readJoinAnswer("no_answer")).toEqual({ state: "offline" });
    for (const a of [
      answer(502, { status: "failed", error: "insert failed: 500 {secret detail}" }),
      answer(400, { status: "bad_request", error: "Expected a JSON body." }),
      answer(413, { status: "bad_request", error: "That request was too large." }),
      answer(400, { status: "invalid_email" }), // no message to show
      answer(500, null),
      answer(504, "Gateway timeout"),
      answer(200, { status: "something_new" }),
      "timeout" as const,
    ]) {
      expect(readJoinAnswer(a)).toEqual({ state: "failed" });
    }
  });
});

describe("source tag", () => {
  it("passes qr, web and stand through, normalised as the API does", () => {
    expect(readSource("?source=qr")).toBe("qr");
    expect(readSource("?source=web")).toBe("web");
    expect(readSource("?source=stand")).toBe("stand");
    expect(readSource("?source=%20QR%20")).toBe("qr");
    expect(readSource("?x=1&source=Stand")).toBe("stand");
  });

  it("anything else is sent as nothing", () => {
    for (const s of ["", "?source=", "?source=twitter", "?source=qr2", "?src=qr", "?source=<b>"]) expect(readSource(s)).toBeUndefined();
    expect(joinBody("a@example.com", undefined)).toEqual({ email: "a@example.com" });
    expect(joinBody("a@example.com", "qr")).toEqual({ email: "a@example.com", source: "qr" });
  });
});

describe("copy", () => {
  const ui = JSON.stringify({ waitlist: strings.waitlist, waitlistPage: strings.waitlistPage, meta: strings.meta });

  it("the API's invalid-address messages live only in the backend", () => {
    const messages = ["", "a b@x.com", "nope", "a@@x.com", "@x.com", `${"a".repeat(65)}@x.com`, "a@x", `${"a".repeat(300)}@x.com`]
      .map((raw) => checkEmail(raw).message)
      .filter((m): m is string => Boolean(m));
    expect(new Set(messages).size).toBe(8);
    const frontend = ["lib/ui/strings/en.ts", "lib/ui/strings/lt.ts", "lib/ui/strings/ca.ts", "lib/ui/waitlist.ts", "components/WaitlistForm.tsx", "components/WaitlistDialog.tsx", "components/WaitlistPage.tsx"]
      .map((f) => fs.readFileSync(path.join(process.cwd(), f), "utf8"))
      .join("\n");
    for (const m of messages) expect(frontend).not.toContain(m);
  });

  it("no sentence promises an email or a removal", () => {
    for (const phrase of [/check your inbox/i, /we('ll| will) (e-?mail|send|contact)/i, /confirmation (email )?(sent|is on its way)/i, /unsubscribe/i, /remov/i, /delet/i, /opt[- ]out/i]) {
      expect(ui).not.toMatch(phrase);
    }
    // The one inbox sentence says there is nothing to look for.
    expect(strings.waitlist.joinedText).toContain("We don't send a confirmation email");
  });

  it("PC starts at 1024 px (founder 2026-12-06)", () => {
    expect(WIDE_MIN_PX).toBe(1024);
  });
});
