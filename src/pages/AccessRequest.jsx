import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useLocation, useNavigate } from "react-router-dom";
import { config } from "../../config";

const AccessRequest = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    reason: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState("");

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${config.AuthAPIBaseURL}/access-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || data.message || "Could not submit your access request.",
        );
      }

      setRequestId(data.request_id);
    } catch (requestError) {
      console.error("Access request submission failed:", requestError);
      setError(
        requestError.message || "Could not submit your access request.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 5, md: 8 } }}>
      <Paper
        component="section"
        elevation={0}
        sx={{ p: { xs: 2.5, sm: 4 }, border: "1px solid #E2E8F0", borderRadius: 3 }}
      >
        <Stack spacing={2.5}>
          <Box>
            <LockOutlinedIcon color="primary" />
            <Typography variant="h4" sx={{ mt: 1, fontWeight: 750 }}>
              Request full access
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Requests are reviewed by the AbhiStat administrator. We’ll email
              you when a decision is made.
            </Typography>
          </Box>

          {requestId ? (
            <Alert severity="success">
              Your request was sent for review. Check your email for a
              confirmation. Request ID: {requestId}
            </Alert>
          ) : (
            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                {error && <Alert severity="error">{error}</Alert>}
                <TextField
                  label="Full name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                  inputProps={{ maxLength: 120 }}
                />
                <TextField
                  label="Email address"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
                <TextField
                  label="Phone (optional)"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  inputProps={{ maxLength: 40 }}
                />
                <TextField
                  label="Why do you need access? (optional)"
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  multiline
                  minRows={3}
                  inputProps={{ maxLength: 1000 }}
                />
                <Button type="submit" variant="contained" disabled={loading}>
                  {loading ? "Sending request…" : "Send access request"}
                </Button>
              </Stack>
            </Box>
          )}

          <Button
            variant="text"
            onClick={() =>
              navigate("/login", {
                state: {
                  lockedFeature: location.state?.lockedFeature,
                  returnTo: location.state?.returnTo,
                },
              })
            }
            sx={{ alignSelf: "flex-start" }}
          >
            Back to login
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
};

export default AccessRequest;
