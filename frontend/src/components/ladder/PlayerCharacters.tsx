"use client";

import { useState } from "react";
import type { PlayerResponsePlayer } from "../../interfaces/API";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { PlayerView } from "../../lib/player";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { CharacterPortrait } from "./CharacterPortrait";
import { RankWithControl } from "./ControlBadge";
import playerStyles from "./player.module.css";
import styles from "./player-characters.module.css";

const previewSize = 4;

export function PlayerCharacters({
  id,
  ratings,
  character,
  language,
  view,
}: {
  id: bigint;
  ratings: PlayerResponsePlayer[];
  character?: string;
  language: Language;
  view: PlayerView;
}) {
  const messages = getMessages(language).player;
  const [expanded, setExpanded] = useState(false);
  if (!ratings.length) return null;

  const query = view === "overview" ? "" : `?view=${view}`;
  const label = (row: PlayerResponsePlayer) =>
    language === "en"
      ? row.character
      : characterLabel(row.char_short, row.character, language);
  const sorted = [...ratings].sort(
    (a, b) =>
      b.rating - a.rating ||
      b.match_count - a.match_count ||
      label(a).localeCompare(label(b), language),
  );
  const preview = sorted.slice(0, previewSize);
  const selectedIndex = sorted.findIndex((row) => row.char_short === character);
  if (selectedIndex >= previewSize) {
    preview[previewSize - 1] = sorted[selectedIndex];
  }

  function card(row: PlayerResponsePlayer) {
    return (
      <Link
        key={row.char_short}
        className={styles.card}
        href={`/player/${id}/${encodeURIComponent(row.char_short)}${query}`}
        aria-current={row.char_short === character ? "page" : undefined}
        title={characterLabel(row.char_short, row.character, language)}
        onClick={() => setExpanded(false)}
      >
        <CharacterPortrait short={row.char_short} className={styles.portrait} />
        <strong className={styles.name}>{label(row)}</strong>
        <small className={styles.games}>
          {row.match_count.toLocaleString(language)} {messages.games}
        </small>
        <div className={styles.rating}>
          <RankWithControl control={row.control} language={language}>
            {Utils.displayRankIcon(row.rating, "24px", row.is_legend)}
          </RankWithControl>
          {Utils.displayRating(row.rating)}
        </div>
      </Link>
    );
  }

  return (
    <section
      className={`${playerStyles.panel} ${styles.roster}`}
      aria-labelledby="player-characters-title"
    >
      <div className={styles.heading}>
        <h2 id="player-characters-title">{messages.characters}</h2>
        {ratings.length > previewSize && (
          <button
            className={styles.all}
            type="button"
            aria-expanded={expanded}
            aria-controls="player-character-cards"
            onClick={() => setExpanded(!expanded)}
          >
            {messages.allCharacters} {ratings.length}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        )}
      </div>
      <nav
        id="player-character-cards"
        className={styles.cards}
        aria-label={messages.characters}
      >
        {(expanded ? sorted : preview).map(card)}
      </nav>
      {ratings.length > previewSize && (
        <noscript>
          <details>
            <summary>
              {messages.allCharacters} {ratings.length}
            </summary>
            <nav className={styles.cards} aria-label={messages.characters}>
              {sorted.filter((row) => !preview.includes(row)).map(card)}
            </nav>
          </details>
        </noscript>
      )}
    </section>
  );
}
