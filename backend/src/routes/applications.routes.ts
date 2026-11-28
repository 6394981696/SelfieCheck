
import { Router, Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const router = Router();

interface Application {
  id: string;
  firstName: string;
  selfie: string;
  status: "Submitted" | "Pending approval" | "Approved" | "Rejected";
  riskLevel: "Low" | "Medium" | "High";
  riskReasons: string[];
  createdAt: string;
  reviewerId?: string;
  decision?: "Approve" | "Reject";
  reason?: string;
  comment?: string;
  approverId?: string;
  approverComment?: string;
}

const applications: Application[] = [];

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authorization = req.headers.authorization;
  const token = authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "selfiecheck_demo_secret"
    ) as { id: string; role: string };

    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

router.post("/submit", (req: Request, res: Response) => {
  const { firstName, selfie, riskLevel, riskReasons } = req.body;

  if (!firstName || !selfie) {
    return res.status(400).json({
      message: "First name and selfie are required"
    });
  }

  const application: Application = {
    id: `SC-${Date.now()}`,
    firstName,
    selfie,
    status: "Submitted",
    riskLevel: ["Low", "Medium", "High"].includes(riskLevel)
      ? riskLevel
      : "Low",
    riskReasons: Array.isArray(riskReasons) ? riskReasons : [],
    createdAt: new Date().toISOString()
  };

  applications.push(application);

  return res.status(201).json({
    message: "Selfie submitted successfully",
    application: {
      id: application.id,
      status: application.status
    }
  });
});

// Temporary testing API
router.get("/all", (_req: Request, res: Response) => {
  return res.json(applications);
});

// Reviewer queue
router.get(
  "/reviewer",
  authenticate,
  (req: AuthRequest, res: Response) => {
    if (req.user?.role !== "reviewer") {
      return res.status(403).json({
        message: "Reviewer access only"
      });
    }

    return res.json(
      applications.filter((item) => item.status === "Submitted")
    );
  }
);

// Reviewer decision
router.post(
  "/:id/review",
  authenticate,
  (req: AuthRequest, res: Response) => {
    if (req.user?.role !== "reviewer") {
      return res.status(403).json({
        message: "Reviewer access only"
      });
    }

    const { decision, reason, comment } = req.body;

    if (decision !== "Approve" && decision !== "Reject") {
      return res.status(400).json({
        message: "Please select Approve or Reject"
      });
    }

    if (!reason || !comment?.trim()) {
      return res.status(400).json({
        message: "Reason and comment are required"
      });
    }

    const application = applications.find(
      (item) => item.id === req.params.id
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    if (application.status !== "Submitted") {
      return res.status(400).json({
        message: "Application already reviewed"
      });
    }

    const minimumLength =
      application.riskLevel === "High" ? 50 : 10;

    if (comment.trim().length < minimumLength) {
      return res.status(400).json({
        message: `Comment must be at least ${minimumLength} characters`
      });
    }

    application.reviewerId = req.user.id;
    application.decision = decision;
    application.reason = reason;
    application.comment = comment.trim();
    application.status = "Pending approval";

    return res.json({
      message: "Review submitted successfully",
      application
    });
  }
);

// Approver queue
router.get(
  "/approver",
  authenticate,
  (req: AuthRequest, res: Response) => {
    if (req.user?.role !== "approver") {
      return res.status(403).json({
        message: "Approver access only"
      });
    }

    return res.json(
      applications.filter(
        (item) => item.status === "Pending approval"
      )
    );
  }
);

// Approver confirms or sends back
router.post(
  "/:id/approval",
  authenticate,
  (req: AuthRequest, res: Response) => {
    if (req.user?.role !== "approver") {
      return res.status(403).json({
        message: "Approver access only"
      });
    }

    const { action, comment } = req.body;

    const application = applications.find(
      (item) => item.id === req.params.id
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    if (application.status !== "Pending approval") {
      return res.status(400).json({
        message: "Application is not waiting for approval"
      });
    }

    if (application.reviewerId === req.user.id) {
      return res.status(403).json({
        message: "Reviewer cannot approve their own decision"
      });
    }

    if (action === "Send Back") {
      if (!comment?.trim()) {
        return res.status(400).json({
          message: "Comment is required when sending back"
        });
      }

      application.status = "Submitted";
      application.approverId = req.user.id;
      application.approverComment = comment.trim();

      return res.json({
        message: "Application sent back to reviewer",
        application
      });
    }

    if (action === "Confirm") {
      if (
        application.riskLevel === "High" &&
        (!comment || comment.trim().length < 10)
      ) {
        return res.status(400).json({
          message: "High risk approval requires a comment of at least 10 characters"
        });
      }

      application.approverId = req.user.id;
      application.approverComment = comment?.trim() || "";
      application.status =
        application.decision === "Approve" ? "Approved" : "Rejected";

      return res.json({
        message: `Application ${application.status.toLowerCase()} successfully`,
        application
      });
    }

    return res.status(400).json({
      message: "Invalid approval action"
    });
  }
);

export default router;
