
import express from "express";
import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

import {
  createItem,
  getItems,
  getItemById,
  getMyItems,
  updateItem,
  deleteItem
} from "../controllers/itemController.js";

const router = express.Router();

// Public routes
router.get("/", getItems);

// Protected routes
router.get("/my/reports", protect, getMyItems);

// Create item with image processing
router.post("/", protect, ...upload.single("image"), createItem);

// Update item with image processing
router.put("/:id", protect, ...upload.single("image"), updateItem);

// Delete item
router.delete("/:id", protect, deleteItem);

// Get item by ID (keep this last)
router.get("/:id", getItemById);

export default router;
