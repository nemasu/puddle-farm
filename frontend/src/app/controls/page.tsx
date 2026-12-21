import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { Metadata } from "next";
import { PlayerDateTime } from "../../components/classic/PlayerFormatting";
import ladderStyles from "../../components/ladder/ladder.module.css";
import { StatisticsNavigation } from "../../components/ladder/StatisticsNavigation";
import statsStyles from "../../components/ladder/stats.module.css";
import type { ControlRecord, ControlsResponse } from "../../interfaces/API";
import { characterLabel } from "../../lib/ladder-characters";
import { readJson } from "../../lib/server/api";
import { getRequestPresentation } from "../../lib/server/site-preferences";
import { localizedMetadata } from "../../lib/server-metadata";

function ControlsTable({
  ladder,
  headingId,
  columns,
  rows,
}: {
  ladder: boolean;
  headingId: string;
  columns?: string[];
  rows: { key: string; label: string; values: string[] }[];
}) {
  const Root = ladder ? "table" : Table;
  const Head = ladder ? "thead" : TableHead;
  const Body = ladder ? "tbody" : TableBody;
  const Row = ladder ? "tr" : TableRow;
  const DataCell = ladder ? "td" : TableCell;

  const table = (
    <Root aria-labelledby={headingId}>
      {columns && (
        <Head>
          <Row>
            {columns.map((label, index) =>
              ladder ? (
                <th key={label} scope="col">
                  {label}
                </th>
              ) : (
                <TableCell key={label} align={index === 0 ? "left" : "right"}>
                  {label}
                </TableCell>
              ),
            )}
          </Row>
        </Head>
      )}
      <Body>
        {rows.map(({ key, label, values }) => (
          <Row key={key}>
            {ladder ? (
              <th scope="row">{label}</th>
            ) : (
              <TableCell component="th" scope="row">
                {label}
              </TableCell>
            )}
            {values.map((value, index) => (
              <DataCell
                key={columns?.[index + 1] ?? label}
                align={ladder ? undefined : "right"}
              >
                {value}
              </DataCell>
            ))}
          </Row>
        ))}
      </Body>
    </Root>
  );

  return ladder ? (
    <div className={statsStyles.tableWrap}>{table}</div>
  ) : (
    <TableContainer component={Paper}>{table}</TableContainer>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestPresentation();
  return localizedMetadata({
    title: messages.controls.title,
    description: messages.controls.description,
  });
}

export default async function ControlsPage() {
  const [{ design, language, messages }, snapshot] = await Promise.all([
    getRequestPresentation(),
    readJson<ControlsResponse>("/controls").catch(() => null),
  ]);
  const ladder = design === "ladder";
  const copy = messages.controls;
  const data = snapshot?.data;
  const count = new Intl.NumberFormat(language);
  const percentage = new Intl.NumberFormat(language, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const formatRecord = ({ wins, games }: ControlRecord) =>
    games > 0
      ? `${percentage.format(wins / games)} (${count.format(wins)}/${count.format(games)})`
      : "—";
  const matchCounts = data
    ? ([
        ["Classic vs Classic", data.classic_vs_classic],
        ["Classic vs Nexus", data.classic_vs_nexus],
        ["Nexus vs Nexus", data.nexus_vs_nexus],
      ] as const)
    : [];
  const characterRows = Object.entries(data?.by_character ?? {})
    .map(([code, records]) => ({
      code,
      name: characterLabel(code, code, language),
      ...records,
    }))
    .filter(({ classic, nexus }) => classic.games > 0 || nexus.games > 0)
    .sort((a, b) => a.name.localeCompare(b.name, language));

  const content = !data ? (
    <p className={ladder ? ladderStyles.error : undefined} role="alert">
      {copy.error}
    </p>
  ) : (
    <>
      <section
        aria-labelledby="control-games-title"
        className={ladder ? statsStyles.panel : undefined}
      >
        <h2 id="control-games-title">{copy.games}</h2>
        {matchCounts.some(([, games]) => games > 0) ? (
          <ControlsTable
            ladder={ladder}
            headingId="control-games-title"
            rows={matchCounts.map(([label, games]) => ({
              key: label,
              label,
              values: [count.format(games)],
            }))}
          />
        ) : (
          <p>{copy.empty}</p>
        )}
      </section>
      <section
        aria-labelledby="control-win-rates-title"
        className={ladder ? statsStyles.panel : undefined}
      >
        <h2 id="control-win-rates-title">{copy.winRates}</h2>
        {data.overall.classic.games > 0 ? (
          <>
            <p>{copy.winRateNote}</p>
            <ControlsTable
              ladder={ladder}
              headingId="control-win-rates-title"
              columns={[copy.character, "Classic", "Nexus"]}
              rows={[
                {
                  key: "overall",
                  label: copy.overall,
                  values: [
                    formatRecord(data.overall.classic),
                    formatRecord(data.overall.nexus),
                  ],
                },
                ...characterRows.map(({ code, name, classic, nexus }) => ({
                  key: code,
                  label: name,
                  values: [formatRecord(classic), formatRecord(nexus)],
                })),
              ]}
            />
          </>
        ) : (
          <p>{copy.emptyWinRates}</p>
        )}
      </section>
      <p className={ladder ? ladderStyles.note : undefined}>
        {messages.popularity.checked}{" "}
        <PlayerDateTime value={snapshot.timestamp} />
      </p>
    </>
  );

  if (ladder) {
    return (
      <section
        className={ladderStyles.content}
        aria-labelledby="controls-title"
      >
        <StatisticsNavigation language={language} current="controls" />
        <div className={ladderStyles.sectionHeading}>
          <h1 id="controls-title">{copy.title}</h1>
        </div>
        {content}
      </section>
    );
  }

  return (
    <Box
      sx={{
        m: { xs: 1, sm: 5 },
        maxWidth: 760,
        "& section": { mb: 4 },
        "& h2": { typography: "h6" },
      }}
    >
      <Typography component="h1" variant="h4" gutterBottom>
        {copy.title}
      </Typography>
      {content}
    </Box>
  );
}
