/*
 * Checkpoint 7 (docs/ui/UPDATES-07.md, founder-approved plan 2026-12-06): the language files, the
 * English fallback, the first-visit rule, ?lang=, where the choice is kept, and that no screen
 * has a hard-coded user-facing string.
 */
import fs from "node:fs";
import path from "node:path";

import ts from "typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseLang, getLang, LANG_KEY, LANG_NAMES, langFromQuery, LANGS, pickFromBrowser, resetLang, subscribeLang } from "@/lib/ui/lang";
import { stringsFor, withFallback } from "@/lib/ui/strings";
import { ca } from "@/lib/ui/strings/ca";
import { en } from "@/lib/ui/strings/en";
import { lt } from "@/lib/ui/strings/lt";
import { UNTRANSLATED } from "@/lib/ui/strings/translation";

/** Every leaf of a strings object: its path and value. */
function leaves(value: unknown, at = ""): Array<[string, unknown]> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([k, v]) => leaves(v, at ? `${at}.${k}` : k));
  }
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${at}[${i}]`));
  return [[at, value]];
}

describe("the language files (UPDATES-07 §3)", () => {
  const english = new Map(leaves(en));

  for (const [name, file] of [["lt", lt], ["ca", ca]] as const) {
    it(`${name}: exactly the keys of en, each translated or marked UNTRANSLATED`, () => {
      const own = leaves(file);
      expect(own.map(([k]) => k).sort()).toEqual([...english.keys()].sort());
      for (const [key, value] of own) {
        const source = english.get(key);
        if (value === UNTRANSLATED) continue;
        expect(typeof value, key).toBe(typeof source);
        if (typeof value === "string") expect(value.trim(), key).not.toBe("");
        // A translated function takes the same arguments (it may use them in any order).
        if (typeof value === "function") expect((value as (...a: unknown[]) => unknown).length, key).toBe((source as (...a: unknown[]) => unknown).length);
      }
      const untranslated = own.filter(([, v]) => v === UNTRANSLATED).length;
      console.info(`${name}: ${own.length - untranslated} of ${own.length} keys translated`);
    });

    it(`${name}: what shows is never blank, never a raw key or a marker`, () => {
      for (const [key, value] of leaves(stringsFor(name))) {
        expect(["string", "function"], key).toContain(typeof value);
        if (typeof value === "string") expect(value.trim(), key).not.toBe("");
        if (typeof value === "function") expect(String((value as (...a: string[]) => unknown)("1", "2")), key).not.toBe("");
      }
    });
  }

  it("an untranslated, blank or missing key shows the English text; a translated one its own", () => {
    const english = { a: "One", b: "Two", c: "Three", d: { e: "Four" }, f: ["Five", "Six"], g: (x: string) => `Seven ${x}` };
    const partly = { a: "Uno", b: UNTRANSLATED, c: "  ", d: {}, f: [UNTRANSLATED, "Sis"], g: (x: string) => `${x} set` };
    const shown = withFallback(english, partly) as typeof english;
    expect(shown.a).toBe("Uno");
    expect(shown.b).toBe("Two");
    expect(shown.c).toBe("Three");
    expect(shown.d.e).toBe("Four");
    expect(shown.f).toEqual(["Five", "Sis"]);
    expect(shown.g("x")).toBe("x set");
  });

  it("English is en.ts itself; lt and ca are fully translated (founder 2026-12-20)", () => {
    expect(stringsFor("en")).toBe(en);
    for (const file of [lt, ca]) expect(leaves(file).filter(([, v]) => v === UNTRANSLATED)).toEqual([]);
  });

  it("Catalan elides \"de\" before a vowel; Lithuanian needs no case ending on a data name", () => {
    expect(stringsFor("ca").group.deficient("omega-3")).toBe("nivell baix d'omega-3");
    expect(stringsFor("ca").group.replete("vitamin D")).toBe("nivell suficient de vitamin D");
    expect(stringsFor("lt").group.deficient("vitamin D")).toBe("vitamin D: trūkumas");
  });

  it("the switch's codes and names are fixed, in their own language", () => {
    expect(LANGS).toEqual(["en", "lt", "ca"]);
    expect(LANG_NAMES).toEqual({ en: { code: "EN", name: "English" }, lt: { code: "LT", name: "Lietuvių" }, ca: { code: "CA", name: "Català" } });
  });
});

describe("the first-visit rule (UPDATES-07 §4)", () => {
  it.each([
    [["lt-LT", "en"], "lt"],
    [["es-ES", "ca", "en"], "ca"],
    [["ca-ES-valencia"], "ca"],
    [["en-US", "lt"], "en"],
    [["ru", "lt"], "lt"],
    [["CA_es"], "ca"],
    [["es-ES", "fr"], "en"],
    [[], "en"],
    [undefined, "en"],
  ] as const)("%j -> %s", (list, lang) => {
    expect(pickFromBrowser(list as readonly string[] | undefined)).toBe(lang);
  });

  it("?lang= accepts en, lt and ca only", () => {
    expect(langFromQuery("?lang=lt")).toBe("lt");
    expect(langFromQuery("?source=qr&lang=CA")).toBe("ca");
    expect(langFromQuery("?lang= en ")).toBe("en");
    expect(langFromQuery("?lang=es")).toBeNull();
    expect(langFromQuery("")).toBeNull();
  });
});

describe("which language shows, and where the choice is kept", () => {
  function browser(languages: string[], search = "") {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
    window.history.replaceState(null, "", `/${search}`);
  }

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetLang();
  });
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("the browser's language, not stored", () => {
    browser(["es-ES", "ca"]);
    expect(getLang()).toBe("ca");
    expect(localStorage.getItem(LANG_KEY)).toBeNull();
  });

  it("?lang= wins over the browser on a first visit and is stored like a choice", () => {
    browser(["lt"], "?lang=ca");
    expect(getLang()).toBe("ca");
    expect(localStorage.getItem(LANG_KEY)).toBe("ca");
  });

  it("a stored choice wins over ?lang= and the browser", () => {
    localStorage.setItem(LANG_KEY, "en");
    browser(["lt"], "?lang=ca");
    expect(getLang()).toBe("en");
  });

  it("a stored value that is not a language is ignored", () => {
    localStorage.setItem(LANG_KEY, "xx");
    browser(["lt"]);
    expect(getLang()).toBe("lt");
  });

  it("a choice shows at once and is remembered on this device, in localStorage, never a cookie", () => {
    browser(["en"]);
    const seen: string[] = [];
    const stop = subscribeLang(() => seen.push(getLang()));
    chooseLang("lt");
    stop();
    expect(seen).toEqual(["lt"]);
    expect(localStorage.getItem(LANG_KEY)).toBe("lt");
    expect(document.cookie).not.toContain("lang");
    resetLang();
    expect(getLang()).toBe("lt");
  });

  it("with localStorage blocked, the choice lasts the session", () => {
    browser(["en"]);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (this === localStorage) throw new Error("blocked");
      Object.defineProperty(this, key, { value, configurable: true, enumerable: true });
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key: string) {
      if (this === localStorage) throw new Error("blocked");
      return (this as unknown as Record<string, string>)[key] ?? null;
    });
    chooseLang("ca");
    resetLang();
    expect(getLang()).toBe("ca");
  });
});

/* ------------------------------------------------------ no hard-coded user-facing text */

const ROOT = process.cwd();
const COMPONENTS = fs.readdirSync(path.join(ROOT, "components")).filter((f) => f.endsWith(".tsx"));
const TEXT_ATTRS = new Set(["aria-label", "alt", "title", "placeholder", "label", "aria-description", "aria-valuetext"]);
// Text a screen may show that is not language: punctuation and separators.
const ALLOWED = /^[\s·•|/–—:,.()+\-×=?!"'…]*$/;

function hardCoded(file: string): string[] {
  const source = fs.readFileSync(path.join(ROOT, "components", file), "utf8");
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      const text = node.getText().trim();
      if (text && !ALLOWED.test(text)) found.push(`text "${text}"`);
    }
    if (ts.isJsxAttribute(node) && TEXT_ATTRS.has(node.name.getText()) && node.initializer) {
      const init = node.initializer;
      const literal = ts.isStringLiteral(init)
        ? init.text
        : ts.isJsxExpression(init) && init.expression && (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))
          ? init.expression.text
          : null;
      // alt="" marks a decorative image.
      if (literal && !ALLOWED.test(literal)) found.push(`${node.name.getText()}="${literal}"`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

describe("no screen has a hard-coded user-facing string (UPDATES-07 §3)", () => {
  it.each(COMPONENTS)("%s", (file) => {
    expect(hardCoded(file)).toEqual([]);
  });

  it("the check finds one when there is one", () => {
    const sample = path.join(ROOT, "components", "__sample.tsx");
    fs.writeFileSync(sample, 'export const X = () => <p aria-label="Hello">Hard-coded</p>;\n');
    try {
      expect(hardCoded("__sample.tsx")).toEqual(['aria-label="Hello"', 'text "Hard-coded"']);
    } finally {
      fs.rmSync(sample);
    }
  });

  // lib/ui/strings/index.ts reads it as "./en"; everything else goes through stringsFor / useStrings.
  it("English text is read only through the language files (layout's link previews excepted)", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        const rel = path.join(dir, e.name);
        if (e.isDirectory()) walk(rel);
        else if (/\.tsx?$/.test(e.name) && /strings\/en["']/.test(fs.readFileSync(path.join(ROOT, rel), "utf8"))) offenders.push(rel);
      }
    };
    for (const dir of ["app", "components", "lib"]) walk(dir);
    expect(offenders).toEqual([path.normalize("app/layout.tsx")]);
  });
});
