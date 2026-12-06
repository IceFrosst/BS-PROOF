/*
 * The partner logo (UPDATES-04 §2): one file and its alt text (strings.partner), so partners
 * swap it by replacing the file. Only the width is fixed (110 px, CSS); the height follows the
 * image, on a light patch in dark mode.
 */
import styles from "./PartnerLogo.module.css";
import { useStrings } from "./useLang";
import { brand } from "@/lib/ui/brand";

/** `row`: "Powered by" beside the logo (the PC waiting list page footer, UPDATES-05 §5). */
export function PartnerLogo({ row = false }: { row?: boolean }) {
  const strings = useStrings();
  return (
    <div className={styles.partner} data-row={row || undefined}>
      <span>{strings.menu.poweredBy}</span>
      <div className={styles.patch}>
        {/* eslint-disable-next-line @next/next/no-img-element -- its size must come from the file, not from code */}
        <img src={brand.partner.src} alt={brand.partner.alt} className={styles.logo} />
      </div>
    </div>
  );
}
