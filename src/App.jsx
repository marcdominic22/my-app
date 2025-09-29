import React, { useEffect, useRef, useState } from "react";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Container,
  AppBar,
  Toolbar,
  Typography,
  Chip,
  Box,
  Grid,
  Card,
  CardHeader,
  CardContent,
  Button,
  TextField,
  Paper,
  Stack,
  Avatar
} from "@mui/material";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

// --- WebSocket endpoint (ensure it includes /ws) -------------------------
const WS_URL = window.location.hostname === "localhost"
  ? "ws://localhost:8080"
  : window.location.hostname.includes("railway")
    ? `wss://${window.location.hostname}/ws`
    : "wss://kcai-arch-code-ide.hf.space/proxy/8080/ws";

export default function App() {
  const [status, setStatus] = useState("Disconnected");
  const [content, setContent] = useState("");
  const [messages, setMessages] = useState([]);
  const [showLog, setShowLog] = useState(true);
  const wsRef = useRef(null);

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    const onOpen = () => setStatus("Connected");
    const onClose = () => setStatus("Disconnected");
    const onError = () => setStatus("Disconnected");
    const onMessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg?.type === "update") {
          setContent(msg.content ?? "");
        } else if (msg?.type === "log") {
          setMessages((prev) => [
            { text: msg.message, content: msg.content ?? msg.preview ?? null, ts: Date.now() },
            ...prev,
          ]);
        }
      } catch {
        setMessages((prev) => [
          { text: "Invalid JSON from server", ts: Date.now() },
          ...prev,
        ]);
      }
    };

    ws.addEventListener("open", onOpen);
    ws.addEventListener("close", onClose);
    ws.addEventListener("error", onError);
    ws.addEventListener("message", onMessage);

    return () => {
      ws.removeEventListener("open", onOpen);
      ws.removeEventListener("close", onClose);
      ws.removeEventListener("error", onError);
      ws.removeEventListener("message", onMessage);
      ws.close();
    };
  }, []);

  const onChange = (e) => {
    const next = e.target.value;
    setContent(next);
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "update", content: next }));
    }
  };

  const connected = status === "Connected";

  const theme = createTheme({
    palette: {
      mode: "light",
      primary: { main: "#4f46e5" },
      success: { main: "#10b981" },
      error: { main: "#ef4444" },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiCard: {
        styleOverrides: { root: { boxShadow: "0 8px 24px rgba(0,0,0,0.06)" } },
      },
    },
  });

  const handleClear = () => {
    // Clear log but leave a single entry that says it was cleared
    setMessages([{ text: "Activity log cleared", content: null, ts: Date.now() }]);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {/* Header */}
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        <Toolbar sx={{ gap: 2, justifyContent: "space-between", flexWrap: "wrap" }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{ width: 36, height: 36, bgcolor: "primary.main", borderRadius: 2 }}
            />
            <Typography variant="h5" fontWeight={700}>
              Collaborative Notes
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Button
              size="small"
              variant="text"
              onClick={() => setShowLog((v) => !v)}
              startIcon={showLog ? <VisibilityOffIcon /> : <VisibilityIcon />}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              {showLog ? "Hide Activity Log" : "Show Activity Log"}
            </Button>
            <Chip
              size="small"
              label={status}
              color={connected ? "success" : "error"}
              variant="outlined"
              sx={{ fontWeight: 600 }}
            />
          </Stack>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Grid container spacing={3} alignItems="stretch">
          {/* Notes */}
          <Grid item xs={12} md={showLog ? 6 : 12} display="flex">
            <Card sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <CardHeader
                title={<Typography variant="h6">Notes</Typography>}
                action={<Chip label={`${content.length} characters`} size="small" />}
              />
              <CardContent sx={{ pt: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <TextField
                  value={content}
                  onChange={onChange}
                  multiline
                  minRows={10}
                  placeholder="Start typing your notes here..."
                  fullWidth
                />
                <Typography variant="caption" color="text.secondary">
                  Tip: Open this page in multiple tabs to test real-time collaboration
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Activity Log (toggleable) */}
          {showLog && (
            <Grid item xs={12} md={6} display="flex">
              <Card sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <CardHeader
                  title={
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography variant="h6">Activity Log</Typography>
                    </Stack>
                  }
                  action={
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteSweepIcon />}
                      onClick={handleClear}
                      sx={{ textTransform: "none", fontWeight: 600, ml: 2 }}
                    >
                      Clear Log
                    </Button>
                  }
                />
                <CardContent sx={{ pt: 0 }}>
                  {messages.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No edits yet.
                    </Typography>
                  )}
                  <Box
                    sx={{
                      mt: 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: 1,
                      maxHeight: { md: 352 },
                      overflow: { md: "auto" },
                    }}
                  >
                    {messages.map((m, i) => (
                      <Paper key={i} variant="outlined" sx={{ p: 1.5 }}>
                        <Stack direction="row" spacing={2} alignItems="flex-start">
                          <Avatar sx={{ bgcolor: "primary.main" }}>U</Avatar>
                          <Box>
                            <Typography variant="subtitle2">{m.text}</Typography>
                            {m.content && (
                              <Typography
                                variant="body2"
                                sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word", mt: 0.5 }}
                              >
                                {m.content}
                              </Typography>
                            )}
                            <Typography variant="caption" color="text.secondary">
                              just now
                            </Typography>
                          </Box>
                        </Stack>
                      </Paper>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>

        <Box sx={{ mt: 3 }}>
          <Typography variant="caption" color="text.secondary">
            Built with React + WebSocket + Material UI — Endpoint: <code>{WS_URL}</code>
          </Typography>
        </Box>
      </Container>
    </ThemeProvider>
  );
}