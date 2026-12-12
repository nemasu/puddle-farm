import { render, within } from "@testing-library/react";
import { LadderPlayerHistory } from "../../../../src/components/ladder/PlayerHistory";
import type { PlayerResponse, PlayerSet } from "../../../../src/interfaces/API";
import { buildPlayerHistory } from "../../../../src/lib/player";

jest.mock("../../../../src/lib/server/player", () => ({}));

beforeEach(() => {
  jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 5));
});

const player = {
  id: 1n,
  ratings: [{ char_short: "SO", rating: 130 }],
} as PlayerResponse;
const pagination = { count: 4, offset: 0 };
function match(index: number, opponent = 2n): PlayerSet {
  return {
    timestamp: `2026-11-13 00:00:0${index}`,
    own_rating_value: 80 + index * 10,
    own_rating_deviation: 0,
    floor: "0",
    opponent_name: `Opponent ${opponent}`,
    opponent_platform: "PC",
    opponent_id: opponent,
    opponent_character: "Ky",
    opponent_character_short: "KY",
    opponent_rating_value: 100 + index,
    opponent_rating_deviation: 0,
    result_win: index % 2 === 0,
    odds: 0.5,
    opponent_is_legend: false,
  };
}

function history(games: PlayerSet[], currentPlayer = player) {
  return render(
    <LadderPlayerHistory
      player={currentPlayer}
      character="SO"
      pagination={pagination}
      data={buildPlayerHistory(
        { history: games, tags: {} },
        currentPlayer,
        "SO",
        pagination,
      )}
      language="en"
    />,
  );
}

test("summarizes consecutive opponents and keeps each match's ratings and result in the details", () => {
  const { container } = history([match(4), match(3), match(2, 3n), match(1)]);
  const groups = container.querySelectorAll("details");
  expect(groups).toHaveLength(3);
  expect(groups[0].open).toBe(false);
  expect(container.textContent).toContain("1–4");
  const summary = groups[0].querySelector("summary");
  if (!summary) throw new Error("Missing series summary");
  expect(
    within(summary).getByRole("img", { name: "Win: 1, Loss: 1" }),
  ).toBeDefined();
  expect(within(summary).getByRole("link", { name: "Ky" })).toBeDefined();
  expect(within(summary).getByText("103 RP")).toBeDefined();
  expect(summary.textContent).toContain("•");
  expect(summary.querySelector("[data-rating-change]")?.textContent).toBe(
    "+20",
  );
  groups[0].open = true;
  const games = groups[0].querySelectorAll<HTMLLIElement>(
    "[data-history-matches] > li",
  );
  expect(games).toHaveLength(2);
  expect(games[0].querySelector("time")?.dateTime).toBe(
    "2026-11-13T00:00:04.000Z",
  );
  expect(within(games[0]).getByRole("button").textContent).toContain("ago");
  expect(games[0].textContent).toContain("Win");
  expect(games[1].textContent).toContain("Loss");
  expect(within(games[0]).getByText("120 RP")).toBeDefined();
  expect(within(games[0]).getByText("104 RP")).toBeDefined();
  expect(within(games[1]).getByText("110 RP")).toBeDefined();
  expect(within(games[1]).getByText("103 RP")).toBeDefined();
  expect(groups[0].querySelector("details")).toBeNull();
  expect(
    Array.from(
      games,
      (game) => game.querySelector("[data-rating-change]")?.textContent,
    ),
  ).toEqual(["+10", "+10"]);
});

test("shows unavailable rating changes as a dash for the series and the match", () => {
  const { container } = history([{ ...match(1), own_rating_value: 0 }]);
  expect(
    Array.from(
      container.querySelectorAll(
        "summary [data-rating-change], [data-history-matches] [data-rating-change]",
      ),
      (node) => node.textContent,
    ),
  ).toEqual(["—", "—"]);
});

test("preserves seven-digit rating changes", () => {
  const { container } = history([{ ...match(4), own_rating_value: 45000 }], {
    ...player,
    ratings: [{ ...player.ratings[0], rating: 10000005 }],
  });
  const matches = container.querySelector("[data-history-matches]");
  expect(matches?.querySelector("[data-rating-change]")?.textContent).toBe(
    "+9955005",
  );
});

test("50 encounters across different days retain their individual dates in the common list", () => {
  const games = Array.from({ length: 50 }, (_, index) => ({
    ...match(1),
    timestamp: new Date(Date.UTC(2026, 10, 13 - index, 10)).toISOString(),
    own_rating_value: 130 - index,
    result_win: index % 2 === 0,
  }));
  const page = { count: 50, offset: 0 };
  const data = buildPlayerHistory(
    { history: games, tags: {} },
    player,
    "SO",
    page,
  );
  expect(data.groups).toHaveLength(1);
  const { container } = render(
    <LadderPlayerHistory
      player={player}
      character="SO"
      pagination={page}
      data={data}
      language="en"
    />,
  );
  const matches = container.querySelector("[data-history-matches]");
  expect(matches?.querySelectorAll("li")).toHaveLength(50);
  expect(
    Array.from(
      container.querySelectorAll<HTMLTimeElement>(
        "[data-history-matches] time",
      ),
      (time) => time.dateTime,
    ),
  ).toEqual(games.map((game) => game.timestamp));
});
