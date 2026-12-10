"use client";

import { SvgLineChart } from "@puddle-farm/svg-chart";
import type { ReactNode } from "react";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import { type PlayerActivity, summarizeMatches } from "../../lib/player";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { CharacterPortrait } from "./CharacterPortrait";
import { LadderPlayerHistory } from "./PlayerHistory";
import playerStyles from "./player.module.css";
import styles from "./player-activity.module.css";

// Keep the bottom of a tall sidebar reachable while scrolling the history.
function pinSummary(summary: HTMLElement | null) {
  if (!summary) return;
  const header = document.querySelector('[data-site-design="ladder"] > header');
  const observer = new ResizeObserver(() => {
    const headerHeight = header?.getBoundingClientRect().height ?? 0;
    summary.style.top = `min(${headerHeight + 16}px, calc(100dvh - ${summary.offsetHeight + 16}px))`;
  });
  observer.observe(summary);
  if (header) observer.observe(header);
  return () => observer.disconnect();
}

export function PlayerActivityContent({
  id,
  character,
  pagination,
  initialData: data,
  language,
  characters,
  characterSummary,
}: {
  id: bigint;
  character: string;
  pagination: Pagination;
  initialData: PlayerActivity | null;
  language: Language;
  characters: ReactNode;
  characterSummary: ReactNode;
}) {
  const messages = getMessages(language).player;
  const matches = data?.matches ?? [];
  const wins = matches.filter((match) => match.result_win).length;
  const matchups = summarizeMatches(matches).slice(0, 5);
  const ratings = matches.map((match) => match.own_rating_value).reverse();
  const newest = matches[0];
  if (newest && newest.ratingChange !== null)
    ratings.push(newest.own_rating_value + newest.ratingChange);
  const points = ratings.flatMap((rating, index) =>
    rating ? [{ x: index + 1, y: Utils.convertRating(rating) }] : [],
  );
  const base = `/player/${id}/${encodeURIComponent(character)}`;
  const number = (value: number) =>
    value.toLocaleString(language, { maximumFractionDigits: 1 });

  return (
    <div className={playerStyles.workspace}>
      <aside ref={pinSummary} className={styles.summary}>
        {characters}
        <section
          className={`${playerStyles.panel} ${styles.summaryPanel}`}
          aria-labelledby="recent-matchups-title"
        >
          <h2 id="recent-matchups-title">{messages.matchups}</h2>
          {matches.length > 0 && (
            <div className={styles.record}>
              <b>
                {number((wins / matches.length) * 100)}
                <small>%</small>
              </b>
              <span>
                {messages.winRate}
                <br />
                {wins} {messages.win} · {matches.length - wins} {messages.loss}
              </span>
            </div>
          )}
          <ul className={styles.matchups}>
            {matchups.map((row) => {
              const name = characterLabel(row.short, row.character, language);
              const winRate = (row.wins / row.games) * 100;
              return (
                <li key={row.short}>
                  <CharacterPortrait
                    short={row.short}
                    className={styles.portrait}
                  />
                  <Link
                    className={styles.characterName}
                    href={`/top/${encodeURIComponent(row.short)}`}
                  >
                    {name}
                  </Link>
                  <span className={styles.matchupScore}>
                    <b>{number(winRate)}%</b>
                    <small>
                      {row.wins} / {row.games}
                    </small>
                  </span>
                  <meter
                    style={{
                      color:
                        winRate < 50
                          ? "var(--ladder-rating-loss)"
                          : "var(--ladder-rating-gain)",
                    }}
                    min={0}
                    max={row.games}
                    value={row.wins}
                    aria-label={`${name}: ${row.wins}/${row.games}`}
                  />
                </li>
              );
            })}
          </ul>
          <Link
            className={styles.expand}
            href={`${base}?view=matchups`}
            scroll={false}
          >
            {messages.fullMatchups}
            <span aria-hidden="true">↗</span>
          </Link>
        </section>
        <section
          className={`${playerStyles.panel} ${styles.summaryPanel}`}
          aria-labelledby="recent-chart-title"
        >
          <h2 id="recent-chart-title">{messages.chart}</h2>
          {points.length ? (
            <SvgLineChart
              className={styles.chart}
              points={points}
              label={messages.chart}
              padding={{ left: 50, right: 1, bottom: 8 }}
              formatY={number}
              tooltip={({ x, y }) =>
                `${number(y)} ${ratings[x - 1] > 10000000 ? "DR" : "RP"}`
              }
            />
          ) : (
            <p>{messages.noChart}</p>
          )}
          <Link
            className={styles.expand}
            href={`${base}?view=rating`}
            scroll={false}
          >
            {messages.fullChart}
            <span aria-hidden="true">↗</span>
          </Link>
        </section>
      </aside>
      <div className={playerStyles.characterColumn}>
        {characterSummary}
        <LadderPlayerHistory
          id={id}
          character={character}
          pagination={pagination}
          data={data}
          language={language}
        />
      </div>
    </div>
  );
}
