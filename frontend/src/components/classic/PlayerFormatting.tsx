"use client";

import { Typography } from "@mui/material";
import { formatDisplayTime, utcDate } from "../../lib/display-preferences";
import { Utils } from "../../utils/Utils";
import { useDisplayPreferences } from "../DisplayPreferences";

export function PlayerDateTime({
  value,
  dateOnly = false,
}: {
  value: string;
  dateOnly?: boolean;
}) {
  const preferences = useDisplayPreferences();
  const text = formatDisplayTime(value, preferences);
  return (
    <time
      dateTime={utcDate(value)?.toISOString()}
      title={dateOnly ? text : undefined}
    >
      {dateOnly ? text.slice(0, 10) : text}
    </time>
  );
}

export function PlayerRatingChange({
  change,
  ladder = false,
}: {
  change: number;
  ladder?: boolean;
}) {
  const plain = useDisplayPreferences().disableRatingColors;
  return plain ? (
    change
  ) : (
    <Typography
      component="span"
      variant="inherit"
      sx={{
        pr: "3px",
        display: "inline",
        fontSize: "0.875rem",
        color: Utils.getRatingChangeColor(change, ladder),
      }}
    >
      {change >= 0 ? "+" : ""}
      {change}
    </Typography>
  );
}
