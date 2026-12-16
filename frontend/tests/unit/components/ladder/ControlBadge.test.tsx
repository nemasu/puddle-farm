import { render, screen } from "@testing-library/react";
import { RankWithControl } from "../../../../src/components/ladder/ControlBadge";
import styles from "../../../../src/components/ladder/control-badge.module.css";

describe("RankWithControl", () => {
  test.each([
    ["Classic", "Classic Controls"],
    ["Nexus", "Nexus Controls"],
  ])("shows the %s control badge", (control, label) => {
    render(
      <RankWithControl control={control} language="en">
        <span data-testid="rank-icon" />
      </RankWithControl>,
    );

    const badge = screen.getByRole("img", { name: label });
    expect(badge.getAttribute("title")).toBe(label);
    expect(screen.getByTestId("rank-icon")).toBeDefined();
  });

  test.each([undefined, "Unknown", "Future"] as const)(
    "renders only the rank icon for control type %s",
    (control) => {
      render(
        <RankWithControl control={control} language="en">
          <span data-testid="rank-icon" />
        </RankWithControl>,
      );

      expect(screen.getByTestId("rank-icon")).toBeDefined();
      expect(screen.queryByRole("img")).toBeNull();
    },
  );

  test("applies the large badge size for ranking tables", () => {
    const { container } = render(
      <RankWithControl control="Nexus" language="en" size="large">
        <span data-testid="rank-icon" />
      </RankWithControl>,
    );

    expect(container.firstElementChild?.classList.contains(styles.large)).toBe(
      true,
    );
    expect(screen.getByTestId("rank-icon")).toBeDefined();
    expect(screen.getByRole("img", { name: "Nexus Controls" })).toBeDefined();
  });
});
