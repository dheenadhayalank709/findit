import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    // Item information
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["lost", "found"],
      required: true,
    },

    location: {
      type: String,
      required: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
    },

    // Optional item image
    imageUrl: {
      type: String,
      default: "",
    },

    // Contact information
    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },

    // Contact sharing requires user permission
    shareContact: {
      type: Boolean,
      default: false,
    },

    // Item status
    status: {
      type: String,
      enum: ["active", "resolved"],
      default: "active",
    },

    // User who reported the item
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Item = mongoose.model("Item", itemSchema);

export default Item;
