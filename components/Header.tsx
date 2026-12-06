"use client";
import type { Ref } from "react";

import styles from "./Header.module.css";
import { CameraIcon, ListIcon, MenuIcon, ProfileIcon } from "./icons";
import { useStrings } from "./useLang";

export type Screen = "scan" | "list";

interface Props {
  screen: Screen;
  /** The Scan/List switch; hidden on the Grades screen (UPDATES-02 §2). */
  showSwitch?: boolean;
  onScreen: (screen: Screen) => void;
  onOpenMenu: () => void;
  menuButtonRef: Ref<HTMLButtonElement>;
  /** The account's initial when signed in (lib/ui/account.ts), else null: the person icon. */
  signedIn: boolean;
  initial: string | null;
  onOpenAccount: () => void;
  profileButtonRef: Ref<HTMLButtonElement>;
}

/** Menu (left), the Scan/List switch with its sliding thumb (center), profile (right). */
export function Header({ screen, showSwitch = true, onScreen, onOpenMenu, menuButtonRef, signedIn, initial, onOpenAccount, profileButtonRef }: Props) {
  const strings = useStrings();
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
      {/* The account menu (UPDATES-06 §3): signed in, a lime tile with the email's initial. */}
      <button
        ref={profileButtonRef}
        type="button"
        className={styles.square}
        data-signed-in={signedIn || undefined}
        aria-label={signedIn ? strings.header.profileIn : strings.header.profileOut}
        onClick={onOpenAccount}
      >
        {signedIn && initial ? <span className={styles.initial}>{initial}</span> : <ProfileIcon />}
      </button>
    </header>
  );
}
