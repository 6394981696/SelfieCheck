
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
  Paper,
  TextField,
  Typography
} from "@mui/material";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import LogoutIcon from "@mui/icons-material/Logout";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ReplayIcon from "@mui/icons-material/Replay";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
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
  reviewerId?: string;
  decision?: string;
  reason?: string;
  comment?: string;
}

function ApproverDashboard() {
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const dispatch = useDispatch<AppDispatch>();

  const [applications, setApplications] = useState<Application[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadApplications = useCallback(async () => {
    try {
      const response = await api.get("/applications/approver", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setApplications(response.data);
      setError("");
    } catch {
      setError("Unable to load pending applications.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;

    const fetchApplications = async () => {
      try {
        const response = await api.get("/applications/approver", {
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
          setError("Unable to load pending applications.");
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

  const handleAction = async (
    id: string,
    action: "Confirm" | "Send Back"
  ) => {
    const comment = comments[id] || "";

    if (action === "Send Back" && !comment.trim()) {
      setError("Please enter a comment before sending back.");
      return;
    }

    try {
      const response = await api.post(
        `/applications/${id}/approval`,
        {
          action,
          comment
        },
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
          : "Unable to process application.";

      setError(message || "Unable to process application.");
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const riskColor = (level: string) =>
    level === "High"
      ? "error"
      : level === "Medium"
        ? "warning"
        : "success";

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
                Approver Dashboard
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
            <PendingActionsIcon fontSize="large" />
          </Avatar>

          <Box>
            <Typography color="text.secondary" variant="body2">
              Pending Applications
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
            Applications Awaiting Approval
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Review customer details and confirm or return the decision.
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
              <CheckCircleIcon sx={{ fontSize: 38 }} />
            </Avatar>

            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              All caught up!
            </Typography>
            <Typography color="text.secondary">
              No applications waiting for approval.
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
                border: "1px solid #e1e8f5",
                overflow: "hidden"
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

                  <Chip
                    label={`${application.riskLevel} Risk`}
                    color={riskColor(application.riskLevel)}
                    sx={{ fontWeight: 700 }}
                  />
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
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, color: "#243b80", mb: 2 }}
                    >
                      Verification Details
                    </Typography>

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                        gap: 2
                      }}
                    >
                      <Paper
                        elevation={0}
                        sx={{ p: 2, borderRadius: 3, bgcolor: "#f7f9ff" }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Application Status
                        </Typography>
                        <Box sx={{ mt: 1 }}>
                          <Chip
                            label={application.status}
                            color="info"
                            variant="outlined"
                            sx={{ fontWeight: 700 }}
                          />
                        </Box>
                      </Paper>

                      <Paper
                        elevation={0}
                        sx={{ p: 2, borderRadius: 3, bgcolor: "#f7f9ff" }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Risk Reasons
                        </Typography>
                        <Typography sx={{ fontWeight: 700, mt: 1 }}>
                          {application.riskReasons.join(", ") || "None"}
                        </Typography>
                      </Paper>

                      <Paper
                        elevation={0}
                        sx={{ p: 2, borderRadius: 3, bgcolor: "#f7f9ff" }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Reviewer Decision
                        </Typography>
                        <Typography sx={{ fontWeight: 700, mt: 1 }}>
                          {application.decision || "Not available"}
                        </Typography>
                      </Paper>

                      <Paper
                        elevation={0}
                        sx={{ p: 2, borderRadius: 3, bgcolor: "#f7f9ff" }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Reviewer Reason
                        </Typography>
                        <Typography sx={{ fontWeight: 700, mt: 1 }}>
                          {application.reason || "Not available"}
                        </Typography>
                      </Paper>

                      <Paper
                        elevation={0}
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          bgcolor: "#f7f9ff",
                          gridColumn: { xs: "1", sm: "1 / -1" }
                        }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Reviewer Comment
                        </Typography>
                        <Typography sx={{ fontWeight: 600, mt: 1 }}>
                          {application.comment || "No comment provided"}
                        </Typography>
                      </Paper>

                      <Paper
                        elevation={0}
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          bgcolor: "#f7f9ff",
                          gridColumn: { xs: "1", sm: "1 / -1" }
                        }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Submission Date & Time
                        </Typography>
                        <Typography sx={{ fontWeight: 700, mt: 1 }}>
                          {new Date(application.createdAt).toLocaleString()}
                        </Typography>
                      </Paper>
                    </Box>
                  </Box>
                </Box>

                <Divider sx={{ my: 3 }} />

                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                  Approver Comment
                </Typography>

                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  placeholder="Write a comment if you want to send this application back..."
                  value={comments[application.id] || ""}
                  onChange={(event) =>
                    setComments((previous) => ({
                      ...previous,
                      [application.id]: event.target.value
                    }))
                  }
                  sx={{
                    mb: 2,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 3,
                      bgcolor: "#fafbff"
                    }
                  }}
                />

                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 1.5
                  }}
                >
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    onClick={() => handleAction(application.id, "Confirm")}
                    sx={{
                      flex: 1,
                      minWidth: 180,
                      py: 1.4,
                      borderRadius: 3,
                      textTransform: "none",
                      fontWeight: 700
                    }}
                  >
                    Confirm Decision
                  </Button>

                  <Button
                    variant="outlined"
                    color="warning"
                    startIcon={<ReplayIcon />}
                    onClick={() => handleAction(application.id, "Send Back")}
                    sx={{
                      flex: 1,
                      minWidth: 180,
                      py: 1.4,
                      borderRadius: 3,
                      textTransform: "none",
                      fontWeight: 700
                    }}
                  >
                    Send Back to Reviewer
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))
        )}
      </Container>
    </Box>
  );
}

export default ApproverDashboard;
