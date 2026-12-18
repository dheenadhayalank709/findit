import express from "express";

import {
  registerUser,
  loginUser,
  getMe
} from "../middleware/authMiddleware.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// Get logged-in user
router.get("/me", protect, getMe);

export default router;