import type { Messages } from "./i18n/en";

export const STATISTICS_PAGES = [
  "popularity",
  "matchup",
  "distribution",
  "controls",
] as const satisfies readonly (keyof Messages["stats"])[];

export const CLASSIC_NAVIGATION: {
  key: keyof Messages["navigation"] | "activity";
  link: string;
}[] = [
  { key: "legend", link: "/" },
  { key: "top", link: "/top_global" },
  { key: "characters", link: "" },
  { key: "stats", link: "" },
  { key: "activity", link: "/stats" },
  { key: "about", link: "/about" },
  { key: "settings", link: "/settings" },
];

export function classicNavigationLabel(
  messages: Messages,
  key: (typeof CLASSIC_NAVIGATION)[number]["key"],
) {
  if (key === "activity") return messages.ladder.activity;
  return messages.navigation[key];
}
