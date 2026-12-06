/*
 * Which screen each answer of POST /api/scan shows (docs/ui/UPDATES-03.md §3, the table
 * "Which API answer shows which screen", plus the answers it leaves out, founder
 * 2026-12-02). One case per row; the committed real answers where one exists.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ERROR_BUTTONS, readScanAnswer, type ErrorKind, type ScanAnswer, type ScanOrigin } from "@/lib/ui/scan-answer";
import { stringsFor } from "@/lib/ui/strings";

const strings = stringsFor("en");

function example(name: string): ScanAnswer {
  const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
  return { http: e.http_status, body: e.body };
}
const answer = (http: number, body: unknown): ScanAnswer => ({ http, body });
const error = (a: ScanAnswer, origin: ScanOrigin) => {
  const out = readScanAnswer(a, origin);
  return out.ok ? "grades" : out.error;
};

describe("answers that show the Grades screen (not errors)", () => {
  it.each([
    ["graded_draft, typed", "manual-creatine-monohydrate", "typed"],
    ["graded_draft, photo", "photo-two-ingredients", "photo"],
    ["not_graded", "manual-magnesium-not-graded", "typed"],
    ["ingredient_not_supported", "photo-ingredient-not-supported", "photo"],
  ] as const)("%s", (_name, file, origin) => {
    expect(error(example(file), origin)).toBe("grades");
  });
});

describe("the §3 table, one case per row", () => {
  const cases: Array<[string, ScanAnswer, ScanOrigin, ErrorKind]> = [
    ["200 not_a_supplement_label", example("photo-not-a-supplement-label"), "photo", "notALabel"],
    ["200 label_unreadable", answer(200, { status: "label_unreadable", error: "model call failed" }), "photo", "unreadable"],
    ["415 bad_request (image type)", example("error-photo-unsupported-type"), "photo", "rejected"],
    ["413 bad_request, an image over 12 MB", answer(413, { status: "bad_request", error: "That image is 13.0 MB. The limit is 12 MB." }), "photo", "rejected"],
    ["413 payload_too_large on a photo", answer(413, { status: "payload_too_large", error: "too large" }), "photo", "rejected"],
    ["503 analyzer_unavailable on a photo", example("error-photo-analyzer-unavailable"), "photo", "paused"],
    ["no answer (network error, timeout)", "no_answer", "photo", "offline"],
    ["no answer on a typed scan", "no_answer", "typed", "offline"],
    ["500 analyzer_failed", answer(500, { status: "analyzer_failed", error: "boom" }), "typed", "generic"],
    ["400 manual_input_invalid", example("error-manual-input-invalid"), "typed", "generic"],
    ["400 bad_request", example("error-bad-request"), "typed", "generic"],
    ["400 bad_request on a photo (no image field)", answer(400, { status: "bad_request", error: "No image field in the upload." }), "photo", "generic"],
    ["413 for a typed body", example("error-manual-too-large"), "typed", "generic"],
    ["503 scan_history_required_unavailable", answer(503, { status: "scan_history_required_unavailable", error: "x" }), "photo", "generic"],
    ["500 scan_history_required_failed", answer(500, { status: "scan_history_required_failed", error: "x" }), "typed", "generic"],
    ["an unknown 200 status", answer(200, { status: "something_new" }), "photo", "generic"],
    ["an unknown HTTP code", answer(418, { status: "teapot" }), "photo", "generic"],
  ];
  it.each(cases)("%s", (_name, a, origin, kind) => {
    expect(error(a, origin)).toBe(kind);
  });
});

describe("answers the table leaves out (founder 2026-12-02)", () => {
  it.each([
    // The kill switch blocks typed scans too: "use the list" would be false.
    ["typed 503 analyzer_unavailable (kill switch)", answer(503, { status: "analyzer_unavailable", error: "off" }), "typed", "generic"],
    // Vercel refuses a body over 4.5 MB itself, in plain text: matched by the HTTP code.
    ["photo 413 from Vercel (not JSON)", answer(413, null), "photo", "rejected"],
    ["504 from Vercel (the function's 60 s limit)", answer(504, null), "photo", "generic"],
    ["502 from Vercel", answer(502, null), "typed", "generic"],
    ["429 from Vercel", answer(429, null), "photo", "generic"],
    ["200 that is not JSON", answer(200, null), "photo", "generic"],
    ["200 graded_draft without ingredients[]", answer(200, { status: "graded_draft" }), "photo", "generic"],
    ["200 graded_draft with an empty ingredients[]", answer(200, { status: "graded_draft", ingredients: [] }), "typed", "generic"],
  ] as const)("%s", (_name, a, origin, kind) => {
    expect(error(a, origin)).toBe(kind);
  });

  it("a typed scan never shows a label or photo screen", () => {
    const photoOnly = [
      answer(200, { status: "not_a_supplement_label" }),
      answer(200, { status: "label_unreadable" }),
      answer(415, { status: "bad_request" }),
      answer(413, { status: "bad_request" }),
      answer(413, null),
      answer(503, { status: "analyzer_unavailable" }),
    ];
    for (const a of photoOnly) expect(["notALabel", "unreadable", "rejected", "paused"]).not.toContain(error(a, "typed"));
  });
});

describe("the buttons of each screen (§3 'Behavior of the buttons')", () => {
  const e = strings.errors;
  const show = (kind: ErrorKind) => {
    const b = ERROR_BUTTONS[kind];
    return [b.primary, b.secondary].filter(Boolean).map((x) => `${e[x!.label]} -> ${x!.action}`);
  };
  it("a label or photo problem: Try again goes to Scan; Choose from the list", () => {
    for (const kind of ["notALabel", "unreadable", "rejected"] as const) {
      expect(show(kind)).toEqual(["Try again -> scan", "Choose from the list -> list"]);
    }
  });
  it("offline, generic and paused: Try again repeats the request", () => {
    expect(show("offline")).toEqual(["Try again -> retry"]);
    expect(show("generic")).toEqual(["Try again -> retry", "Back to scan -> scan"]);
    expect(show("paused")).toEqual(["Choose from the list -> list", "Try again -> retry"]);
  });
  it("every screen has its title and text; only unreadable has tips", () => {
    for (const kind of Object.keys(ERROR_BUTTONS) as ErrorKind[]) {
      const t: { title: string; body: string; tips?: readonly string[] } = e[kind];
      expect(t.title && t.body).toBeTruthy();
      expect(!!t.tips).toBe(kind === "unreadable");
    }
  });
});
