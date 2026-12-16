import type { ReactNode } from "react";
import classicIcon from "../../../public/controls/classic.png";
import nexusIcon from "../../../public/controls/nexus.png";
import { getMessages } from "../../lib/i18n";
import type { Language } from "../../lib/site-preferences";
import styles from "./control-badge.module.css";

/**
 * Wraps a rank icon with a control-type badge (small by default, large for ranking tables).
 * Unknown or missing control types render the rank icon alone.
 */
export function RankWithControl({
  control,
  language,
  size,
  children,
}: {
  control?: string;
  language: Language;
  size?: "large";
  children: ReactNode;
}) {
  const messages = getMessages(language).player;
  const badge =
    control === "Nexus"
      ? { icon: nexusIcon, label: messages.nexusControls }
      : control === "Classic"
        ? { icon: classicIcon, label: messages.classicControls }
        : null;

  return (
    <span
      className={
        size === "large" ? `${styles.wrapper} ${styles.large}` : styles.wrapper
      }
    >
      {children}
      {badge && (
        <span
          className={styles.badge}
          title={badge.label}
          role="img"
          aria-label={badge.label}
        >
          {/* biome-ignore lint/performance/noImgElement: tiny static badge, no optimizer request needed. */}
          <img src={badge.icon.src} alt="" width={256} height={256} />
        </span>
      )}
    </span>
  );
}
