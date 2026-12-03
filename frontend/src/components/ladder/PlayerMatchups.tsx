"use client";

import { type ReactNode, useState } from "react";
import type { Matchups } from "../../interfaces/PlayerMatchups";
import { getMessages } from "../../lib/i18n";
import type { Language } from "../../lib/site-preferences";
import styles from "./player.module.css";
import { WinRateList } from "./WinRateList";

export function LadderPlayerMatchups({
  language,
  data,
  loading,
  duration,
  customWeeks,
  onDurationChange,
  onCustomDuration,
  durationDialog,
  table,
  tierList,
}: {
  language: Language;
  data: Matchups | null;
  loading: boolean;
  duration: string;
  customWeeks: string;
  onDurationChange: (duration: string) => void;
  onCustomDuration: () => void;
  durationDialog: ReactNode;
  table: ReactNode;
  tierList: ReactNode;
}) {
  const messages = getMessages(language).player;
  const [view, setView] = useState<"bars" | "table" | "tierlist">("bars");
  const rows = data?.matchups.filter((row) => row.total_games > 0) ?? [];
  return (
    <>
      <div className={styles.winRateHeading}>
        <h2 id="player-matchups-title">{messages.matchups}</h2>
        <fieldset className={styles.matchupViews} aria-label={messages.view}>
          {(
            [
              ["bars", messages.overview, "M3 5h18M3 12h12M3 19h7"],
              ["table", messages.table, "M3 4h18v16H3zM3 9h18M3 14h18M9 9v11"],
              [
                "tierlist",
                messages.tierList,
                "M3 3h18v4H3zM3 10h14v4H3zM3 17h9v4H3z",
              ],
            ] as const
          ).map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              data-matchup-view-control={value}
              aria-label={label}
              title={label}
              onClick={() => setView(value)}
            >
              <svg
                className={styles.matchupViewIcon}
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d={icon} />
              </svg>
              <span className={styles.matchupViewLabel}>{label}</span>
            </button>
          ))}
        </fieldset>
      </div>
      <div className={styles.matchupToolbar}>
        {!loading && data && data.total_games > 0 && (
          <p className={styles.matchupSummary}>
            <span>
              {messages.winRate}{" "}
              <b>{((data.total_wins / data.total_games) * 100).toFixed(1)}%</b>
            </span>
            <span>
              {data.total_wins}–{data.total_games - data.total_wins} ·{" "}
              {data.total_games} {messages.games}
            </span>
          </p>
        )}
        <select
          className={styles.matchupPeriod}
          aria-label={messages.duration}
          value={duration}
          onChange={(event) => {
            if (event.target.value === "custom") onCustomDuration();
            else onDurationChange(event.target.value);
          }}
        >
          <option value="4">{messages.month}</option>
          <option value="12">{messages.threeMonths}</option>
          <option value="24">{messages.sixMonths}</option>
          <option value="520">{messages.allTime}</option>
          {customWeeks && !["4", "12", "24", "520"].includes(customWeeks) && (
            <option value={customWeeks}>
              {customWeeks} {messages.weeks}
            </option>
          )}
          <option value="custom">{messages.custom}</option>
        </select>
      </div>
      <div className={styles.matchupBody} aria-busy={loading}>
        {loading ? (
          <p role="status">{messages.loadingMatchups}</p>
        ) : !data ? (
          <p role="alert">{messages.noData}</p>
        ) : !rows.length ? (
          <p>{messages.noGames}</p>
        ) : null}
        <div
          className={styles.matchupView}
          data-matchup-view="bars"
          hidden={loading || !rows.length || view !== "bars"}
        >
          <WinRateList entries={rows} language={language} />
        </div>
        <div
          className={styles.matchupView}
          data-matchup-view="table"
          hidden={loading || !rows.length || view !== "table"}
        >
          {table}
        </div>
        <div
          className={`${styles.matchupView} ${styles.matchupTierList}`}
          data-matchup-view="tierlist"
          hidden={loading || !rows.length || view !== "tierlist"}
        >
          {tierList}
        </div>
      </div>
      {durationDialog}
    </>
  );
}
