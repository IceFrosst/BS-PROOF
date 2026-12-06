"use client";
/*
 * Pick a graded supplement and its form (docs/ui/UPDATES-01.md §5). The options come
 * from GET /api/graded/ (only what has draft grades); no grades are shown here. Search
 * starts the Grading flow with the choice (docs/ui/UPDATES-02.md §2, §6). While the list
 * loads: two pulsing skeletons; if it fails or is empty: a message with one button
 * (docs/ui/UPDATES-03.md §5).
 */
import { useCallback, useEffect, useState } from "react";

import controls from "./controls.module.css";
import { Dropdown } from "./Dropdown";
import { ListOutlineIcon, SearchIcon, TriangleAlertIcon } from "./icons";
import styles from "./ListScreen.module.css";
import { buttonStyles, StateMessage } from "./StateMessage";
import type { GradedCatalog } from "@/lib/api/contract";
import { useStrings } from "./useLang";

type Load = { state: "loading" } | { state: "failed" } | { state: "ready"; ingredients: GradedCatalog["ingredients"] };

/** GET /api/graded/ as a load state; never throws. */
async function loadGraded(signal?: AbortSignal): Promise<Load> {
  try {
    const res = await fetch("/api/graded/", { cache: "no-store", signal });
    if (!res.ok) return { state: "failed" };
    const body = (await res.json()) as GradedCatalog;
    return Array.isArray(body?.ingredients) ? { state: "ready", ingredients: body.ingredients } : { state: "failed" };
  } catch {
    return { state: "failed" };
  }
}

interface Props {
  hidden?: boolean;
  /** Search: grade this ingredient and form (a typed scan, no dose). */
  onSearch: (choice: { ingredient: string; form: string }) => void;
  /** "Scan a label" on the empty list. */
  onScan: () => void;
}

export function ListScreen({ hidden = false, onSearch, onScan }: Props) {
  const strings = useStrings();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [supplement, setSupplement] = useState<string | null>(null);
  const [form, setForm] = useState<string | null>(null);
  const [open, setOpen] = useState<"supplement" | "form" | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    void loadGraded(ctrl.signal).then((next) => {
      if (!ctrl.signal.aborted) setLoad(next);
    });
    return () => ctrl.abort();
  }, [attempt]);

  const reload = useCallback(() => {
    setLoad({ state: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  const ingredients = load.state === "ready" ? load.ingredients : [];
  const chosen = ingredients.find((i) => i.id === supplement);
  const ready = !!chosen && !!form;
  const state = load.state === "ready" && !ingredients.length ? "empty" : load.state;

  let hint: string | null = null;
  if (state === "loading") hint = strings.list.loading;
  else if (state === "ready") hint = !chosen ? strings.list.chooseSupplement : !form ? strings.list.chooseForm : strings.list.ready;

  return (
    <main className={styles.screen} hidden={hidden}>
      {state === "loading" && (
        <div className={styles.fields} aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className={styles.skeleton} aria-hidden="true">
              <span />
              <span />
            </div>
          ))}
        </div>
      )}
      {state === "failed" && (
        <div className={styles.message}>
          <StateMessage icon={<TriangleAlertIcon size={38} />} title={strings.list.failedTitle} body={strings.list.failedBody} size="small">
            <button type="button" className={`${buttonStyles.primary} ${styles.action}`} onClick={reload}>
              {strings.list.failedAction}
            </button>
          </StateMessage>
        </div>
      )}
      {state === "empty" && (
        <div className={styles.message}>
          <StateMessage icon={<ListOutlineIcon />} title={strings.list.emptyTitle} body={strings.list.emptyBody} size="small">
            <button type="button" className={`${buttonStyles.primary} ${styles.action}`} onClick={onScan}>
              {strings.list.emptyAction}
            </button>
          </StateMessage>
        </div>
      )}
      {state === "ready" && (
        <div className={styles.fields}>
          <Dropdown
            label={strings.list.supplement}
            placeholder={strings.list.supplementPlaceholder}
            optionsLabel={strings.list.supplementOptions}
            options={ingredients}
            value={supplement}
            open={open === "supplement"}
            disabled={!ingredients.length}
            onToggle={() => setOpen(open === "supplement" ? null : "supplement")}
            onPick={(id) => {
              // A new supplement clears the form; a form is never preselected (UPDATES-01 §5).
              if (id !== supplement) setForm(null);
              setSupplement(id);
              setOpen(null);
            }}
          />
          <Dropdown
            label={strings.list.form}
            placeholder={strings.list.formPlaceholder}
            optionsLabel={strings.list.formOptions}
            options={chosen?.forms ?? []}
            value={form}
            open={open === "form"}
            disabled={!chosen}
            onToggle={() => setOpen(open === "form" ? null : "form")}
            onPick={(id) => {
              setForm(id);
              setOpen(null);
            }}
          />
        </div>
      )}
      <div className={controls.band}>
        {hint && (
          <p className={`${controls.hint} ${controls.hintOnPage}`} aria-live="polite">
            {hint}
          </p>
        )}
        <button
          type="button"
          className={`${controls.round} ${controls.roundOnPage}`}
          aria-label={strings.list.search}
          disabled={!ready}
          onClick={() => {
            if (!chosen || !form) return;
            setOpen(null);
            onSearch({ ingredient: chosen.id, form });
          }}
        >
          <span className={controls.roundFill}>
            <SearchIcon />
          </span>
        </button>
      </div>
    </main>
  );
}
