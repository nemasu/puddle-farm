"use client";

import RefreshIcon from "@mui/icons-material/Refresh";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Snackbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { useAutoUpdate } from "../../hooks/useAutoUpdate";
import { useRatingSync } from "../../hooks/useRatingSync";
import { API_ENDPOINT } from "../../lib/api-endpoint";
import { getMessages } from "../../lib/i18n";
import type { Language } from "../../lib/site-preferences";
import { usePreferencesContext } from "../DisplayPreferences";

export function PlayerSync({
  playerId,
  language = "en",
}: {
  playerId: bigint;
  language?: Language;
}) {
  const messages = getMessages(language).player;
  const router = useRouter();
  const [pending, transition] = useTransition();
  const refresh = useCallback(async () => {
    transition(() => router.refresh());
  }, [router]);
  const { handleRatingSync, syncLoading, syncError, clearSyncError } =
    useRatingSync(playerId, refresh);
  return (
    <>
      <Tooltip title={messages.sync}>
        <IconButton
          aria-label={messages.sync}
          onClick={handleRatingSync}
          disabled={pending || syncLoading}
          size="small"
          sx={{ ml: 1, color: "primary.main" }}
        >
          <RefreshIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Dialog
        open={syncError !== null}
        onClose={clearSyncError}
        aria-labelledby="sync-error-title"
      >
        <DialogTitle id="sync-error-title">{messages.syncError}</DialogTitle>
        <DialogContent>
          <DialogContentText>{syncError}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={clearSyncError} autoFocus>
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export function PlayerAutoRefresh({
  language = "en",
  compact = false,
}: {
  language?: Language;
  compact?: boolean;
} = {}) {
  const messages = getMessages(language).player;
  const router = useRouter();
  const [, transition] = useTransition();
  const refresh = useCallback(async () => {
    transition(() => router.refresh());
  }, [router]);
  const preferences = usePreferencesContext();
  const countdown = useAutoUpdate(refresh, preferences?.preferences.autoUpdate);
  if (countdown === null) return null;
  const label = `${messages.autoUpdate} ${countdown} ${messages.seconds}`;
  return compact ? (
    <span role="timer" title={label} aria-label={label}>
      <span data-auto-update-label>{messages.autoUpdate} </span>
      {Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, "0")}
    </span>
  ) : (
    <Typography variant="h6" gutterBottom>
      {label}
    </Typography>
  );
}

export function PlayerProfileRefresh({
  playerId,
  language = "en",
  compact = false,
}: {
  playerId: bigint;
  language?: Language;
  compact?: boolean;
}) {
  const messages = getMessages(language).player;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch(
        `${API_ENDPOINT}/profile_refresh/${playerId}`,
        {
          method: "POST",
        },
      );
      if (response.status === 429) {
        setError(messages.refreshProfileLimit);
        return;
      }
      if (!response.ok) {
        setError(messages.refreshProfileError);
        if (response.status === 503) startTransition(() => router.refresh());
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError(messages.refreshProfileError);
    } finally {
      setRefreshing(false);
    }
  }

  if (compact) {
    const dismiss = () => setError(null);
    return (
      <>
        <Tooltip title={messages.refreshProfile}>
          <span>
            <IconButton
              size="small"
              aria-label={messages.refreshProfile}
              onClick={refresh}
              disabled={refreshing || pending}
              sx={{
                color: "inherit",
                opacity: 0.55,
                "&:hover": { opacity: 1 },
              }}
            >
              <RefreshIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </span>
        </Tooltip>
        {error && (
          <Snackbar open autoHideDuration={6000} onClose={dismiss}>
            <Alert severity="error" onClose={dismiss}>
              {error}
            </Alert>
          </Snackbar>
        )}
      </>
    );
  }

  return (
    <>
      <Button
        size="small"
        startIcon={<RefreshIcon />}
        onClick={refresh}
        disabled={refreshing || pending}
      >
        {messages.refreshProfile}
      </Button>
      {error && (
        <Typography role="alert" color="error" variant="body2">
          {error}
        </Typography>
      )}
    </>
  );
}
