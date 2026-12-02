/*
 * UI checkpoint 3 (docs/ui/UPDATES-03.md): the gallery button, the six error screens and
 * which answer shows which, the retry (a repeat sends the same photo or selection), the
 * camera-denied state, the device-side photo checks, both themes, phone sizes. The List
 * states are in checkpoint1.spec.ts. Photo answers are served by page.route (the committed
 * real examples where one exists): nothing here calls a model.
 */
import fs from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";

test.describe.configure({ timeout: 120_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

type Answer = { status: number; body: unknown } | "abort";

function example(name: string): { status: number; body: unknown } {
  const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), "docs", "api", "examples", `${name}.json`), "utf8"));
  return { status: e.http_status, body: e.body };
}

/** Answer each POST /api/scan/ with the next answer (the last repeats); record what was sent. */
async function answerScans(page: Page, answers: Answer[]) {
  const sent: Array<{ type: string; body: Buffer }> = [];
  await page.route("**/api/scan/", async (route: Route) => {
    if (route.request().method() !== "POST") return route.fallback();
    sent.push({ type: route.request().headers()["content-type"] ?? "", body: route.request().postDataBuffer() ?? Buffer.alloc(0) });
    const answer = answers[Math.min(sent.length - 1, answers.length - 1)];
    if (answer === "abort") return route.abort("internetdisconnected");
    return route.fulfill({ status: answer.status, json: answer.body });
  });
  return sent;
}

/** The image part of a multipart body (the bytes between the part's headers and the boundary). */
function imagePart(body: Buffer): { type: string; bytes: Buffer } {
  const text = body.toString("latin1");
  const type = /Content-Type: (\S+)/.exec(text)?.[1] ?? "";
  const start = text.indexOf("\r\n\r\n") + 4;
  const end = text.lastIndexOf("\r\n--");
  return { type, bytes: body.subarray(start, end) };
}

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(result.violations).toEqual([]);
}

const shutter = (page: Page) => page.getByRole("button", { name: "Take a picture" });
const gallery = (page: Page) => page.getByRole("button", { name: "Choose a photo from your gallery" });
const picker = (page: Page) => page.locator('input[type="file"]');
const title = (page: Page, text: string) => page.getByRole("heading", { name: text, exact: true });
const grades = (page: Page) => page.getByRole("heading", { name: "Ingredients", level: 1 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function setTheme(page: Page, theme: "Light" | "Dark") {
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: theme }).click();
  await page.keyboard.press("Escape");
}

async function takePhoto(page: Page) {
  await page.goto("/");
  await expect(shutter(page)).toBeEnabled();
  await shutter(page).click();
}

async function chooseInList(page: Page) {
  await page.getByRole("button", { name: "Graded supplements list" }).click();
  await page.getByRole("button", { name: /^Supplement / }).click();
  await button(page, "Creatine").click();
  await page.getByRole("button", { name: /^Form / }).click();
  await button(page, "Creatine monohydrate").click();
}

/** A real PNG drawn in the page: noise, so it does not compress (about 3 bytes a pixel). */
async function noisePng(page: Page, side: number): Promise<Buffer> {
  const b64 = await page.evaluate(async (n) => {
    const canvas = document.createElement("canvas");
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(n, n);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = Math.random() * 256;
      img.data[i + 1] = Math.random() * 256;
      img.data[i + 2] = Math.random() * 256;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/png"));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, side);
  return Buffer.from(b64, "base64");
}

/* ------------------------------------------------- the §3 table, photo answers */

const photoRows: Array<[string, Answer, string]> = [
  ["200 not_a_supplement_label", example("photo-not-a-supplement-label"), "That doesn't look like a supplement label"],
  ["200 label_unreadable", { status: 200, body: { status: "label_unreadable", error: "x" } }, "We couldn't read the label"],
  ["415 bad_request (image type)", example("error-photo-unsupported-type"), "That photo can't be used"],
  ["413 from Vercel (not JSON)", { status: 413, body: null }, "That photo can't be used"],
  ["503 analyzer_unavailable", example("error-photo-analyzer-unavailable"), "Photo scanning is paused"],
  ["no answer", "abort", "No connection"],
  ["500 analyzer_failed", { status: 500, body: { status: "analyzer_failed", error: "x" } }, "Something went wrong"],
  ["503 scan_history_required_unavailable", { status: 503, body: { status: "scan_history_required_unavailable", error: "x" } }, "Something went wrong"],
  ["504 from Vercel", { status: 504, body: null }, "Something went wrong"],
];

test.describe("which answer shows which screen (photo)", () => {
  for (const [name, answer, screen] of photoRows) {
    test(`${name} -> ${screen}`, async ({ page }) => {
      await answerScans(page, [answer]);
      await takePhoto(page);
      await expect(title(page, screen)).toBeVisible({ timeout: 10_000 });
      // Header: menu and profile only, no Scan/List switch.
      await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Scan", exact: true })).toHaveCount(0);
    });
  }
});

/* ------------------------------------------------------------ the buttons */

test.describe("the buttons", () => {
  test("not a label: Try again goes to Scan; nothing is sent again", async ({ page }) => {
    const sent = await answerScans(page, [example("photo-not-a-supplement-label")]);
    await takePhoto(page);
    await button(page, "Try again").click({ timeout: 10_000 });
    await expect(shutter(page)).toBeEnabled();
    expect(sent).toHaveLength(1);
  });

  test("unreadable: the tips; Choose from the list goes to the List", async ({ page }) => {
    await answerScans(page, [{ status: 200, body: { status: "label_unreadable" } }]);
    await takePhoto(page);
    for (const tip of ["Good light, without glare", "Phone steady and facing the label", "The whole panel inside the frame"]) {
      await expect(page.getByText(tip)).toBeVisible({ timeout: 10_000 });
    }
    await button(page, "Choose from the list").click();
    await expect(page.getByRole("button", { name: "Graded supplements list" })).toHaveAttribute("aria-pressed", "true");
  });

  for (const [name, first, primary] of [
    ["offline", "abort", "Try again"],
    ["generic", { status: 500, body: { status: "analyzer_failed" } }, "Try again"],
    ["paused (its secondary)", example("error-photo-analyzer-unavailable"), null],
  ] as const) {
    test(`${name}: Try again sends the same photo again, through Grading`, async ({ page }) => {
      const sent = await answerScans(page, [first, example("photo-two-ingredients")]);
      await takePhoto(page);
      const retry = primary ? button(page, primary) : page.getByRole("button", { name: "Try again" });
      await retry.click({ timeout: 10_000 });
      const started = Date.now();
      await expect(page.getByRole("status").filter({ hasText: "Grading your supplement…" })).toBeVisible();
      await expect(grades(page)).toBeVisible({ timeout: 10_000 });
      expect(Date.now() - started).toBeGreaterThanOrEqual(1900);
      expect(sent).toHaveLength(2);
      expect(imagePart(sent[1].body).bytes.equals(imagePart(sent[0].body).bytes)).toBe(true);
      // The photo kept is the one shown on Grades.
      await page.getByRole("button", { name: "About your photo" }).click();
      await expect(page.getByRole("img", { name: "Your photo of the label" })).toBeVisible();
    });
  }

  test("paused: Choose from the list is the primary button", async ({ page }) => {
    await answerScans(page, [example("error-photo-analyzer-unavailable")]);
    await takePhoto(page);
    const buttons = page.locator("main[data-error] button");
    await expect(buttons).toHaveText(["Choose from the list", "Try again"], { timeout: 10_000 });
  });

  test("generic: Back to scan; Back in the browser also goes to Scan", async ({ page }) => {
    await answerScans(page, [{ status: 500, body: { status: "analyzer_failed" } }]);
    await takePhoto(page);
    await button(page, "Back to scan").click({ timeout: 10_000 });
    await expect(shutter(page)).toBeEnabled();
    await shutter(page).click();
    await expect(title(page, "Something went wrong")).toBeVisible({ timeout: 10_000 });
    await page.goBack();
    await expect(shutter(page)).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
  });
});

/* -------------------------------------------------------------- typed scans */

test.describe("typed scans", () => {
  test("generic: Try again sends the same selection; the List keeps it after Back to scan", async ({ page }) => {
    const sent = await answerScans(page, [{ status: 500, body: { status: "analyzer_failed" } }, { status: 500, body: { status: "analyzer_failed" } }]);
    await page.goto("/");
    await chooseInList(page);
    await page.getByRole("button", { name: "Search grades" }).click();
    await button(page, "Try again").click({ timeout: 10_000 });
    await expect(title(page, "Something went wrong")).toBeVisible({ timeout: 10_000 });
    expect(sent).toHaveLength(2);
    expect(sent[1].body.toString()).toBe(sent[0].body.toString());
    expect(JSON.parse(sent[0].body.toString())).toEqual({ source: "manual", ingredient: "creatine", form: "creatine_monohydrate" });
    await button(page, "Back to scan").click();
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await expect(page.getByRole("button", { name: /^Form / })).toHaveText("Creatine monohydrate");
  });

  test("a typed 503 (the kill switch) is generic, not 'scanning paused'", async ({ page }) => {
    await answerScans(page, [{ status: 503, body: { status: "analyzer_unavailable", error: "off" } }]);
    await page.goto("/");
    await chooseInList(page);
    await page.getByRole("button", { name: "Search grades" }).click();
    await expect(title(page, "Something went wrong")).toBeVisible({ timeout: 10_000 });
  });

  test("really offline: No connection; back online, Try again grades the same selection (real backend)", async ({ page, context }) => {
    await page.goto("/");
    await chooseInList(page);
    await context.setOffline(true);
    await page.getByRole("button", { name: "Search grades" }).click();
    await expect(title(page, "No connection")).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("main[data-error] button")).toHaveText(["Try again"]);
    await context.setOffline(false);
    await button(page, "Try again").click();
    await expect(grades(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("region", { name: "Creatine monohydrate", exact: true })).toBeVisible();
  });
});

/* ------------------------------------------------- the gallery, checked on the device */

test.describe("gallery", () => {
  test("the button sits right of the shutter, centred on it", async ({ page }) => {
    await page.goto("/");
    await expect(shutter(page)).toBeEnabled();
    const s = (await shutter(page).boundingBox())!;
    const g = (await gallery(page).boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(g.width).toBe(56);
    expect(Math.round(width - (g.x + g.width))).toBe(48);
    expect(Math.abs(g.y + g.height / 2 - (s.y + s.height / 2))).toBeLessThanOrEqual(1);
  });

  test("a type the API refuses: 'can't be used', nothing sent", async ({ page }) => {
    const sent = await answerScans(page, [example("photo-two-ingredients")]);
    await page.goto("/");
    await picker(page).setInputFiles({ name: "label.heic", mimeType: "image/heic", buffer: Buffer.alloc(2000, 1) });
    await expect(title(page, "That photo can't be used")).toBeVisible();
    await page.waitForTimeout(500);
    expect(sent).toHaveLength(0);
    await button(page, "Try again").click();
    await expect(shutter(page)).toBeEnabled();
  });

  test("over 12 MB: 'can't be used', nothing sent", async ({ page }) => {
    const sent = await answerScans(page, [example("photo-two-ingredients")]);
    await page.goto("/");
    await picker(page).setInputFiles({ name: "big.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(12 * 1024 * 1024 + 1, 1) });
    await expect(title(page, "That photo can't be used")).toBeVisible();
    await page.waitForTimeout(500);
    expect(sent).toHaveLength(0);
  });

  test("a small PNG is sent unchanged and follows the camera's flow", async ({ page }) => {
    const sent = await answerScans(page, [example("photo-two-ingredients")]);
    await page.goto("/");
    const png = await noisePng(page, 200);
    await picker(page).setInputFiles({ name: "label.png", mimeType: "image/png", buffer: png });
    await expect(page.getByRole("status").filter({ hasText: "Grading your supplement…" })).toBeVisible();
    await expect(grades(page)).toBeVisible({ timeout: 10_000 });
    const part = imagePart(sent[0].body);
    expect(part.type).toBe("image/png");
    expect(part.bytes.equals(png)).toBe(true);
    await page.getByRole("button", { name: "About your photo" }).click();
    await expect(page.getByRole("img", { name: "Your photo of the label" })).toBeVisible();
  });

  test("a PNG over 4 MB is shrunk to a JPEG under Vercel's limit before it is sent", async ({ page }) => {
    const sent = await answerScans(page, [example("photo-two-ingredients")]);
    await page.goto("/");
    const png = await noisePng(page, 1500);
    expect(png.length).toBeGreaterThan(4 * 1024 * 1024);
    expect(png.length).toBeLessThanOrEqual(12 * 1024 * 1024);
    await picker(page).setInputFiles({ name: "label.png", mimeType: "image/png", buffer: png });
    await expect(grades(page)).toBeVisible({ timeout: 20_000 });
    expect(sent).toHaveLength(1);
    const part = imagePart(sent[0].body);
    expect(part.type).toBe("image/jpeg");
    expect(part.bytes.length).toBeLessThanOrEqual(4 * 1024 * 1024);
    expect(sent[0].body.length).toBeLessThan(4.5 * 1000 * 1000);
  });

  test("a file that claims to be a JPEG but is not one: 'can't be used'", async ({ page }) => {
    const sent = await answerScans(page, [example("photo-two-ingredients")]);
    await page.goto("/");
    await picker(page).setInputFiles({ name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(5 * 1024 * 1024, 7) });
    await expect(title(page, "That photo can't be used")).toBeVisible({ timeout: 10_000 });
    expect(sent).toHaveLength(0);
  });
});

/* ---------------------------------------------------------------- camera denied */

test.describe("camera denied or missing", () => {
  test("refused: Allow camera asks again; refused at once, it says how to unblock; the gallery works", async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { asks: number }).asks = 0;
      navigator.mediaDevices.getUserMedia = () => {
        (window as unknown as { asks: number }).asks += 1;
        return Promise.reject(new DOMException("denied", "NotAllowedError"));
      };
    });
    const sent = await answerScans(page, [example("photo-two-ingredients")]);
    await page.goto("/");
    await expect(title(page, "Camera access is needed")).toBeVisible();
    await expect(shutter(page)).toBeDisabled();
    await expect(page.locator("video")).toBeHidden();
    await button(page, "Allow camera").click();
    await expect(page.getByText("Your browser is blocking the camera.", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { asks: number }).asks)).toBe(2);

    await button(page, "Choose from the list").click();
    await expect(page.getByRole("button", { name: "Graded supplements list" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Scan", exact: true }).click();

    await expect(gallery(page)).toBeEnabled();
    await picker(page).setInputFiles({ name: "label.png", mimeType: "image/png", buffer: await noisePng(page, 100) });
    await expect(grades(page)).toBeVisible({ timeout: 10_000 });
    expect(sent).toHaveLength(1);
  });

  test("allowed on the second ask: the preview and the shutter come back", async ({ page }) => {
    await page.addInitScript(() => {
      const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      let asks = 0;
      navigator.mediaDevices.getUserMedia = (c) => (++asks === 1 ? Promise.reject(new DOMException("denied", "NotAllowedError")) : real(c));
    });
    await page.goto("/");
    await button(page, "Allow camera").click();
    await expect(shutter(page)).toBeEnabled();
    await expect(page.getByTestId("scan-frame")).toBeVisible();
  });

  test("no camera at all: no Allow camera button; the gallery and the list remain", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("none", "NotFoundError"));
    });
    await page.goto("/");
    await expect(title(page, "Camera access is needed")).toBeVisible();
    await expect(button(page, "Allow camera")).toHaveCount(0);
    await expect(button(page, "Choose from the list")).toBeVisible();
    await expect(gallery(page)).toBeEnabled();
  });
});

/* ------------------------------------------------ themes, accessibility, phone sizes */

const errorStates: Array<[string, Answer]> = [
  ["not a label", example("photo-not-a-supplement-label")],
  ["unreadable", { status: 200, body: { status: "label_unreadable" } }],
  ["rejected", example("error-photo-unsupported-type")],
  ["paused", example("error-photo-analyzer-unavailable")],
  ["offline", "abort"],
  ["generic", { status: 500, body: { status: "analyzer_failed" } }],
];

test.describe("accessibility, light and dark", () => {
  for (const [name, answer] of errorStates) {
    test(`error screen: ${name}`, async ({ page }) => {
      await answerScans(page, [answer]);
      for (const theme of ["Light", "Dark"] as const) {
        await page.goto("/");
        await setTheme(page, theme);
        await expect(shutter(page)).toBeEnabled();
        await shutter(page).click();
        await expect(page.locator("main[data-error]")).toBeVisible({ timeout: 10_000 });
        await expect(page.locator("main[data-error]")).toBeFocused();
        await axe(page);
      }
    });
  }

  test("camera denied", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
    });
    for (const theme of ["Light", "Dark"] as const) {
      await page.goto("/");
      await setTheme(page, theme);
      await button(page, "Allow camera").click();
      await expect(page.getByText("Your browser is blocking the camera.", { exact: false })).toBeVisible();
      await axe(page);
    }
  });

  test("List: loading, failed and empty", async ({ page }) => {
    let mode: "hold" | "fail" | "empty" = "hold";
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route("**/api/graded/", async (route) => {
      if (mode === "hold") await gate;
      if (mode === "fail" || mode === "hold") return route.fulfill({ status: 500, body: "" });
      return route.fulfill({ json: { grading_status: "v3_draft", ingredients: [] } });
    });
    await page.goto("/");
    await setTheme(page, "Dark");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    await expect(page.locator("[aria-busy=true]")).toBeVisible();
    await axe(page);
    mode = "fail";
    release();
    await expect(title(page, "Couldn't load the list")).toBeVisible();
    await axe(page);
    mode = "empty";
    await button(page, "Try again").click();
    await expect(title(page, "No graded supplements yet")).toBeVisible();
    await axe(page);
  });

  test("reduced motion: the skeletons do not pulse", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/graded/", () => undefined); // never answers: stays loading
    await page.goto("/");
    await page.getByRole("button", { name: "Graded supplements list" }).click();
    const skeleton = page.locator("[aria-busy=true] > div").first();
    await expect(skeleton).toBeVisible();
    expect(await skeleton.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});

/* Phone first: at each size nothing scrolls sideways and every button can be reached. */
for (const size of [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`error screens and camera denied hold at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    // The longest error screen (unreadable, with tips) and the one with two buttons.
    for (const answer of [errorStates[1][1], errorStates[5][1]]) {
      await page.unrouteAll();
      await answerScans(page, [answer]);
      await takePhoto(page);
      const main = page.locator("main[data-error]");
      await expect(main).toBeVisible({ timeout: 10_000 });
      const buttons = main.locator("button");
      for (const b of await buttons.all()) {
        await b.scrollIntoViewIfNeeded();
        await expect(b).toBeInViewport();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }

    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
    });
    await page.goto("/");
    for (const name of ["Allow camera", "Choose from the list"]) {
      await button(page, name).scrollIntoViewIfNeeded();
      await expect(button(page, name)).toBeInViewport();
    }
    // The message scrolls above the bottom band: its last button never sits under the shutter.
    await button(page, "Choose from the list").scrollIntoViewIfNeeded();
    const list = (await button(page, "Choose from the list").boundingBox())!;
    const s = (await shutter(page).boundingBox())!;
    expect(list.y + list.height).toBeLessThanOrEqual(s.y);
    await expect(gallery(page)).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
