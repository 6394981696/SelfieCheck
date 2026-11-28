
import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Typography,
  Stack
} from "@mui/material";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import ReplayIcon from "@mui/icons-material/Replay";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import api from "../services/api";
import { checkImageQuality } from "../utils/imageQuality";
import {
  createImageHash,
  isDuplicateSelfie
} from "../utils/duplicateCheck";

function CustomerPage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [qualityMessages, setQualityMessages] = useState<string[]>([]);
  const [isQualityGood, setIsQualityGood] = useState(false);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState("");

  const startCamera = async () => {
    try {
      const cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" }
      });

      setStream(cameraStream);

      if (videoRef.current) {
        videoRef.current.srcObject = cameraStream;
      }

      setMessage("");
      setPhoto(null);
      setQualityMessages([]);
      setIsQualityGood(false);
    } catch {
      setMessage("Camera access denied. Please allow camera permission.");
    }
  };

  const capturePhoto = async () => {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      setMessage("Camera is not ready. Please try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      setMessage("Unable to capture selfie. Please try again.");
      return;
    }

    context.drawImage(video, 0, 0);

    const capturedPhoto = canvas.toDataURL("image/jpeg");
    setPhoto(capturedPhoto);
    setChecking(true);
    setMessage("Checking photo quality...");

    try {
      const quality = await checkImageQuality(capturedPhoto);

      if (quality.messages.length > 0) {
        setQualityMessages(quality.messages);
        setIsQualityGood(false);
        setMessage("Please retake your selfie.");
        return;
      }

      const hash = await createImageHash(capturedPhoto);
      const duplicate = isDuplicateSelfie(hash);

      if (duplicate) {
        setQualityMessages([
          "This selfie looks like a previously captured photo. Please take a fresh selfie."
        ]);
        setIsQualityGood(false);
        setMessage("Duplicate selfie detected.");
        return;
      }

      setQualityMessages([]);
      setIsQualityGood(true);
      setMessage("Photo quality looks good. You can submit your selfie.");
    } catch {
      setMessage("Unable to check selfie. Please try again.");
      setIsQualityGood(false);
    } finally {
      setChecking(false);
    }
  };

  const retryPhoto = () => {
    setPhoto(null);
    setQualityMessages([]);
    setIsQualityGood(false);
    setMessage("Please capture your selfie again.");
  };

  const submitPhoto = async () => {
    if (!photo || !isQualityGood) {
      setMessage("Please capture a good quality selfie first.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const response = await api.post("/applications/submit", {
        firstName: "Customer",
        selfie: photo,
        riskLevel: "Low",
        riskReasons: []
      });

      setReferenceNumber(response.data.application.id);
      setSubmitted(true);
      setMessage("Your selfie has been submitted successfully!");

      stream?.getTracks().forEach((track) => track.stop());
      setStream(null);
    } catch {
      setMessage("Unable to submit selfie. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        py: 5,
        px: 2,
        background: "linear-gradient(135deg, #e8f0ff 0%, #f4edff 100%)"
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={8}
          sx={{
            maxWidth: 480,
            mx: "auto",
            p: { xs: 3, sm: 4 },
            borderRadius: 5,
            textAlign: "center"
          }}
        >
          <Box
            sx={{
              width: 58,
              height: 58,
              mx: "auto",
              mb: 2,
              borderRadius: "50%",
              bgcolor: "#e8efff",
              color: "#3156c9",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <VerifiedUserIcon sx={{ fontSize: 34 }} />
          </Box>

          <Typography
            variant="h4"
            sx={{ fontWeight: 800, color: "#172554", mb: 1 }}
          >
            SelfieCheck
          </Typography>

          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Secure your verification with a quick selfie.
          </Typography>

          <Box
            sx={{
              bgcolor: "#f7f9ff",
              border: "1px solid #e1e8f5",
              borderRadius: 3,
              p: 2,
              mb: 3
            }}
          >
            <Typography sx={{ fontWeight: 700, color: "#263b70" }}>
              Take your selfie
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Keep your face inside the circle and look at the camera.
            </Typography>
          </Box>

          {message && (
            <Alert
              severity={
                submitted || isQualityGood
                  ? "success"
                  : qualityMessages.length > 0
                    ? "warning"
                    : "info"
              }
              sx={{ mb: 2, textAlign: "left" }}
            >
              {message}
            </Alert>
          )}

          {qualityMessages.map((item) => (
            <Alert
              severity="warning"
              sx={{ mb: 1, textAlign: "left" }}
              key={item}
            >
              {item}
            </Alert>
          ))}

          {submitted ? (
            <Box sx={{ py: 3 }}>
              <Box
                sx={{
                  width: 76,
                  height: 76,
                  borderRadius: "50%",
                  bgcolor: "#e4f7ec",
                  color: "#16834a",
                  mx: "auto",
                  mb: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <VerifiedUserIcon sx={{ fontSize: 44 }} />
              </Box>

              <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>
                Submission Successful!
              </Typography>

              <Typography color="text.secondary">
                Your reference number
              </Typography>

              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  color: "#3156c9",
                  my: 2,
                  overflowWrap: "anywhere"
                }}
              >
                {referenceNumber}
              </Typography>

              <Typography color="text.secondary" variant="body2">
                Please keep this reference number for future use.
              </Typography>
            </Box>
          ) : (
            <>
              <Box
                sx={{
                  width: { xs: 240, sm: 280 },
                  height: { xs: 240, sm: 280 },
                  mx: "auto",
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "6px solid #dce6ff",
                  boxShadow: "0 8px 25px rgba(49,86,201,0.18)",
                  bgcolor: "#172554",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                {photo ? (
                  <Box
                    component="img"
                    src={photo}
                    alt="Captured selfie"
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "50%"
                    }}
                  />
                ) : (
                  <Box
                    component="video"
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "50%"
                    }}
                  />
                )}
              </Box>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 2, mb: 3 }}
              >
                {stream
                  ? "Camera is ready. Position your face in the circle."
                  : "Start your camera to begin."}
              </Typography>

              <Stack spacing={1.5}>
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  startIcon={<CameraAltIcon />}
                  onClick={startCamera}
                  disabled={!!stream || checking || submitting}
                  sx={{
                    py: 1.5,
                    borderRadius: 3,
                    textTransform: "none",
                    fontWeight: 700,
                    bgcolor: "#3156c9"
                  }}
                >
                  Start Camera
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  size="large"
                  startIcon={<CameraAltIcon />}
                  onClick={capturePhoto}
                  disabled={!stream || !!photo || checking || submitting}
                  sx={{
                    py: 1.5,
                    borderRadius: 3,
                    textTransform: "none",
                    fontWeight: 700
                  }}
                >
                  {checking ? "Checking..." : "Capture Selfie"}
                </Button>

                {photo && (
                  <>
                    <Button
                      fullWidth
                      variant="outlined"
                      startIcon={<ReplayIcon />}
                      onClick={retryPhoto}
                      disabled={checking || submitting}
                      sx={{ py: 1.3, borderRadius: 3, textTransform: "none" }}
                    >
                      Retake Selfie
                    </Button>

                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      onClick={submitPhoto}
                      disabled={!isQualityGood || checking || submitting}
                      sx={{
                        py: 1.5,
                        borderRadius: 3,
                        textTransform: "none",
                        fontWeight: 700
                      }}
                    >
                      {submitting ? "Submitting..." : "Submit Selfie"}
                    </Button>
                  </>
                )}

                <Button
                  fullWidth
                  variant="text"
                  color="inherit"
                  onClick={stopCamera}
                  disabled={!stream || submitting}
                  sx={{ textTransform: "none" }}
                >
                  Stop Camera
                </Button>
              </Stack>
            </>
          )}

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 3 }}
          >
            Your selfie is used for verification purposes.
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
}

export default CustomerPage;
