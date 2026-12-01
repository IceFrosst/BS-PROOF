"use client";
/*
 * Pick a graded supplement and its form (docs/ui/UPDATES-01.md §5). The options come
 * from GET /api/graded/ (only what has draft grades); no grades are shown here. Search
 * starts the Grading flow with the choice (docs/ui/UPDATES-02.md §2, §6).
 */
import { useEffect, useState } from "react";

import controls from "./controls.module.css";
import { Dropdown } from "./Dropdown";
import { SearchIcon } from "./icons";
import styles from "./ListScreen.module.css";
import type { GradedCatalog } from "@/lib/api/contract";
import { strings } from "@/lib/ui/strings";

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
  /** Why the last search could not be graded, shown in the hint pill until the next choice. */
  notice: string | null;
  onClearNotice: () => void;
}

export function ListScreen({ hidden = false, onSearch, notice, onClearNotice }: Props) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [supplement, setSupplement] = useState<string | null>(null);
  const [form, setForm] = useState<string | null>(null);
  const [open, setOpen] = useState<"supplement" | "form" | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    void loadGraded(ctrl.signal).then((next) => {
      if (!ctrl.signal.aborted) setLoad(next);
    });
    return () => ctrl.abort();
  }, []);

  const ingredients = load.state === "ready" ? load.ingredients : [];
  const chosen = ingredients.find((i) => i.id === supplement);
  const ready = !!chosen && !!form;

  let hint: string;
  if (load.state === "loading") hint = strings.list.loading;
  else if (load.state === "failed") hint = strings.list.failed;
  else if (!ingredients.length) hint = strings.list.empty;
  else if (notice) hint = notice;
  else if (!chosen) hint = strings.list.chooseSupplement;
  else if (!form) hint = strings.list.chooseForm;
  else hint = strings.list.ready;

  return (
    <main className={styles.screen} hidden={hidden}>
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
            onClearNotice();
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
            onClearNotice();
          }}
        />
      </div>
      <div className={controls.band}>
        {load.state === "failed" ? (
          <button
            type="button"
            className={`${controls.hint} ${controls.hintOnPage}`}
            aria-live="polite"
            onClick={() => {
              setLoad({ state: "loading" });
              void loadGraded().then(setLoad);
            }}
          >
            {hint}
          </button>
        ) : (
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
