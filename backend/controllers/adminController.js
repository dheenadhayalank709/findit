
import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";
import User from "../models/User.js";
import Item from "../models/Item.js";

// ===================================
// IMAGE CLEANUP HELPER
// ===================================

const uploadDirectory = path.resolve(process.cwd(), "uploads");

const deleteUploadedImage = async (imageUrl) => {
  try {
    if (
      typeof imageUrl !== "string" ||
      !imageUrl.startsWith("/uploads/")
    ) {
      return;
    }

    const filename = path.basename(imageUrl);

    if (!filename || filename === "." || filename === "..") {
      return;
    }

    const imagePath = path.resolve(uploadDirectory, filename);

    if (path.dirname(imagePath) !== uploadDirectory) {
      return;
    }

    await fs.unlink(imagePath);

  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Admin image cleanup error:", error.message);
    }
  }
};

// ===================================
// ADMIN DASHBOARD STATISTICS
// ===================================

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalItems,
      lostItems,
      foundItems,
      activeItems,
      resolvedItems,
      totalAdmins
    ] = await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ type: "lost" }),
      Item.countDocuments({ type: "found" }),
      Item.countDocuments({ status: "active" }),
      Item.countDocuments({ status: "resolved" }),
      User.countDocuments({ role: "admin" })
    ]);

    return res.status(200).json({
      success: true,
      statistics: {
        totalUsers,
        totalItems,
        lostItems,
        foundItems,
        activeItems,
        resolvedItems,
        totalAdmins
      }
    });

  } catch (error) {
    console.error("Dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard statistics."
    });
  }
};

// ===================================
// GET ALL USERS
// ===================================

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users
    });

  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch users."
    });
  }
};

// ===================================
// GET ALL ITEMS
// ===================================

export const getAllItems = async (req, res) => {
  try {
    const items = await Item.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: items.length,
      items
    });

  } catch (error) {
    console.error("Get admin items error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch reported items."
    });
  }
};

// ===================================
// DELETE ANY ITEM (ADMIN ONLY)
// ===================================

export const adminDeleteItem = async (req, res) => {
  try {
    // Validate MongoDB ID first
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID."
      });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found."
      });
    }

    const imageUrl = item.imageUrl;

    await item.deleteOne();

    // Remove uploaded image after successful database deletion
    if (imageUrl) {
      await deleteUploadedImage(imageUrl);
    }

    return res.status(200).json({
      success: true,
      message: "Item deleted successfully."
    });

  } catch (error) {
    console.error("Admin delete item error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete item."
    });
  }
};
