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
 * 2026-12-01). The language (UPDATES-07, lib/ui/lang.ts) is remembered on this device; a
 * choice re-renders in place, and <html lang> and the tab title follow it.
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
 *
 * Checkpoint 6 (UPDATES-06, founder 2026-12-06): sign-in, the account menu and History.
 * - GET /api/scan's `photo_sign_in_required` decides whether a photo needs sign-in. Signed out,
 *   the shutter and the gallery button open the sign-in sheet and capture nothing; after signing
 *   in the person is back on Scan and presses again. This build without a Google client while
 *   the server requires sign-in: the paused screen.
 * - Every scan carries the session's token when there is one. A photo answered 401 (the session
 *   ended): the photo is kept in memory, the sheet says "Your session ended…", and once signed
 *   in the same photo is sent through Grading. Closing the sheet, choosing the List or reloading
 *   drops it.
 * - A List search answered `history.reason: "session_ended"`: its Grades show with the "isn't
 *   in your History" note, and the person is signed out (founder-approved).
 * - The profile button opens the account drawer (closing the menu). History opens past scans
 *   (view "past": the saved answer through GradesScreen, nothing re-run); their back button and
 *   Back reopen the drawer on History. Deleting goes back there with "Scan deleted.".
 */
import { useCallback, useEffect, useRef, useState } from "react";

import styles from "./AppShell.module.css";
import { AccountDrawer, type AccountPanel } from "./AccountDrawer";
import { ErrorScreen } from "./ErrorScreen";
import { GradesScreen } from "./GradesScreen";
import { GradingScreen } from "./GradingScreen";
import type { HistoryCache } from "./HistoryPanel";
import { HowScreen } from "./HowScreen";
import { IntroScreen } from "./IntroScreen";
import { Header, type Screen } from "./Header";
import { ListScreen } from "./ListScreen";
import { MenuDrawer, type Theme } from "./MenuDrawer";
import { DeleteButton, DeleteDialog, PastScanTop, type DeleteOutcome } from "./PastScan";
import { ScanScreen } from "./ScanScreen";
import { SignInSheet } from "./SignInSheet";
import { useAuth } from "./useAuth";
import { WaitlistButton } from "./WaitlistButton";
import { WaitlistDialog } from "./WaitlistDialog";
import { WaitlistPage } from "./WaitlistPage";
import { useIntroPhase } from "./useIntro";
import { useWide } from "./useWide";
import type { HistoryDetail, ManualScanRequest, ScanCapabilities, ScanResponse } from "@/lib/api/contract";
import { authHeader, clearEnded, sessionEnded, signInConfigured } from "@/lib/auth/browser";
import { initialOf } from "@/lib/ui/account";
import { showNotSaved } from "@/lib/ui/history";
import { checkPhoto, fitPhoto } from "@/lib/ui/photo";
import { readScanAnswer, type ErrorAction, type ErrorKind, type ScanAnswer, type ScanOrigin } from "@/lib/ui/scan-answer";
import { useLang, useStrings } from "./useLang";
import { brand } from "@/lib/ui/brand";
import { JOIN_TIMEOUT_MS, WIDE_QUERY, readAvailability, readSource, type WaitlistAnswer } from "@/lib/ui/waitlist";

type View = Screen | "how" | "grading" | "grades" | "error" | "waitlist" | "past";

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
  /** Then open the account drawer on History (leaving a past scan). */
  history?: boolean;
}

function requestInit(req: ScanRequest, auth: Record<string, string>): RequestInit {
  if (req.photo) {
    const body = new FormData();
    body.append("image", req.photo, req.photo.type === "image/jpeg" ? "label.jpg" : "label");
    return { body, headers: auth };
  }
  return { body: req.json, headers: { "content-type": "application/json", ...auth } };
}

export function AppShell() {
  const strings = useStrings();
  const lang = useLang();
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
  // Checkpoint 6: sign-in, the account drawer, History, past scans.
  const auth = useAuth();
  const signedIn = auth.status === "signed_in";
  const [photoSignIn, setPhotoSignIn] = useState<boolean | null>(null);
  const [signOpen, setSignOpen] = useState(false);
  const keptPhoto = useRef<Blob | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountPanel, setAccountPanel] = useState<AccountPanel>("none");
  const [historyCache, setHistoryCache] = useState<HistoryCache | null>(null);
  const [toast, setToast] = useState(false);
  const [past, setPast] = useState<{ detail: HistoryDetail; hasPhoto: boolean } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [notSaved, setNotSaved] = useState(false);
  const profileButton = useRef<HTMLButtonElement>(null);
  const openingPast = useRef(false);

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

  // The page itself is built in English (app/layout.tsx); the chosen language from here on.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = strings.meta.title;
  }, [lang, strings]);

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

  // Does a photo need sign-in here? Asked once; until it answers, yes when this build can sign in.
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const res = await fetch("/api/scan/", { cache: "no-store", signal: controller.signal });
        const body = (await res.json()) as Partial<ScanCapabilities>;
        if (typeof body.photo_sign_in_required === "boolean") setPhotoSignIn(body.photo_sign_in_required);
      } catch {
        /* unknown: the server decides, and a 401 opens the sheet */
      }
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
    (next: Leave) => {
      const { screen, clear } = next;
      inFlow.current = false;
      request.current?.abort();
      request.current = null;
      lastRequest.current = null;
      setResult(null);
      setError(null);
      setPhoto(null);
      setPast(null);
      setNotSaved(false);
      if (clear) setListOpened(false);
      if (screen === "list") setListOpened(true);
      setView(screen);
      if (next.history) {
        setAccountPanel("history");
        setAccountOpen(true);
      }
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
      // On a past scan Back returns to History, like its back button.
      const fallbackLeave: Leave =
        viewRef.current === "past" ? { screen: "scan", clear: false, history: true } : { screen: "scan", clear: viewRef.current !== "error" };
      const next = pendingLeave.current ?? fallbackLeave;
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
    const token = await authHeader();
    const sentSignedIn = Boolean(token.authorization);
    try {
      const res = await fetch("/api/scan/", { ...requestInit(req, token), method: "POST", cache: "no-store", signal: controller.signal });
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
      const result = outcome.result;
      setNotSaved(showNotSaved(result, sentSignedIn));
      if (sentSignedIn && result.history?.reason === "session_ended") void sessionEnded();
      setResult(result);
      setView("grades");
    } else if ("signIn" in outcome) {
      // Signed out or the session ended: keep the photo, ask to sign in, then send it again.
      if (sentSignedIn) await sessionEnded();
      keptPhoto.current = req.photo;
      leave({ screen: "scan", clear: false });
      setSignOpen(true);
    } else {
      showError(outcome.error);
    }
  }

  /**
   * The shutter or the gallery button was pressed (UPDATES-06 §2): go ahead, or open the sign-in
   * sheet (nothing captured), or, when this build cannot sign in, the paused screen.
   */
  function mayCapture(): boolean {
    const required = photoSignIn ?? signInConfigured();
    if (!required || signedIn) return true;
    if (!signInConfigured()) {
      enterFlow();
      showError("paused");
      return false;
    }
    keptPhoto.current = null;
    setSignOpen(true);
    return false;
  }

  /** The sheet closed without signing in: the kept photo and the "ended" line are dropped. */
  const closeSignIn = useCallback(() => {
    keptPhoto.current = null;
    setSignOpen(false);
    clearEnded();
  }, []);

  function signedInFromSheet() {
    setSignOpen(false);
    const photo = keptPhoto.current;
    keptPhoto.current = null;
    if (photo) void grade({ origin: "photo", photo, json: null });
  }

  function signInToList() {
    closeSignIn();
    showScreen("list");
  }

  /** The profile button: the account drawer (the menu closes). */
  function openAccount() {
    setMenuOpen(false);
    setAccountPanel("none");
    setAccountOpen(true);
  }

  const closeAccount = useCallback(() => {
    setAccountOpen(false);
    setAccountPanel("none");
    setToast(false);
    clearEnded();
  }, []);

  /** Leave whatever is shown for Scan (History's "Scan a supplement", Log out). */
  function toScan() {
    if (inFlow.current) leave({ screen: "scan", clear: false });
    else setView("scan");
  }

  /** A History entry, fetched: show it as it was saved. */
  function openPast(detail: HistoryDetail, hasPhoto: boolean) {
    request.current?.abort();
    request.current = null;
    lastRequest.current = null;
    setResult(null);
    setError(null);
    setPhoto(null);
    setNotSaved(false);
    enterFlow();
    setPast({ detail, hasPhoto });
    setView("past");
    openingPast.current = true;
    setAccountOpen(false);
    setAccountPanel("none");
    setToast(false);
  }

  async function deletePast(): Promise<DeleteOutcome> {
    if (!past) return "failed";
    try {
      const res = await fetch(`/api/history/${encodeURIComponent(past.detail.id)}/`, {
        method: "DELETE",
        headers: await authHeader(),
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      // Already gone counts as deleted: the goal is that it does not exist.
      if (res.ok || res.status === 404) return "deleted";
      if (res.status === 401) return "session_ended";
      return "failed";
    } catch {
      return "failed";
    }
  }

  function pastDeleted(outcome: "deleted" | "session_ended") {
    const id = past?.detail.id;
    setDeleteOpen(false);
    if (outcome === "deleted") {
      setHistoryCache((c) => (c ? { ...c, items: c.items.filter((i) => i.id !== id) } : c));
      setToast(true);
    } else {
      setHistoryCache(null);
      void sessionEnded();
    }
    leave({ screen: "scan", clear: false, history: true });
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
  const toastDone = useCallback(() => setToast(false), []);
  const shutter = useCallback(
    () => document.querySelector<HTMLElement>(`[aria-label="${strings.scan.shutter}"]`) ?? menuButton.current,
    [strings],
  );
  const profileFallback = useCallback(() => profileButton.current ?? menuButton.current, []);
  const restoreAccountFocus = useCallback(() => {
    const opening = openingPast.current;
    openingPast.current = false;
    return !opening;
  }, []);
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
      {view !== "waitlist" && <h1 className="sr-only">{brand.appName}</h1>}
      {/* While the menu or the pop-up is open the page behind it is inert: no focus, no taps. */}
      <div className={styles.page} inert={menuOpen || waitOpen || signOpen || accountOpen || deleteOpen}>
        {/* The camera runs only while Scan is mounted. */}
        {view === "scan" && (
          <ScanScreen onPhoto={(p) => void gradePhoto(p)} onGallery={gradeGallery} onList={() => showScreen("list")} mayCapture={mayCapture} />
        )}
        {(listOpened || view === "list") && <ListScreen hidden={view !== "list"} onSearch={gradeChoice} onScan={() => showScreen("scan")} />}
        {view === "grading" && <GradingScreen />}
        {view === "grades" && result && (
          <GradesScreen
            result={result}
            photoUrl={photoUrl}
            onAgain={() => leave({ screen: "scan", clear: true })}
            onWaitlist={available ? openWaitlist : undefined}
            notSaved={notSaved}
          />
        )}
        {view === "past" && past && (
          <GradesScreen
            key={past.detail.id}
            result={past.detail.scan}
            photoUrl={past.detail.photo_url}
            onAgain={() => leave({ screen: "scan", clear: true })}
            onWaitlist={available ? openWaitlist : undefined}
            top={<PastScanTop detail={past.detail} onBack={() => leave({ screen: "scan", clear: false, history: true })} />}
            bottom={<DeleteButton onPress={() => setDeleteOpen(true)} />}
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
            onOpenMenu={() => {
              setAccountOpen(false);
              setMenuOpen(true);
            }}
            menuButtonRef={menuButton}
            signedIn={signedIn}
            initial={signedIn ? initialOf(auth.email) : null}
            onOpenAccount={openAccount}
            profileButtonRef={profileButton}
          />
        )}
      </div>
      {waitOpen && <WaitlistDialog available={available !== false} source={source} onUnavailable={waitlistClosed} onClose={closeWaitlist} />}
      {signOpen && (
        <SignInSheet
          theme={theme}
          ended={auth.status === "signed_out" && auth.ended}
          onClose={closeSignIn}
          onList={signInToList}
          onSignedIn={signedInFromSheet}
          fallback={shutter}
        />
      )}
      {accountOpen && (
        <AccountDrawer
          theme={theme}
          auth={auth}
          panel={accountPanel}
          onPanel={setAccountPanel}
          historyCache={historyCache}
          onHistoryCache={setHistoryCache}
          toast={toast}
          onToastDone={toastDone}
          onClose={closeAccount}
          onOpenPast={(item, detail) => openPast(detail, item.has_photo)}
          onScan={() => {
            closeAccount();
            toScan();
          }}
          onLoggedOut={() => {
            setHistoryCache(null);
            closeAccount();
            toScan();
          }}
          fallback={profileFallback}
          restore={restoreAccountFocus}
        />
      )}
      {deleteOpen && past && (
        <DeleteDialog
          hasPhoto={past.hasPhoto}
          onDelete={deletePast}
          onKeep={() => setDeleteOpen(false)}
          onDeleted={pastDeleted}
          fallback={profileFallback}
        />
      )}
      {menuOpen && <MenuDrawer theme={theme} onTheme={setTheme} onClose={closeMenu} howCurrent={view === "how"} onHowItWorks={openHow} />}
    </div>
  );
}
