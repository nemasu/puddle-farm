"use client";

import type { Matchup } from "../../interfaces/PlayerMatchups";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { Language } from "../../lib/site-preferences";
import { AppLink as Link } from "../AppLink";
import { MatchupSortButton, type SortDirection } from "./MatchupSortButton";
import styles from "./matchup-table.module.css";
import filterStyles from "./win-rate-filters.module.css";

export type GlobalWinRates = ReadonlyMap<
  string,
  Pick<Matchup, "wins" | "total_games">
>;

type SortColumn = "character" | "winrate" | "wins" | "losses" | "total";

function formatRate(rate: number | null) {
  return rate === null ? "—" : `${rate.toFixed(2)}%`;
}

export function LadderMatchupTable({
  entries,
  globalWinRates,
  language,
  sortColumn,
  sortDirection,
  onSort,
}: {
  entries: Matchup[];
  globalWinRates: GlobalWinRates;
  language: Language;
  sortColumn: string | null;
  sortDirection?: "asc" | "desc";
  onSort: (column: SortColumn, direction: SortDirection) => void;
}) {
  const messages = getMessages(language).player;
  const columns = [
    ["character", messages.character],
    ["winrate", messages.shortWR],
    ["wins", messages.wins],
    ["losses", messages.losses],
    ["total", messages.total],
  ] as const;
  const rows = entries
    .filter((entry) => entry.total_games > 0)
    .map((entry) => {
      const global = globalWinRates.get(entry.char_short);
      return {
        ...entry,
        name: characterLabel(entry.char_short, entry.char_name, language),
        rate: (entry.wins / entry.total_games) * 100,
        losses: entry.total_games - entry.wins,
        globalRate:
          global && global.total_games > 0
            ? (global.wins / global.total_games) * 100
            : null,
      };
    });

  function sortButton(column: SortColumn, label: string) {
    const active = sortColumn === column;
    return (
      <MatchupSortButton
        key={column}
        column={column}
        label={label}
        active={active}
        direction={active ? sortDirection : undefined}
        onSort={(direction) => onSort(column, direction)}
        title={column === "winrate" ? messages.winRate : label}
      />
    );
  }

  return (
    <div className={styles.root}>
      <fieldset
        className={`${filterStyles.sort} ${styles.mobileSort}`}
        aria-label={messages.sortBy}
      >
        {columns.map(([column, label]) => sortButton(column, label))}
      </fieldset>
      <div className={styles.scroll}>
        <table
          className={styles.table}
          aria-label={`${messages.matchups} · ${messages.table}`}
        >
          <colgroup>
            <col className={styles.characterColumn} />
            <col className={styles.rateColumn} />
            <col className={styles.countColumn} />
            <col className={styles.countColumn} />
            <col className={styles.totalColumn} />
            <col className={styles.globalColumn} />
          </colgroup>
          <thead>
            <tr>
              {columns.map(([column, label]) => (
                <th
                  key={column}
                  scope="col"
                  aria-sort={
                    sortColumn === column
                      ? sortDirection === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  {sortButton(column, label)}
                </th>
              ))}
              <th scope="col">{messages.globalWR}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.char_short} data-character={row.char_short}>
                <th scope="row">
                  <Link
                    className={styles.character}
                    href={`/top/${encodeURIComponent(row.char_short)}`}
                  >
                    <span>{row.name}</span> <small>({row.char_short})</small>
                  </Link>
                </th>
                <td className={styles.rate} data-positive={row.rate >= 50}>
                  {formatRate(row.rate)}
                </td>
                <td>{row.wins.toLocaleString(language)}</td>
                <td>{row.losses.toLocaleString(language)}</td>
                <td>{row.total_games.toLocaleString(language)}</td>
                <td className={styles.globalRate}>
                  {formatRate(row.globalRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul
          className={styles.mobileList}
          aria-label={`${messages.matchups} · ${messages.table}`}
        >
          {rows.map((row) => (
            <li
              className={styles.mobileRow}
              key={row.char_short}
              data-character={row.char_short}
            >
              <Link
                className={styles.character}
                href={`/top/${encodeURIComponent(row.char_short)}`}
              >
                <span>{row.name}</span> <small>({row.char_short})</small>
              </Link>
              <div className={styles.personalRate}>
                <span>{messages.shortWR}</span>
                <b className={styles.rate} data-positive={row.rate >= 50}>
                  {formatRate(row.rate)}
                </b>
              </div>
              <dl className={styles.stats}>
                <div>
                  <dt>{messages.wins}</dt>
                  <dd>{row.wins.toLocaleString(language)}</dd>
                </div>
                <div>
                  <dt>{messages.losses}</dt>
                  <dd>{row.losses.toLocaleString(language)}</dd>
                </div>
                <div>
                  <dt>{messages.games}</dt>
                  <dd>{row.total_games.toLocaleString(language)}</dd>
                </div>
                <div>
                  <dt>{messages.globalWR}</dt>
                  <dd className={styles.globalRate}>
                    {formatRate(row.globalRate)}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
