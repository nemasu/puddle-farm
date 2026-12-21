"use client";

import MenuIcon from "@mui/icons-material/Menu";
import {
  Alert,
  AlertTitle,
  AppBar,
  Box,
  Button,
  Container,
  IconButton,
  Menu,
  MenuItem,
  type SxProps,
  type Theme,
  Toolbar,
} from "@mui/material";
import { useRouter, useSearchParams } from "next/navigation";
import { type MouseEvent, useState } from "react";
import { useIngestionHealth } from "../../hooks/useIngestionHealth";
import { getMessages } from "../../lib/i18n";
import {
  CLASSIC_NAVIGATION,
  classicNavigationLabel,
  STATISTICS_PAGES,
} from "../../lib/navigation";
import { buildSearchPath } from "../../lib/search";
import type { Language } from "../../lib/site-preferences";
import { AppLink as Link } from "../AppLink";
import { useDisplayPreferences } from "../DisplayPreferences";
import { SearchBox } from "../SearchBox";

function CharacterMenuItems({
  characters,
  onItemClick,
  itemSx,
  boxSx,
}: {
  characters: { key: string; name: string; link: string }[];
  onItemClick: () => void;
  itemSx?: SxProps<Theme>;
  boxSx?: SxProps<Theme>;
}) {
  return (
    <>
      {characters.map((char) => (
        <MenuItem
          component={Link}
          href={char.link}
          prefetch={false}
          key={char.key}
          sx={itemSx}
          onClick={onItemClick}
        >
          <Box sx={boxSx}>{char.name}</Box>
        </MenuItem>
      ))}
    </>
  );
}

function NavigationControls({
  characterNames,
  initialIngestionMessage,
  language,
}: {
  language: Language;
  characterNames: Record<string, string>;
  initialIngestionMessage: string | null;
}) {
  const messages = getMessages(language);
  const searchParams = useSearchParams();
  const router = useRouter();

  const [anchorElNav, setAnchorElNav] = useState<HTMLElement | null>(null);

  const [characterElNav, setCharacterElNav] = useState<HTMLElement | null>(
    null,
  );

  const [statsElNav, setStatsElNav] = useState<HTMLElement | null>(null);
  const characterList = Object.entries(characterNames).map(([short, name]) => ({
    key: short,
    name,
    link: `/top/${short}`,
  }));
  const navPages = CLASSIC_NAVIGATION.map((page) => ({
    ...page,
    name: classicNavigationLabel(messages, page.key),
  }));

  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");

  const preferences = useDisplayPreferences();
  const ingestionMessage = useIngestionHealth(
    initialIngestionMessage,
    preferences.autoUpdate,
  );

  const onSearch = (q: string) => {
    const currentExact = searchParams.get("exact") === "true";
    router.push(buildSearchPath(q, currentExact));
  };

  const handleOpenNavMenu = (event: MouseEvent<HTMLElement>) => {
    setAnchorElNav(event.currentTarget);
  };
  const handleCloseNavMenu = () => {
    setAnchorElNav(null);
  };

  const handleOpenCharNavMenu = (event: MouseEvent<HTMLElement>) => {
    setCharacterElNav(event.currentTarget);
  };
  const handleCloseCharNavMenu = () => {
    setCharacterElNav(null);
  };

  const handleOpenStatsMenu = (event: MouseEvent<HTMLElement>) => {
    setStatsElNav(event.currentTarget);
  };

  return (
    <>
      {ingestionMessage && (
        <Alert severity="warning" sx={{ borderRadius: 0 }}>
          <AlertTitle>{messages.common.warning}</AlertTitle>
          {ingestionMessage}
        </Alert>
      )}
      <AppBar position="static" style={{ backgroundImage: "none" }}>
        <Container>
          <Toolbar variant="dense" disableGutters sx={{ flexWrap: "wrap" }}>
            <Box
              sx={{
                flexGrow: 1,
                display: { xs: "flex", md: "none" },
                alignItems: "center",
              }}
            >
              <IconButton
                size="large"
                aria-label={messages.common.menu}
                aria-controls="menu-appbar"
                aria-haspopup="true"
                onClick={handleOpenNavMenu}
                color="inherit"
              >
                <MenuIcon /> {/* Mobile view - menu icon */}
              </IconButton>
              <Menu
                id="menu-appbar"
                anchorEl={anchorElNav}
                anchorOrigin={{
                  vertical: "bottom",
                  horizontal: "left",
                }}
                keepMounted
                transformOrigin={{
                  vertical: "top",
                  horizontal: "left",
                }}
                open={Boolean(anchorElNav)}
                onClose={handleCloseNavMenu}
                sx={{ display: { xs: "block", md: "none" } }}
              >
                {navPages.map((page) =>
                  page.key === "characters" ? (
                    <Box
                      key={page.key}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        maxWidth: "450px",
                        borderBottom: "1px solid",
                        borderTop: "1px solid",
                      }}
                    >
                      <CharacterMenuItems
                        characters={characterList}
                        onItemClick={handleCloseNavMenu}
                        itemSx={{ color: "white" }}
                        boxSx={{ width: 80 }}
                      />
                    </Box>
                  ) : page.key === "stats" ? (
                    <MenuItem
                      key={page.key}
                      aria-haspopup="menu"
                      aria-controls={statsElNav ? "menu-stats" : undefined}
                      aria-expanded={Boolean(statsElNav)}
                      onClick={handleOpenStatsMenu}
                    >
                      {page.name}
                    </MenuItem>
                  ) : (
                    <MenuItem
                      key={page.key}
                      component={Link}
                      href={page.link}
                      sx={{ color: "white" }}
                      onClick={handleCloseNavMenu}
                    >
                      {page.name}
                    </MenuItem>
                  ),
                )}
              </Menu>
              <Box sx={{ padding: 1 }}>
                <SearchBox
                  language={language}
                  action="/search"
                  exact={searchParams.get("exact") === "true"}
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  onSearch={onSearch}
                />
              </Box>
            </Box>
            <Box
              sx={{
                flexGrow: 1,
                flexWrap: "wrap",
                display: { xs: "none", md: "flex" },
              }}
            >
              {navPages.map((page) =>
                page.key === "characters" ? (
                  <Box key={page.key}>
                    <Button
                      key={page.key}
                      onClick={handleOpenCharNavMenu}
                      sx={{
                        margin: 0,
                        my: 1,
                        color: "white",
                        display: "block",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                        textTransform: "none",
                        fontSize: "1rem",
                        fontWeight: 400,
                        px: 2,
                      }}
                    >
                      {page.name}
                    </Button>{" "}
                    <Menu
                      id="menu-charbar"
                      anchorEl={characterElNav}
                      anchorOrigin={{
                        vertical: "bottom",
                        horizontal: "left",
                      }}
                      keepMounted
                      transformOrigin={{
                        vertical: "top",
                        horizontal: "left",
                      }}
                      open={Boolean(characterElNav)}
                      onClose={handleCloseCharNavMenu}
                      sx={{ display: { xs: "none", md: "flex" } }}
                    >
                      <Box
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          maxWidth: "450px",
                        }}
                      >
                        <CharacterMenuItems
                          characters={characterList}
                          onItemClick={handleCloseCharNavMenu}
                          boxSx={{ display: { width: 80 } }}
                        />
                      </Box>
                    </Menu>
                  </Box>
                ) : (
                  <Button
                    key={page.key}
                    {...(page.key === "stats"
                      ? {
                          onClick: handleOpenStatsMenu,
                          "aria-haspopup": "menu" as const,
                          "aria-controls": statsElNav
                            ? "menu-stats"
                            : undefined,
                          "aria-expanded": Boolean(statsElNav),
                        }
                      : { component: Link, href: page.link })}
                    sx={{
                      my: 1,
                      color: "white",
                      display: "block",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      textTransform: "none",
                      fontSize: "1rem",
                      fontWeight: 400,
                      px: 2,
                    }}
                  >
                    {page.name}
                  </Button>
                ),
              )}
            </Box>
            <Menu
              id="menu-stats"
              anchorEl={statsElNav}
              open={Boolean(statsElNav)}
              onClose={() => setStatsElNav(null)}
              slotProps={{ list: { "aria-label": messages.navigation.stats } }}
            >
              {STATISTICS_PAGES.map((page) => (
                <MenuItem
                  key={page}
                  component={Link}
                  href={`/${page}`}
                  prefetch={false}
                  onClick={() => {
                    setStatsElNav(null);
                    handleCloseNavMenu();
                  }}
                >
                  {messages.stats[page]}
                </MenuItem>
              ))}
            </Menu>
            <Box sx={{ display: { xs: "none", md: "flex" }, padding: 1 }}>
              <SearchBox
                language={language}
                action="/search"
                exact={searchParams.get("exact") === "true"}
                query={searchQuery}
                onQueryChange={setSearchQuery}
                onSearch={onSearch}
              />
            </Box>
          </Toolbar>
        </Container>
      </AppBar>
    </>
  );
}
export default NavigationControls;
