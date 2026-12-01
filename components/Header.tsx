"use client";
import type { Ref } from "react";

import styles from "./Header.module.css";
import { CameraIcon, ListIcon, MenuIcon, ProfileIcon } from "./icons";
import { strings } from "@/lib/ui/strings";

export type Screen = "scan" | "list";

interface Props {
  screen: Screen;
  /** The Scan/List switch; hidden on the Grades screen (UPDATES-02 §2). */
  showSwitch?: boolean;
  onScreen: (screen: Screen) => void;
  onOpenMenu: () => void;
  menuButtonRef: Ref<HTMLButtonElement>;
}

/** Menu (left), the Scan/List switch with its sliding thumb (center), profile (right). */
export function Header({ screen, showSwitch = true, onScreen, onOpenMenu, menuButtonRef }: Props) {
  const list = screen === "list";
  return (
    <header className={styles.header}>
      <button ref={menuButtonRef} type="button" className={styles.square} aria-label={strings.header.openMenu} onClick={onOpenMenu}>
        <MenuIcon />
      </button>
      {showSwitch && (
        <div role="group" aria-label={strings.header.screenGroup} className={styles.switch}>
          <span className={styles.thumb} data-list={list} aria-hidden="true" />
          <button type="button" className={styles.option} aria-label={strings.header.scan} aria-pressed={!list} onClick={() => onScreen("scan")}>
            <CameraIcon />
          </button>
          <button type="button" className={styles.option} aria-label={strings.header.list} aria-pressed={list} onClick={() => onScreen("list")}>
            <ListIcon />
          </button>
        </div>
      )}
      {/* A placeholder: profile comes in a later checkpoint (UPDATES-01 §3, §7). */}
      <button type="button" className={styles.square} aria-label={strings.header.profile} aria-disabled="true">
        <ProfileIcon />
      </button>
    </header>
  );
}
