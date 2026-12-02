/* An icon circle, a title, an explanation and optional tips (docs/ui/UPDATES-03.md §3-5). */
import type { ReactNode } from "react";

import styles from "./StateMessage.module.css";

interface Props {
  icon: ReactNode;
  title: string;
  body: string;
  tips?: readonly string[];
  /** 104 px circle and 26 px title on the error screens; 88 px on the List states. */
  size?: "small" | "medium" | "large";
  /** The title's element id, so the screen can be labelled by it. */
  titleId?: string;
  children?: ReactNode;
}

export function StateMessage({ icon, title, body, tips, size = "medium", titleId, children }: Props) {
  return (
    <div className={styles.message}>
      <div className={styles.circle} data-size={size} aria-hidden="true">
        {icon}
      </div>
      <h2 className={styles.title} data-size={size} id={titleId}>
        {title}
      </h2>
      <p className={styles.body}>{body}</p>
      {tips && tips.length > 0 && (
        <ul className={styles.tips}>
          {tips.map((t) => (
            <li key={t}>
              <span className={styles.dot} aria-hidden="true" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}

export const buttonStyles = { primary: styles.primary, secondary: styles.secondary };
