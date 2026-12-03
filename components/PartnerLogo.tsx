/*
 * The partner logo (UPDATES-04 §2): one file and its alt text (strings.partner), so partners
 * swap it by replacing the file. Only the width is fixed (110 px, CSS); the height follows the
 * image, on a light patch in dark mode.
 */
import styles from "./PartnerLogo.module.css";
import { strings } from "@/lib/ui/strings";

export function PartnerLogo() {
  return (
    <div className={styles.partner}>
      <span>{strings.menu.poweredBy}</span>
      <div className={styles.patch}>
        {/* eslint-disable-next-line @next/next/no-img-element -- its size must come from the file, not from code */}
        <img src={strings.partner.src} alt={strings.partner.alt} className={styles.logo} />
      </div>
    </div>
  );
}
