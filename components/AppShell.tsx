"use client";
/*
 * The app frame of checkpoint 1 (docs/ui/UPDATES-01.md): the header, the menu, and the
 * Scan or List screen, both on "/" and switched in place (no route per screen; Scan
 * first). The theme is light by default and the menu switch holds for this visit only:
 * no saved preference until a profile and settings exist (founder 2026-12-01).
 */
import { useCallback, useEffect, useRef, useState } from "react";

import styles from "./AppShell.module.css";
import { Header, type Screen } from "./Header";
import { ListScreen } from "./ListScreen";
import { MenuDrawer, type Theme } from "./MenuDrawer";
import { ScanScreen } from "./ScanScreen";
import { strings } from "@/lib/ui/strings";

export function AppShell() {
  const [screen, setScreen] = useState<Screen>("scan");
  const [theme, setTheme] = useState<Theme>("light");
  const [menuOpen, setMenuOpen] = useState(false);
  // The List stays mounted once opened, so its choices survive a trip to Scan (as in the design).
  const [listOpened, setListOpened] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Back to the menu button once the menu is gone and the page is no longer inert.
  const menuWasOpen = useRef(false);
  useEffect(() => {
    if (menuWasOpen.current && !menuOpen) menuButton.current?.focus();
    menuWasOpen.current = menuOpen;
  }, [menuOpen]);

  function showScreen(next: Screen) {
    if (next === "list") setListOpened(true);
    setScreen(next);
  }

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <div className={styles.app}>
      <h1 className="sr-only">{strings.appName}</h1>
      {/* While the menu is open the page behind it is inert: no focus, no taps. */}
      <div className={styles.page} inert={menuOpen}>
        {/* The camera runs only while Scan is mounted. */}
        {screen === "scan" && <ScanScreen />}
        {(listOpened || screen === "list") && <ListScreen hidden={screen !== "list"} />}
        <Header screen={screen} onScreen={showScreen} onOpenMenu={() => setMenuOpen(true)} menuButtonRef={menuButton} />
      </div>
      {menuOpen && <MenuDrawer theme={theme} onTheme={setTheme} onClose={closeMenu} />}
    </div>
  );
}
