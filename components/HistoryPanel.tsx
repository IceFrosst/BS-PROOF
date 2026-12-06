"use client";
/*
 * History (docs/ui/UPDATES-06.md §4; founder 2026-12-06), a panel of the account drawer: the
 * signed-in person's own scans, newest first (GET /api/history, 20 a page). States: loading,
 * empty, failed, session ended (with Google's button), the list. More entries load by
 * themselves when the end of the list scrolls into view (one placeholder; a small "Try again" if
 * that page fails). Opening an entry fetches the saved scan first: 401 -> session ended, 404 ->
 * the entry leaves the list, anything else -> the failed state (founder-approved).
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import { BackIcon, ChevronRightIcon, InfoIcon, ListSearchIcon, PhotoScanIcon } from "./icons";
import styles from "./AccountDrawer.module.css";
import { SignInBlock } from "./SignIn";
import buttons from "./StateMessage.module.css";
import type { HistoryDetail, HistoryItem, HistoryList } from "@/lib/api/contract";
import { authHeader, sessionEnded } from "@/lib/auth/browser";
import { dateAndTime, entryLine, historyFailure } from "@/lib/ui/history";
import { useLang, useStrings } from "./useLang";

const TIMEOUT_MS = 20_000;
const TOAST_MS = 3000;

/** The list as last seen: shown at once when coming back from a past scan or a delete. */
export interface HistoryCache {
  items: HistoryItem[];
  next: string | null;
}

type View =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "ended" }
  | { kind: "list"; items: HistoryItem[]; next: string | null; more: "idle" | "loading" | "failed" };

/** GET with the session's token and a time limit; null when nothing came back. */
async function getJson<T>(url: string): Promise<{ http: number; body: T | null } | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { headers: await authHeader(), cache: "no-store", signal: controller.signal });
    return { http: res.status, body: (await res.json().catch(() => null)) as T | null };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

interface Props {
  theme: "light" | "dark";
  cache: HistoryCache | null;
  onCache: (cache: HistoryCache | null) => void;
  /** Show "Scan deleted." when the panel appears. */
  toast: boolean;
  onToastDone: () => void;
  onOpen: (item: HistoryItem, detail: HistoryDetail) => void;
  onScan: () => void;
  backRef: RefObject<HTMLButtonElement | null>;
  onBack: () => void;
}

export function HistoryPanel({ theme, cache, onCache, toast, onToastDone, onOpen, onScan, backRef, onBack }: Props) {
  const strings = useStrings();
  const lang = useLang();
  const h = strings.history;
  const [view, setView] = useState<View>(cache ? { kind: "list", ...cache, more: "idle" } : { kind: "loading" });
  const [opening, setOpening] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const live = useRef(true);
  useEffect(() => () => void (live.current = false), []);

  const showList = useCallback(
    (items: HistoryItem[], next: string | null) => {
      setView({ kind: "list", items, next, more: "idle" });
      onCache({ items, next });
    },
    [onCache],
  );

  const ended = useCallback(() => {
    setView({ kind: "ended" });
    onCache(null);
    void sessionEnded();
  }, [onCache]);

  /** What the first page's answer means. */
  const firstPage = useCallback(
    (answer: Awaited<ReturnType<typeof getJson<HistoryList>>>) => {
      if (!live.current) return;
      if (answer?.http === 200 && answer.body && Array.isArray(answer.body.scans)) showList(answer.body.scans, answer.body.next ?? null);
      else if (answer?.http === 401) ended();
      else setView({ kind: "failed" });
    },
    [showList, ended],
  );

  const load = useCallback(() => {
    setView({ kind: "loading" });
    void getJson<HistoryList>("/api/history/").then(firstPage);
  }, [firstPage]);

  // A fresh list when opened from the drawer (no cache): it starts in the loading state.
  useEffect(() => {
    if (!cache) void getJson<HistoryList>("/api/history/").then(firstPage);
    // Once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMore = useCallback(async () => {
    if (view.kind !== "list" || !view.next || view.more === "loading") return;
    const { items, next } = view;
    setView({ ...view, more: "loading" });
    const answer = await getJson<HistoryList>(`/api/history/?before=${encodeURIComponent(next)}`);
    if (!live.current) return;
    if (answer?.http === 200 && answer.body && Array.isArray(answer.body.scans)) {
      const seen = new Set(items.map((i) => i.id));
      showList([...items, ...answer.body.scans.filter((i) => !seen.has(i.id))], answer.body.next ?? null);
    } else if (answer?.http === 401) {
      ended();
    } else {
      setView({ kind: "list", items, next, more: "failed" });
    }
  }, [view, showList, ended]);

  // The end of the list in view: the next page.
  useEffect(() => {
    if (view.kind !== "list" || !view.next || view.more !== "idle" || !end.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadMore();
    }, { root: list.current });
    io.observe(end.current);
    return () => io.disconnect();
  }, [view, loadMore]);

  // "Scan deleted." for 3 s.
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onToastDone, TOAST_MS);
    return () => window.clearTimeout(t);
  }, [toast, onToastDone]);

  async function open(item: HistoryItem) {
    if (opening) return;
    setOpening(item.id);
    const answer = await getJson<HistoryDetail>(`/api/history/${encodeURIComponent(item.id)}/`);
    if (!live.current) return;
    setOpening(null);
    if (answer?.http === 200 && answer.body?.status === "ok" && answer.body.scan) {
      onOpen(item, answer.body);
      return;
    }
    const failure = answer ? historyFailure(answer.http) : "failed";
    if (failure === "session_ended") ended();
    else if (failure === "not_found" && view.kind === "list") showList(view.items.filter((i) => i.id !== item.id), view.next);
    else setView({ kind: "failed" });
  }

  return (
    <div role="region" aria-label={h.title} className={styles.panel}>
      <div className={styles.panelTop}>
        <button ref={backRef} type="button" className={styles.back} aria-label={strings.account.back} onClick={onBack}>
          <BackIcon />
        </button>
        <h2 className={styles.panelTitle}>{h.title}</h2>
      </div>

      {view.kind === "loading" && (
        <div className={styles.placeholders} aria-busy="true" aria-label={h.loading}>
          <div className={styles.placeholder} />
          <div className={styles.placeholder} />
          <div className={styles.placeholder} />
        </div>
      )}

      {view.kind === "list" && view.items.length === 0 && !view.next && (
        <div className={styles.state}>
          <div className={styles.stateIcon} aria-hidden="true">
            <ListSearchIcon />
          </div>
          <h3 className={styles.stateTitle}>{h.emptyTitle}</h3>
          <p className={styles.stateBody}>{h.emptyBody}</p>
          <button type="button" className={buttons.primary} onClick={onScan}>
            {h.emptyAction}
          </button>
        </div>
      )}

      {view.kind === "list" && (view.items.length > 0 || view.next) && (
        <div ref={list} className={styles.entries} aria-busy={opening ? true : undefined}>
          {view.items.map((item) => (
            <button key={item.id} type="button" className={styles.entry} onClick={() => void open(item)} disabled={opening !== null && opening !== item.id}>
              <span className={styles.entryIcon} aria-hidden="true">
                {item.source === "photo" ? <PhotoScanIcon /> : <ListSearchIcon />}
              </span>
              <span className={styles.entryText}>
                <span className={styles.entryWhen}>{dateAndTime(item.created_at, lang)}</span>
                <span className={styles.entryLine}>{entryLine(item, strings)}</span>
              </span>
              <ChevronRightIcon />
            </button>
          ))}
          {view.next && view.more !== "failed" && <div ref={end} className={styles.placeholder} aria-hidden="true" />}
          {view.more === "failed" && (
            <button type="button" className={buttons.secondary} onClick={() => setView({ ...view, more: "idle" })}>
              {h.retry}
            </button>
          )}
        </div>
      )}

      {view.kind === "failed" && (
        <div className={styles.state}>
          <div className={styles.stateIcon} aria-hidden="true">
            <InfoIcon />
          </div>
          <h3 className={styles.stateTitle}>{h.failedTitle}</h3>
          <p className={styles.stateBody}>{h.failedBody}</p>
          <button type="button" className={buttons.primary} onClick={load}>
            {h.retry}
          </button>
        </div>
      )}

      {view.kind === "ended" && (
        <div className={styles.signedOut}>
          <h3 className={styles.stateTitle}>{h.signedOutTitle}</h3>
          <SignInBlock theme={theme} ended onSignedIn={load} />
        </div>
      )}

      {toast && (
        <div role="status" className={styles.toast}>
          {h.deleted}
        </div>
      )}
    </div>
  );
}

