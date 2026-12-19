
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import Item from "../models/Item.js";

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

const normalizePhone = (phone) => {
  if (typeof phone !== "string") return "";
  return phone.trim().replace(/[\s()-]/g, "");
};

const isValidPhone = (phone) => {
  return /^\+?[1-9]\d{9,14}$/.test(phone);
};

const parseBoolean = (value) => {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
};

const hasValidText = (value) => {
  return typeof value === "string" && value.trim().length > 0;
};

const isValidDate = (value) => {
  return value && !Number.isNaN(new Date(value).getTime());
};

const isValidItemId = (id) => {
  return mongoose.isValidObjectId(id);
};

// Hide contact number unless permission is granted
const sanitizePublicItem = (item) => {
  const data = item.toObject();

  if (!data.shareContact) {
    delete data.contactPhone;
  }

  return data;
};

// --------------------------------------------------
// CLOUDINARY HELPERS
// --------------------------------------------------

// Extract Cloudinary public ID from image URL
const getCloudinaryPublicId = (imageUrl) => {
  try {
    if (
      typeof imageUrl !== "string" ||
      !imageUrl.includes("res.cloudinary.com")
    ) {
      return null;
    }

    const uploadIndex = imageUrl.indexOf("/upload/");

    if (uploadIndex === -1) return null;

    let publicId = imageUrl.substring(uploadIndex + 8);

    // Remove transformations if present
    publicId = publicId.split("/").filter(Boolean).join("/");

    // Remove version number
    publicId = publicId.replace(/^v\d+\//, "");

    // Remove file extension
    publicId = publicId.replace(/\.[^/.]+$/, "");

    return publicId || null;
  } catch (error) {
    console.error("Cloudinary public ID error:", error.message);
    return null;
  }
};

// Delete image from Cloudinary
const deleteUploadedImage = async (imageUrl) => {
  try {
    const publicId = getCloudinaryPublicId(imageUrl);

    // Ignore old local /uploads/ images
    if (!publicId) return;

    const result = await cloudinary.uploader.destroy(publicId);

    if (
      result.result !== "ok" &&
      result.result !== "not found"
    ) {
      console.error("Cloudinary deletion result:", result);
    }
  } catch (error) {
    console.error("Cloudinary cleanup error:", error.message);
  }
};

// Delete a newly uploaded image using its public ID
const deleteNewUploadedImage = async (req) => {
  try {
    if (req.file?.cloudinaryPublicId) {
      await cloudinary.uploader.destroy(
        req.file.cloudinaryPublicId
      );
    }
  } catch (error) {
    console.error("New image cleanup error:", error.message);
  }
};

// --------------------------------------------------
// CREATE LOST OR FOUND ITEM
// --------------------------------------------------

export const createItem = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      type,
      location,
      date,
    } = req.body;

    if (
      !hasValidText(title) ||
      !hasValidText(description) ||
      !hasValidText(category) ||
      !hasValidText(location) ||
      !isValidDate(date)
    ) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Please provide valid values for all required fields.",
      });
    }

    if (!["lost", "found"].includes(type)) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Type must be lost or found.",
      });
    }

    if (
      req.body.contactPhone !== undefined &&
      typeof req.body.contactPhone !== "string"
    ) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Contact number must be a string.",
      });
    }

    const contactPhone = normalizePhone(
      req.body.contactPhone || ""
    );

    const shareContact =
      req.body.shareContact === undefined
        ? false
        : parseBoolean(req.body.shareContact);

    if (shareContact === null) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Invalid contact sharing permission.",
      });
    }

    if (contactPhone && !isValidPhone(contactPhone)) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Please enter a valid phone number.",
      });
    }

    if (shareContact && !contactPhone) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Enter a phone number before sharing your contact.",
      });
    }

    // Cloudinary secure URL
    const imageUrl = req.file ? req.file.path : "";

    const item = await Item.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      type,
      location: location.trim(),
      date,
      imageUrl,
      contactPhone,
      shareContact,
      user: req.user._id,
    });

    return res.status(201).json({
      message: "Item reported successfully.",
      item,
    });

  } catch (error) {
    console.error("Create item error:", error);

    await deleteNewUploadedImage(req);

    return res.status(500).json({
      message: "Unable to create item.",
    });
  }
};

// --------------------------------------------------
// GET ALL ITEMS WITH SEARCH AND FILTER
// --------------------------------------------------

export const getItems = async (req, res) => {
  try {
    const { search, category, type, location, status } = req.query;

    if (
      (search !== undefined && typeof search !== "string") ||
      (location !== undefined && typeof location !== "string") ||
      (category !== undefined && typeof category !== "string") ||
      (type !== undefined && typeof type !== "string") ||
      (status !== undefined && typeof status !== "string")
    ) {
      return res.status(400).json({
        message: "Invalid search or filter parameters.",
      });
    }

    const filter = {};

    if (type) {
      if (!["lost", "found"].includes(type)) {
        return res.status(400).json({
          message: "Invalid item type.",
        });
      }

      filter.type = type;
    }

    if (category) {
      filter.category = category;
    }

    if (status) {
      if (!["active", "resolved"].includes(status)) {
        return res.status(400).json({
          message: "Invalid item status.",
        });
      }

      filter.status = status;
    } else {
      filter.status = "active";
    }

    if (location) {
      const safeLocation = location.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.location = {
        $regex: safeLocation,
        $options: "i",
      };
    }

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const items = await Item.find(filter)
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const publicItems = items.map(sanitizePublicItem);

    return res.status(200).json({
      count: publicItems.length,
      items: publicItems,
    });

  } catch (error) {
    console.error("Get items error:", error);

    return res.status(500).json({
      message: "Unable to fetch items.",
    });
  }
};

// --------------------------------------------------
// GET SINGLE ITEM
// --------------------------------------------------

export const getItemById = async (req, res) => {
  try {
    if (!isValidItemId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid item ID.",
      });
    }

    const item = await Item.findById(req.params.id)
      .populate("user", "name");

    if (!item) {
      return res.status(404).json({
        message: "Item not found.",
      });
    }

    return res.status(200).json({
      item: sanitizePublicItem(item),
    });

  } catch (error) {
    console.error("Get item by ID error:", error);

    return res.status(500).json({
      message: "Unable to fetch item.",
    });
  }
};

// --------------------------------------------------
// GET MY REPORTED ITEMS
// --------------------------------------------------

export const getMyItems = async (req, res) => {
  try {
    const items = await Item.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      count: items.length,
      items,
    });

  } catch (error) {
    console.error("Get my items error:", error);

    return res.status(500).json({
      message: "Unable to fetch your items.",
    });
  }
};

// --------------------------------------------------
// UPDATE MY ITEM
// --------------------------------------------------

export const updateItem = async (req, res) => {
  let oldImageUrl = null;

  try {
    if (!isValidItemId(req.params.id)) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Invalid item ID.",
      });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      await deleteNewUploadedImage(req);

      return res.status(404).json({
        message: "Item not found.",
      });
    }

    // Only the owner can update their item
    if (item.user.toString() !== req.user._id.toString()) {
      await deleteNewUploadedImage(req);

      return res.status(403).json({
        message: "You cannot edit this item.",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "location",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (!hasValidText(req.body[field])) {
          await deleteNewUploadedImage(req);

          return res.status(400).json({
            message: `${field} cannot be empty.`,
          });
        }

        item[field] = req.body[field].trim();
      }
    }

    // Update date
    if (req.body.date !== undefined) {
      if (!isValidDate(req.body.date)) {
        await deleteNewUploadedImage(req);

        return res.status(400).json({
          message: "Please provide a valid date.",
        });
      }

      item.date = req.body.date;
    }

    // Update status
    if (req.body.status !== undefined) {
      if (!["active", "resolved"].includes(req.body.status)) {
        await deleteNewUploadedImage(req);

        return res.status(400).json({
          message: "Status must be active or resolved.",
        });
      }

      item.status = req.body.status;
    }

    // Update contact number
    if (req.body.contactPhone !== undefined) {
      if (typeof req.body.contactPhone !== "string") {
        await deleteNewUploadedImage(req);

        return res.status(400).json({
          message: "Contact number must be a string.",
        });
      }

      const contactPhone = normalizePhone(req.body.contactPhone);

      if (contactPhone && !isValidPhone(contactPhone)) {
        await deleteNewUploadedImage(req);

        return res.status(400).json({
          message: "Please enter a valid phone number.",
        });
      }

      item.contactPhone = contactPhone;
    }

    // Update contact sharing permission
    if (req.body.shareContact !== undefined) {
      const shareContact = parseBoolean(req.body.shareContact);

      if (shareContact === null) {
        await deleteNewUploadedImage(req);

        return res.status(400).json({
          message: "Invalid contact sharing permission.",
        });
      }

      item.shareContact = shareContact;
    }

    // Sharing requires a valid phone number
    if (item.shareContact && !item.contactPhone) {
      await deleteNewUploadedImage(req);

      return res.status(400).json({
        message: "Enter a phone number before sharing your contact.",
      });
    }

    // Save old image URL before replacing it
    oldImageUrl = item.imageUrl;

    // Replace image only when a new image is uploaded
    if (req.file) {
      item.imageUrl = req.file.path;
    }

    await item.save();

    // Delete OLD image only after successful database update
    if (req.file && oldImageUrl) {
      await deleteUploadedImage(oldImageUrl);
    }

    return res.status(200).json({
      message: "Item updated successfully.",
      item,
    });

  } catch (error) {
    console.error("Update item error:", error);

    // Delete NEW image if the update fails
    await deleteNewUploadedImage(req);

    return res.status(500).json({
      message: "Unable to update item.",
    });
  }
};

// --------------------------------------------------
// DELETE MY ITEM
// --------------------------------------------------

export const deleteItem = async (req, res) => {
  try {
    if (!isValidItemId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid item ID.",
      });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Item not found.",
      });
    }

    // Only the owner can delete their item
    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You cannot delete this item.",
      });
    }

    const imageUrl = item.imageUrl;

    await item.deleteOne();

    // Delete image after successful database deletion
    if (imageUrl) {
      await deleteUploadedImage(imageUrl);
    }

    return res.status(200).json({
      message: "Item deleted successfully.",
    });

  } catch (error) {
    console.error("Delete item error:", error);

    return res.status(500).json({
      message: "Unable to delete item.",
    });
  }
};
