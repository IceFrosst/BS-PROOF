"use client";
/*
 * The app frame (docs/ui/UPDATES-01.md, UPDATES-02.md): the header, the menu, and one screen
 * at a time, all on "/" (no route per screen):
 *
 *   Scan (shutter) --\
 *                     >-- Grading (at least 2 s, until the answer) --> Grades -- "Scan another" --> Scan
 *   List (search) ---/
 *
 * Founder 2026-12-02 (UPDATES-02 §7): Back on Grades or Grading does what "Scan another
 * supplement" does (one history entry is pushed when grading starts, so Back never leaves
 * the app); a refresh starts again on Scan (the answer and the photo live only in memory);
 * there is no link to a Grades screen. A scan that cannot be graded returns to the screen
 * it started from with a message in its hint pill, a stop-gap until the error screens of
 * checkpoint 3.
 *
 * The theme is light by default and the menu switch holds for this visit only (founder
 * 2026-12-01).
 */
import { useCallback, useEffect, useRef, useState } from "react";

import styles from "./AppShell.module.css";
import { GradesScreen } from "./GradesScreen";
import { GradingScreen } from "./GradingScreen";
import { Header, type Screen } from "./Header";
import { ListScreen } from "./ListScreen";
import { MenuDrawer, type Theme } from "./MenuDrawer";
import { ScanScreen } from "./ScanScreen";
import type { ManualScanRequest, ScanResponse } from "@/lib/api/contract";
import { readScanAnswer, type ScanOutcome } from "@/lib/ui/grades";
import { strings } from "@/lib/ui/strings";

type View = Screen | "grading" | "grades";

/** The Grading screen stays at least this long, even when the answer is faster (UPDATES-02 §2). */
const MIN_GRADING_MS = 2000;
/** Longer than the route's own 60 s limit: past this the request is treated as failed. */
const REQUEST_TIMEOUT_MS = 75_000;
const HISTORY_MARK = "bsproof-grades";

interface Leave {
  screen: Screen;
  notice: string | null;
  /** "Scan another supplement" and Back clear the List's choices; an error keeps them. */
  clear: boolean;
}

export function AppShell() {
  const [view, setView] = useState<View>("scan");
  const [theme, setTheme] = useState<Theme>("light");
  const [menuOpen, setMenuOpen] = useState(false);
  // The List stays mounted once opened, so its choices survive a trip to Scan (as in the design).
  const [listOpened, setListOpened] = useState(false);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ screen: Screen; text: string } | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  const inFlow = useRef(false);
  const request = useRef<AbortController | null>(null);
  const pendingLeave = useRef<Leave | null>(null);
  const photoRef = useRef<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Back to the menu button once the menu is gone and the page is no longer inert.
  const menuWasOpen = useRef(false);
  useEffect(() => {
    if (menuWasOpen.current && !menuOpen) menuButton.current?.focus();
    menuWasOpen.current = menuOpen;
  }, [menuOpen]);

  const setPhoto = useCallback((url: string | null) => {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    photoRef.current = url;
    setPhotoUrl(url);
  }, []);

  /** Leave Grading or Grades for Scan or List. */
  const applyLeave = useCallback(
    ({ screen, notice: text, clear }: Leave) => {
      inFlow.current = false;
      request.current?.abort();
      request.current = null;
      setResult(null);
      setPhoto(null);
      if (clear) setListOpened(false);
      if (screen === "list") setListOpened(true);
      setNotice(text ? { screen, text } : null);
      setView(screen);
    },
    [setPhoto],
  );

  /** Pop the history entry grading pushed (popstate then applies `leave`), or apply it now. */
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
      const next = pendingLeave.current ?? { screen: "scan" as const, notice: null, clear: true };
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

  async function grade(origin: Screen, init: RequestInit, photo: Blob | null) {
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    inFlow.current = true;
    setNotice(null);
    setPhoto(photo ? URL.createObjectURL(photo) : null);
    setView("grading");
    window.history.pushState({ mark: HISTORY_MARK }, "");

    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    const minimum = new Promise((done) => window.setTimeout(done, MIN_GRADING_MS));

    let outcome: ScanOutcome;
    try {
      const res = await fetch("/api/scan/", { ...init, method: "POST", cache: "no-store", signal: controller.signal });
      const body: unknown = await res.json().catch(() => null);
      outcome = readScanAnswer(res.status, body);
    } catch {
      outcome = { ok: false, notice: strings.errors.failed };
    } finally {
      window.clearTimeout(timeout);
    }
    await minimum;
    // Left already (Back), or a newer scan replaced this one.
    if (request.current !== controller || (controller.signal.aborted && !timedOut)) return;
    request.current = null;

    if (outcome.ok) {
      setResult(outcome.result);
      setView("grades");
    } else {
      leave({ screen: origin, notice: outcome.notice, clear: false });
    }
  }

  function gradePhoto(photo: Blob) {
    const body = new FormData();
    body.append("image", photo, "label.jpg");
    void grade("scan", { body }, photo);
  }

  function gradeChoice(choice: { ingredient: string; form: string }) {
    const body: ManualScanRequest = { source: "manual", ingredient: choice.ingredient, form: choice.form };
    void grade("list", { body: JSON.stringify(body), headers: { "content-type": "application/json" } }, null);
  }

  function showScreen(next: Screen) {
    if (next === "list") setListOpened(true);
    setNotice(null);
    setView(next);
  }

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const clearNotice = useCallback(() => setNotice(null), []);
  const noticeFor = (screen: Screen) => (notice?.screen === screen ? notice.text : null);

  return (
    <div className={styles.app}>
      <h1 className="sr-only">{strings.appName}</h1>
      {/* While the menu is open the page behind it is inert: no focus, no taps. */}
      <div className={styles.page} inert={menuOpen}>
        {/* The camera runs only while Scan is mounted. */}
        {view === "scan" && <ScanScreen onPhoto={gradePhoto} notice={noticeFor("scan")} />}
        {(listOpened || view === "list") && (
          <ListScreen hidden={view !== "list"} onSearch={gradeChoice} notice={noticeFor("list")} onClearNotice={clearNotice} />
        )}
        {view === "grading" && <GradingScreen />}
        {view === "grades" && result && (
          <GradesScreen result={result} photoUrl={photoUrl} onAgain={() => leave({ screen: "scan", notice: null, clear: true })} />
        )}
        {view !== "grading" && (
          <Header
            screen={view === "list" ? "list" : "scan"}
            showSwitch={view === "scan" || view === "list"}
            onScreen={showScreen}
            onOpenMenu={() => setMenuOpen(true)}
            menuButtonRef={menuButton}
          />
        )}
      </div>
      {menuOpen && <MenuDrawer theme={theme} onTheme={setTheme} onClose={closeMenu} />}
    </div>
  );
}
