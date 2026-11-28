
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  MenuItem,
  Paper,
  TextField,
  Typography
} from "@mui/material";
import RateReviewIcon from "@mui/icons-material/RateReview";
import LogoutIcon from "@mui/icons-material/Logout";
import SendIcon from "@mui/icons-material/Send";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import { useSelector, useDispatch } from "react-redux";
import type { RootState, AppDispatch } from "../store/store";
import { logout } from "../store/authSlice";
import api from "../services/api";

interface Application {
  id: string;
  firstName: string;
  selfie: string;
  status: string;
  riskLevel: string;
  riskReasons: string[];
  createdAt: string;
  approverComment?: string;
}

interface ReviewForm {
  decision: string;
  reason: string;
  comment: string;
}

function ReviewerDashboard() {
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const dispatch = useDispatch<AppDispatch>();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [decisions, setDecisions] = useState<Record<string, ReviewForm>>({});

  const loadApplications = useCallback(async () => {
    try {
      const response = await api.get("/applications/reviewer", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setApplications(response.data);
      setError("");
    } catch {
      setError("Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;

    const fetchApplications = async () => {
      try {
        const response = await api.get("/applications/reviewer", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (active) {
          setApplications(response.data);
          setError("");
        }
      } catch {
        if (active) {
          setError("Unable to load applications.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchApplications();

    return () => {
      active = false;
    };
  }, [token]);

  const updateDecision = (
    id: string,
    field: keyof ReviewForm,
    value: string
  ) => {
    setDecisions((previous) => ({
      ...previous,
      [id]: {
        decision: previous[id]?.decision || "",
        reason: previous[id]?.reason || "",
        comment: previous[id]?.comment || "",
        [field]: value
      }
    }));
  };

  const submitReview = async (id: string) => {
    const form = decisions[id];

    if (!form?.decision || !form.reason || !form.comment.trim()) {
      setError("Please select a decision, reason and enter a comment.");
      return;
    }

    try {
      const response = await api.post(
        `/applications/${id}/review`,
        form,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setSuccess(response.data.message);
      setError("");
      await loadApplications();
    } catch (err: unknown) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err
          ? (err as {
              response?: {
                data?: {
                  message?: string;
                };
              };
            }).response?.data?.message
          : "Unable to submit review.";

      setError(message || "Unable to submit review.");
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const riskColor = (level: string) =>
    level === "High" ? "error" : level === "Medium" ? "warning" : "success";

  return (
    <Box
      sx={{
        minHeight: "100vh",
        py: 4,
        px: 2,
        background: "linear-gradient(135deg, #edf2ff 0%, #f5f0ff 100%)"
      }}
    >
      <Container maxWidth="lg">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4 },
            mb: 3,
            borderRadius: 4,
            color: "white",
            background: "linear-gradient(120deg, #243b80, #536bd1)"
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 2
            }}
          >
            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <VerifiedUserIcon sx={{ fontSize: 32 }} />
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  SelfieCheck
                </Typography>
              </Box>

              <Typography variant="h4" sx={{ fontWeight: 800, mt: 2 }}>
                Reviewer Dashboard
              </Typography>

              <Typography sx={{ opacity: 0.85, mt: 1 }}>
                Welcome, {user?.name}
              </Typography>
            </Box>

            <Button
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              sx={{
                color: "white",
                borderColor: "rgba(255,255,255,0.7)",
                borderRadius: 3,
                textTransform: "none"
              }}
            >
              Logout
            </Button>
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 4,
            display: "flex",
            alignItems: "center",
            gap: 2,
            border: "1px solid #e3e9f5"
          }}
        >
          <Avatar
            sx={{
              width: 55,
              height: 55,
              bgcolor: "#e6edff",
              color: "#3156c9"
            }}
          >
            <RateReviewIcon fontSize="large" />
          </Avatar>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Submitted Applications
            </Typography>
            <Typography
              variant="h4"
              sx={{ fontWeight: 800, color: "#243b80" }}
            >
              {applications.length}
            </Typography>
          </Box>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
            {success}
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#172554" }}>
            Applications for Review
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Check the customer selfie and submit your review decision.
          </Typography>
        </Box>

        {loading ? (
          <Paper sx={{ p: 4, textAlign: "center", borderRadius: 4 }}>
            <Typography>Loading applications...</Typography>
          </Paper>
        ) : applications.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              p: 5,
              textAlign: "center",
              borderRadius: 4,
              border: "1px solid #e3e9f5"
            }}
          >
            <Avatar
              sx={{
                width: 70,
                height: 70,
                mx: "auto",
                mb: 2,
                bgcolor: "#e8f6ed",
                color: "#16834a"
              }}
            >
              <VerifiedUserIcon sx={{ fontSize: 38 }} />
            </Avatar>

            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              All caught up!
            </Typography>
            <Typography color="text.secondary">
              No submitted applications found.
            </Typography>
          </Paper>
        ) : (
          applications.map((application) => (
            <Card
              key={application.id}
              elevation={0}
              sx={{
                mb: 3,
                borderRadius: 4,
                border: "1px solid #e1e8f5"
              }}
            >
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 2,
                    mb: 2
                  }}
                >
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      {application.firstName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Reference: {application.id}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Chip
                      label={`${application.riskLevel} Risk`}
                      color={riskColor(application.riskLevel)}
                      sx={{ fontWeight: 700 }}
                    />
                    <Chip
                      label={application.status}
                      variant="outlined"
                      color="info"
                      sx={{ fontWeight: 700 }}
                    />
                  </Box>
                </Box>

                <Divider sx={{ mb: 3 }} />

                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 3,
                    alignItems: "flex-start"
                  }}
                >
                  <Box sx={{ width: { xs: "100%", sm: 220 } }}>
                    <Box
                      component="img"
                      src={application.selfie}
                      alt="Customer selfie"
                      sx={{
                        width: "100%",
                        aspectRatio: "1 / 1",
                        objectFit: "cover",
                        borderRadius: 3,
                        border: "4px solid #e5ebfa"
                      }}
                    />
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", textAlign: "center", mt: 1 }}
                    >
                      Customer selfie
                    </Typography>
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 220 }}>
                    <Typography sx={{ fontWeight: 700, mb: 2 }}>
                      Application Details
                    </Typography>

                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        bgcolor: "#f7f9ff",
                        mb: 2
                      }}
                    >
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <b>Risk Level:</b> {application.riskLevel}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        <b>Risk Reasons:</b>{" "}
                        {application.riskReasons.join(", ") || "None"}
                      </Typography>
                      <Typography variant="body2">
                        <b>Submitted:</b>{" "}
                        {new Date(application.createdAt).toLocaleString()}
                      </Typography>
                    </Paper>

                    {application.approverComment && (
                      <Alert severity="warning" sx={{ borderRadius: 3 }}>
                        <b>Approver sent this back:</b>{" "}
                        {application.approverComment}
                      </Alert>
                    )}
                  </Box>
                </Box>

                <Divider sx={{ my: 3 }} />

                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                  Reviewer Decision
                </Typography>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 2
                  }}
                >
                  <TextField
                    select
                    fullWidth
                    label="Select Decision"
                    value={decisions[application.id]?.decision || ""}
                    onChange={(event) =>
                      updateDecision(
                        application.id,
                        "decision",
                        event.target.value
                      )
                    }
                  >
                    <MenuItem value="Approve">Approve</MenuItem>
                    <MenuItem value="Reject">Reject</MenuItem>
                  </TextField>

                  <TextField
                    select
                    fullWidth
                    label="Select Reason"
                    value={decisions[application.id]?.reason || ""}
                    onChange={(event) =>
                      updateDecision(
                        application.id,
                        "reason",
                        event.target.value
                      )
                    }
                  >
                    <MenuItem value="No concern">No concern</MenuItem>
                    <MenuItem value="Photo quality concern">
                      Photo quality concern
                    </MenuItem>
                    <MenuItem value="Identity mismatch concern">
                      Identity mismatch concern
                    </MenuItem>
                    <MenuItem value="Duplicate selfie concern">
                      Duplicate selfie concern
                    </MenuItem>
                    <MenuItem value="Other risk concern">
                      Other risk concern
                    </MenuItem>
                  </TextField>
                </Box>

                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  label="Reviewer Comment"
                  placeholder={
                    application.riskLevel === "High"
                      ? "Enter at least 50 characters..."
                      : "Enter at least 10 characters..."
                  }
                  value={decisions[application.id]?.comment || ""}
                  onChange={(event) =>
                    updateDecision(
                      application.id,
                      "comment",
                      event.target.value
                    )
                  }
                  sx={{ mt: 2 }}
                />

                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<SendIcon />}
                  onClick={() => submitReview(application.id)}
                  sx={{
                    mt: 2,
                    py: 1.5,
                    borderRadius: 3,
                    textTransform: "none",
                    fontWeight: 700,
                    bgcolor: "#3156c9"
                  }}
                >
                  Submit Review
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </Container>
    </Box>
  );
}

export default ReviewerDashboard;
