
import { Router } from "express";
import jwt from "jsonwebtoken";

const router = Router();

const demoUsers = [
  {
    id: "1",
    name: "Durga",
    email: "durga6394981696@gmail.com",
    password: "@divya70",
    role: "reviewer"
  },
  {
    id: "2",
    name: "Approver",
    email: "approver@selfiecheck.com",
    password: "approve123",
    role: "approver"
  }
];

router.post("/login", (req, res) => {
  const { email, password } = req.body;

  const user = demoUsers.find(
    (item) => item.email === email && item.password === password
  );

  if (!user) {
    return res.status(401).json({
      message: "Invalid email or password"
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role
    },
    process.env.JWT_SECRET || "selfiecheck_demo_secret",
    { expiresIn: "1h" }
  );

  return res.json({
    message: "Login successful",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

export default router;
