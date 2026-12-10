"use client";

import { SvgLineChart } from "@puddle-farm/svg-chart";
import { type ReactNode, useState } from "react";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import {
  activityRatings,
  type PlayerActivity,
  summarizeMatches,
} from "../../lib/player";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { CharacterPortrait } from "./CharacterPortrait";
import { LinkArrow } from "./LinkArrow";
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
  const [showPreVanq, setShowPreVanq] = useState(false);
  const { preVanq, vanq } = activityRatings(matches);
  const canSwitch = preVanq.length > 0 && vanq.length > 0;
  const isVanq = canSwitch ? !showPreVanq : vanq.length > 0;
  const points = (isVanq ? vanq : preVanq).map((rating, index) => ({
    x: index + 1,
    y: Utils.convertRating(rating),
  }));
  const base = `/player/${id}/${encodeURIComponent(character)}`;
  const number = (value: number) =>
    value.toLocaleString(language, { maximumFractionDigits: 1 });

  function titleLink(view: "matchups" | "rating", label: string) {
    return (
      <Link
        className={styles.titleLink}
        href={`${base}?view=${view}`}
        scroll={false}
      >
        {label}
        <LinkArrow />
      </Link>
    );
  }

  return (
    <div className={playerStyles.workspace}>
      <aside ref={pinSummary} className={styles.summary}>
        {characters}
        <section
          className={playerStyles.panel}
          aria-labelledby="recent-matchups-title"
        >
          <h2 id="recent-matchups-title">
            {titleLink("matchups", messages.matchups)}
          </h2>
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
        </section>
        <section
          className={playerStyles.panel}
          aria-labelledby="recent-chart-title"
        >
          <h2 id="recent-chart-title">{titleLink("rating", messages.chart)}</h2>
          {points.length ? (
            <SvgLineChart
              className={styles.chart}
              points={points}
              label={isVanq ? messages.chart : messages.preHistory}
              padding={{ left: 50, right: 1, bottom: 8 }}
              formatY={number}
              tooltip={({ y }) => `${number(y)} ${isVanq ? "DR" : "RP"}`}
            />
          ) : (
            <p>{messages.noChart}</p>
          )}
          {canSwitch && (
            <button
              type="button"
              className={styles.switchRating}
              onClick={() => setShowPreVanq(!showPreVanq)}
            >
              {showPreVanq ? "Show Vanq" : "Show Pre-Vanq"}
            </button>
          )}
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
