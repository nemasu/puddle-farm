import { getMessages } from "../../lib/i18n";
import { STATISTICS_PAGES } from "../../lib/navigation";
import type { Language } from "../../lib/site-preferences";
import { AppLink as Link } from "../AppLink";
import styles from "./ladder.module.css";

export function StatisticsNavigation({
  language,
  current,
}: {
  language: Language;
  current: (typeof STATISTICS_PAGES)[number];
}) {
  const messages = getMessages(language).stats;
  return (
    <nav className={styles.routeTabs} aria-label={messages.title}>
      {STATISTICS_PAGES.map((path) => (
        <Link
          key={path}
          href={`/${path}`}
          aria-current={current === path ? "page" : undefined}
        >
          {messages[path]}
        </Link>
      ))}
    </nav>
  );
}
