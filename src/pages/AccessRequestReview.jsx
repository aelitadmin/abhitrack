import { useState } from "react";
import {
  Alert,
  Button,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useSearchParams } from "react-router-dom";
import { config } from "../../config";

const AccessRequestReview = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const decision = searchParams.get("decision") || "";
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const isValidReview =
    token.length >= 32 && ["approve", "reject"].includes(decision);

  const submitDecision = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `${config.AuthAPIBaseURL}/access-requests/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, decision }),
        },
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not review this request.");
      }

      setResult(data);
    } catch (reviewError) {
      console.error("Access request review failed:", reviewError);
      setError(reviewError.message || "Could not review this request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 5, md: 8 } }}>
      <Paper
        elevation={0}
        sx={{ p: { xs: 2.5, sm: 4 }, border: "1px solid #E2E8F0", borderRadius: 3 }}
      >
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 750 }}>
            Review access request
          </Typography>

          {result ? (
            <Alert severity={result.status === "approved" ? "success" : "info"}>
              {result.message}
              {!result.notification_sent &&
                " The decision was saved, but the applicant notification email could not be sent."}
            </Alert>
          ) : error ? (
            <Alert severity="error">{error}</Alert>
          ) : !isValidReview ? (
            <Alert severity="error">
              This review link is incomplete or invalid.
            </Alert>
          ) : (
            <>
              <Typography color="text.secondary">
                Confirm whether you want to{" "}
                <strong>{decision}</strong> this AbhiStat full-access request.
              </Typography>
              <Button
                variant="contained"
                color={decision === "approve" ? "primary" : "error"}
                disabled={loading}
                onClick={submitDecision}
              >
                {loading
                  ? "Saving decision…"
                  : `Confirm ${decision === "approve" ? "approval" : "rejection"}`}
              </Button>
            </>
          )}
        </Stack>
      </Paper>
    </Container>
  );
};

export default AccessRequestReview;
