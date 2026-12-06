"use client";
/*
 * The app frame (docs/ui/UPDATES-01.md, UPDATES-02.md, UPDATES-03.md): the header, the menu,
 * and one screen at a time, all on "/" (no route per screen):
 *
 *   Scan (shutter or gallery) --\
 *                                >-- Grading (at least 2 s, until the answer) --> Grades -- "Scan another" --> Scan
 *   List (search) -------------/                                               \-> an error screen
 *
 * Founder 2026-12-02 (UPDATES-02 §7): Back on Grades or Grading does what "Scan another
 * supplement" does (one history entry is pushed when grading starts, so Back never leaves
 * the app); a refresh starts again on Scan (the answer and the photo live only in memory);
 * there is no link to a Grades screen.
 *
 * Errors (UPDATES-03 §3, founder 2026-12-02): which answer shows which screen is
 * lib/ui/scan-answer.ts. "Try again" on offline, generic and paused repeats the same
 * request (the same photo or selection, kept in memory) through Grading; on a label or
 * photo problem it goes back to Scan. Back on an error screen = "Back to scan". Leaving an
 * error screen clears it; only "Scan another supplement" (and Back on Grades) clears the
 * List's choices. A gallery file that is not PNG, JPEG, WebP or GIF up to 12 MB shows "That
 * photo can't be used" without a request; every photo sent is shrunk to fit Vercel's
 * request limit first (lib/ui/photo.ts).
 *
 * The theme is light by default and the menu switch holds for this visit only (founder
 * 2026-12-01).
 *
 * Checkpoint 4 (UPDATES-04, founder 2026-12-03): the app-opening screen shows on the first
 * visit only (lib/ui/intro.ts), for at least 2.4 s and until the fonts are ready, then Scan
 * (so the camera is asked for only once Scan appears). Until the flag is read the page is a
 * blank surface: the server cannot know it. The menu's How it works opens its screen from
 * every screen with the header; from Grades or an error screen that leaves the flow as "Back
 * to scan" does (the answer is dropped, the List keeps its choices).
 *
 * Checkpoint 5 (UPDATES-05, founder 2026-12-06): the waiting list. GET /api/waitlist once on
 * load; only when it says available do the Waiting List buttons show (Scan, List, Grades). On a
 * phone they open the pop-up; on PC (lib/ui/waitlist.ts WIDE_QUERY) they switch to the waiting
 * list page, which is also PC's first screen (from Grades that leaves the flow as How it works
 * does). Until PC screens are designed, the other screens show in a centered 390 px column.
 * Narrowing the window on the PC page goes to Scan. The source tag (?source=) is read once.
 */
import { useCallback, useEffect, useRef, useState } from "react";

import styles from "./AppShell.module.css";
import { ErrorScreen } from "./ErrorScreen";
import { GradesScreen } from "./GradesScreen";
import { GradingScreen } from "./GradingScreen";
import { HowScreen } from "./HowScreen";
import { IntroScreen } from "./IntroScreen";
import { Header, type Screen } from "./Header";
import { ListScreen } from "./ListScreen";
import { MenuDrawer, type Theme } from "./MenuDrawer";
import { ScanScreen } from "./ScanScreen";
import { WaitlistButton } from "./WaitlistButton";
import { WaitlistDialog } from "./WaitlistDialog";
import { WaitlistPage } from "./WaitlistPage";
import { useIntroPhase } from "./useIntro";
import { useWide } from "./useWide";
import type { ManualScanRequest, ScanResponse } from "@/lib/api/contract";
import { checkPhoto, fitPhoto } from "@/lib/ui/photo";
import { readScanAnswer, type ErrorAction, type ErrorKind, type ScanAnswer, type ScanOrigin } from "@/lib/ui/scan-answer";
import { strings } from "@/lib/ui/strings";
import { JOIN_TIMEOUT_MS, WIDE_QUERY, readAvailability, readSource, type WaitlistAnswer } from "@/lib/ui/waitlist";

type View = Screen | "how" | "grading" | "grades" | "error" | "waitlist";

/** The Grading screen stays at least this long, even when the answer is faster (UPDATES-02 §2). */
const MIN_GRADING_MS = 2000;
/** Longer than the route's own 60 s limit: past this the request counts as no answer. */
const REQUEST_TIMEOUT_MS = 75_000;
const HISTORY_MARK = "bsproof-grades";

/** What was sent, kept so "Try again" can send it again. */
interface ScanRequest {
  origin: ScanOrigin;
  /** The photo sent (after fitPhoto), or null for a typed scan. */
  photo: Blob | null;
  /** The typed body, or null for a photo. */
  json: string | null;
}

interface Leave {
  screen: Screen | "how" | "waitlist";
  /** "Scan another supplement" and Back on Grades clear the List's choices; errors keep them. */
  clear: boolean;
}

function requestInit(req: ScanRequest): RequestInit {
  if (req.photo) {
    const body = new FormData();
    body.append("image", req.photo, req.photo.type === "image/jpeg" ? "label.jpg" : "label");
    return { body };
  }
  return { body: req.json, headers: { "content-type": "application/json" } };
}

export function AppShell() {
  // null until the person moves: the first screen is the waiting list page on PC, Scan on a phone.
  const [chosen, setView] = useState<View | null>(null);
  const wide = useWide();
  const view: View = chosen ?? (wide ? "waitlist" : "scan");
  const [theme, setTheme] = useState<Theme>("light");
  const [menuOpen, setMenuOpen] = useState(false);
  // The List stays mounted once opened, so its choices survive a trip to Scan (as in the design).
  const [listOpened, setListOpened] = useState(false);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [error, setError] = useState<ErrorKind | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const intro = useIntroPhase();
  // The waiting list: null until GET /api/waitlist answers.
  const [available, setAvailable] = useState<boolean | null>(null);
  const [waitOpen, setWaitOpen] = useState(false);
  const waitOpener = useRef<HTMLElement | null>(null);
  const [source] = useState(() => (typeof window === "undefined" ? undefined : readSource(window.location.search)));

  const inFlow = useRef(false);
  const viewRef = useRef<View>("scan");
  const request = useRef<AbortController | null>(null);
  const lastRequest = useRef<ScanRequest | null>(null);
  const pendingLeave = useRef<Leave | null>(null);
  const photoRef = useRef<string | null>(null);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Is the waiting list open? Asked once (UPDATES-05 §6).
  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, JOIN_TIMEOUT_MS);
    void (async () => {
      let answer: WaitlistAnswer;
      try {
        const res = await fetch("/api/waitlist/", { cache: "no-store", signal: controller.signal });
        answer = { http: res.status, body: await res.json().catch(() => null) };
      } catch {
        if (controller.signal.aborted && !timedOut) return; // unmounted
        answer = timedOut ? "timeout" : "no_answer";
      } finally {
        window.clearTimeout(timer);
      }
      setAvailable(readAvailability(answer, navigator.onLine));
    })();
    return () => controller.abort();
  }, []);

  // Crossing the breakpoint keeps the screen shown, except that narrowed on the PC page (there
  // is no phone page) it is Scan. The first screen is fixed here too, so widening never
  // jumps to the page.
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      setView((v) => {
        const shown = v ?? (e.matches ? "scan" : "waitlist");
        return !e.matches && shown === "waitlist" ? "scan" : shown;
      });
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Back to the button that opened the pop-up once it is gone and the page is no longer inert.
  const waitWasOpen = useRef(false);
  useEffect(() => {
    if (waitWasOpen.current && !waitOpen) {
      const opener = waitOpener.current;
      if (opener?.isConnected) opener.focus();
      else menuButton.current?.focus();
    }
    waitWasOpen.current = waitOpen;
  }, [waitOpen]);

  // Back to the menu button once the menu is gone and the page is no longer inert,
  // unless the menu opened a screen (How it works), which takes the focus itself.
  const menuWasOpen = useRef(false);
  const menuOpenedScreen = useRef(false);
  useEffect(() => {
    if (menuWasOpen.current && !menuOpen && !menuOpenedScreen.current) menuButton.current?.focus();
    menuOpenedScreen.current = false;
    menuWasOpen.current = menuOpen;
  }, [menuOpen]);

  const setPhoto = useCallback((url: string | null) => {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    photoRef.current = url;
    setPhotoUrl(url);
  }, []);

  /** Leave Grading, Grades or an error screen for Scan or List. */
  const applyLeave = useCallback(
    ({ screen, clear }: Leave) => {
      inFlow.current = false;
      request.current?.abort();
      request.current = null;
      lastRequest.current = null;
      setResult(null);
      setError(null);
      setPhoto(null);
      if (clear) setListOpened(false);
      if (screen === "list") setListOpened(true);
      setView(screen);
    },
    [setPhoto],
  );

  /** Pop the history entry the flow pushed (popstate then applies `leave`), or apply it now. */
  const leave = useCallback(
    (next: Leave) => {
      if ((window.history.state as { mark?: string } | null)?.mark === HISTORY_MARK) {
        pendingLeave.current = next;
        window.history.back();
      } else {
        applyLeave(next);
      }
    },
    [applyLeave],
  );

  useEffect(() => {
    const onPop = () => {
      if (!inFlow.current) return;
      // Back: on an error screen = "Back to scan"; on Grading or Grades = "Scan another supplement".
      const next = pendingLeave.current ?? { screen: "scan" as const, clear: viewRef.current !== "error" };
      pendingLeave.current = null;
      applyLeave(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [applyLeave]);

  useEffect(() => () => {
    request.current?.abort();
    if (photoRef.current) URL.revokeObjectURL(photoRef.current);
  }, []);

  /** Enter the flow: one history entry, so Back returns to Scan instead of leaving the app. */
  function enterFlow() {
    if (!inFlow.current) window.history.pushState({ mark: HISTORY_MARK }, "");
    inFlow.current = true;
  }

  function showError(kind: ErrorKind) {
    setError(kind);
    setView("error");
  }

  async function grade(req: ScanRequest) {
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    lastRequest.current = req;
    enterFlow();
    setError(null);
    setPhoto(req.photo ? URL.createObjectURL(req.photo) : null);
    setView("grading");

    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    const minimum = new Promise((done) => window.setTimeout(done, MIN_GRADING_MS));

    let answer: ScanAnswer;
    try {
      const res = await fetch("/api/scan/", { ...requestInit(req), method: "POST", cache: "no-store", signal: controller.signal });
      answer = { http: res.status, body: await res.json().catch(() => null) };
    } catch {
      answer = "no_answer";
    } finally {
      window.clearTimeout(timeout);
    }
    await minimum;
    // Left already (Back), or a newer scan replaced this one.
    if (request.current !== controller || (controller.signal.aborted && !timedOut)) return;
    request.current = null;

    const outcome = readScanAnswer(answer, req.origin);
    if (outcome.ok) {
      setResult(outcome.result);
      setView("grades");
    } else {
      showError(outcome.error);
    }
  }

  /** A camera photo or a checked gallery file: shrunk if needed, then graded. */
  async function gradePhoto(photo: Blob) {
    const fitted = await fitPhoto(photo);
    if (!fitted) {
      enterFlow();
      showError("rejected");
      return;
    }
    void grade({ origin: "photo", photo: fitted, json: null });
  }

  function gradeGallery(file: File) {
    if (!checkPhoto(file)) {
      // Not sent: the API would refuse it (UPDATES-03 §2).
      enterFlow();
      showError("rejected");
      return;
    }
    void gradePhoto(file);
  }

  function gradeChoice(choice: { ingredient: string; form: string }) {
    const body: ManualScanRequest = { source: "manual", ingredient: choice.ingredient, form: choice.form };
    void grade({ origin: "typed", photo: null, json: JSON.stringify(body) });
  }

  function showScreen(next: Screen) {
    if (next === "list") setListOpened(true);
    setView(next);
  }

  /** An error screen's button: send the same request again, or go to Scan or List. */
  function onErrorAction(action: ErrorAction) {
    if (action === "retry" && lastRequest.current) void grade(lastRequest.current);
    else leave({ screen: action === "list" ? "list" : "scan", clear: false });
  }

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeWaitlist = useCallback(() => setWaitOpen(false), []);
  const waitlistClosed = useCallback(() => setAvailable(false), []);

  /** A Waiting List button: the pop-up on a phone, the page on PC (UPDATES-05 §5). */
  function openWaitlist() {
    if (wide) {
      if (inFlow.current) leave({ screen: "waitlist", clear: false });
      else setView("waitlist");
      return;
    }
    waitOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setWaitOpen(true);
  }

  /** The menu's How it works (UPDATES-04 §3); from Grades or an error it leaves the flow. */
  function openHow() {
    menuOpenedScreen.current = view !== "how";
    setMenuOpen(false);
    if (view === "how") return;
    if (inFlow.current) leave({ screen: "how", clear: false });
    else setView("how");
  }

  // Until the first-visit flag is read, a blank surface; on the first visit, the opening screen
  // alone (no header, no menu, and no Scan, so no camera request).
  if (intro === "boot") return <div className={styles.app} />;
  if (intro === "intro") return <IntroScreen />;

  return (
    // On PC, every screen but the waiting list page sits in the 390 px column (data-column).
    <div className={styles.app} data-column={(wide && view !== "waitlist") || undefined}>
      {view !== "waitlist" && <h1 className="sr-only">{strings.appName}</h1>}
      {/* While the menu or the pop-up is open the page behind it is inert: no focus, no taps. */}
      <div className={styles.page} inert={menuOpen || waitOpen}>
        {/* The camera runs only while Scan is mounted. */}
        {view === "scan" && <ScanScreen onPhoto={(p) => void gradePhoto(p)} onGallery={gradeGallery} onList={() => showScreen("list")} />}
        {(listOpened || view === "list") && <ListScreen hidden={view !== "list"} onSearch={gradeChoice} onScan={() => showScreen("scan")} />}
        {view === "grading" && <GradingScreen />}
        {view === "grades" && result && (
          <GradesScreen
            result={result}
            photoUrl={photoUrl}
            onAgain={() => leave({ screen: "scan", clear: true })}
            onWaitlist={available ? openWaitlist : undefined}
          />
        )}
        {view === "error" && error && <ErrorScreen kind={error} onAction={onErrorAction} />}
        {view === "how" && <HowScreen onDone={() => showScreen("scan")} />}
        {view === "waitlist" && (
          <WaitlistPage
            available={available}
            source={source}
            onUnavailable={waitlistClosed}
            theme={theme}
            onTheme={setTheme}
            onHowItWorks={() => setView("how")}
            onScan={() => showScreen("scan")}
          />
        )}
        {available && (view === "scan" || view === "list") && <WaitlistButton onOpen={openWaitlist} />}
        {view !== "grading" && view !== "waitlist" && (
          <Header
            screen={view === "list" ? "list" : "scan"}
            showSwitch={view === "scan" || view === "list"}
            onScreen={showScreen}
            onOpenMenu={() => setMenuOpen(true)}
            menuButtonRef={menuButton}
          />
        )}
      </div>
      {waitOpen && <WaitlistDialog available={available !== false} source={source} onUnavailable={waitlistClosed} onClose={closeWaitlist} />}
      {menuOpen && <MenuDrawer theme={theme} onTheme={setTheme} onClose={closeMenu} howCurrent={view === "how"} onHowItWorks={openHow} />}
    </div>
  );
}
