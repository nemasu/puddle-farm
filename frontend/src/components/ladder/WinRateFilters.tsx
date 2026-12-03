"use client";

import { getMessages } from "../../lib/i18n";
import type { Language } from "../../lib/site-preferences";
import { MatchupSortButton, type SortDirection } from "./MatchupSortButton";
import styles from "./win-rate-filters.module.css";

export type WinRateSort = {
  column: "total" | "winrate";
  direction: SortDirection;
};

export function WinRateFilters({
  language,
  sort,
  onSortChange,
}: {
  language: Language;
  sort: WinRateSort;
  onSortChange: (sort: WinRateSort) => void;
}) {
  const messages = getMessages(language).player;
  return (
    <div className={styles.filters}>
      <fieldset className={styles.sort} aria-label={messages.sortBy}>
        {(
          [
            ["total", messages.games],
            ["winrate", messages.winRate],
          ] as const
        ).map(([column, label]) => (
          <MatchupSortButton
            key={column}
            column={column}
            label={label}
            active={sort.column === column}
            direction={sort.column === column ? sort.direction : undefined}
            onSort={(direction) => onSortChange({ column, direction })}
          />
        ))}
      </fieldset>
    </div>
  );
}
