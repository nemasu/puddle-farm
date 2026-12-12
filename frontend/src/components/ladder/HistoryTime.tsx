"use client";

import { Tooltip } from "@mui/material";
import {
  formatDisplayTime,
  utcDate,
  validTimeZone,
} from "../../lib/display-preferences";
import { formatRelativeTime } from "../../lib/relative-time";
import type { Language } from "../../lib/site-preferences";
import { useDisplayPreferences } from "../DisplayPreferences";
import styles from "./history-time.module.css";

export function HistoryTime({
  value,
  language,
  now,
  ellipsis = false,
}: {
  value: string;
  language: Language;
  now: number;
  ellipsis?: boolean;
}) {
  const preferences = useDisplayPreferences();
  const date = utcDate(value);
  const timeZone = preferences.useLocalTime
    ? (validTimeZone(preferences.timeZone) ?? "UTC")
    : "UTC";
  const exact = date
    ? `${formatDisplayTime(value, { ...preferences, useLocalTime: true, timeZone })} ${timeZone}`
    : value;

  return (
    <Tooltip
      title={exact}
      enterTouchDelay={0}
      leaveTouchDelay={3000}
      describeChild
      disableInteractive
    >
      <button
        className={`${styles.time}${ellipsis ? ` ${styles.ellipsis}` : ""}`}
        type="button"
      >
        <time dateTime={date?.toISOString()}>
          {formatRelativeTime(value, language, now)}
        </time>
      </button>
    </Tooltip>
  );
}
