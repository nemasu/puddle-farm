export type SortDirection = "asc" | "desc";

export function MatchupSortButton({
  label,
  title = label,
  active,
  direction = "asc",
  onSort,
  column,
}: {
  label: string;
  title?: string;
  active: boolean;
  direction?: SortDirection;
  onSort: (direction: SortDirection) => void;
  column: string;
}) {
  return (
    <button
      type="button"
      data-matchup-sort={column}
      aria-pressed={active}
      title={title}
      onClick={() => onSort(active && direction === "asc" ? "desc" : "asc")}
    >
      {label}{" "}
      {active && (
        <span aria-hidden="true">{direction === "asc" ? "↑" : "↓"}</span>
      )}
    </button>
  );
}
