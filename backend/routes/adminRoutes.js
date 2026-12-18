
import express from "express";

import protect from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

import {
  getDashboardStats,
  getAllUsers,
  getAllItems,
  adminDeleteItem
} from "../controllers/adminController.js";

const router = express.Router();

// All routes require authentication and admin access
router.use(protect);
router.use(adminMiddleware);

// Dashboard statistics
router.get("/stats", getDashboardStats);

// View all registered users
router.get("/users", getAllUsers);

// View all reported items
router.get("/items", getAllItems);

// Delete an item
router.delete("/items/:id", adminDeleteItem);

export default router;
