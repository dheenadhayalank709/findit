```jsx
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  MapPin,
  Calendar,
  FileText,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Camera,
  ImagePlus,
  X,
  Upload,
  ShieldCheck,
  Phone,
  LoaderCircle,
} from "lucide-react";

import API from "../Services/api";
import "./ReportLost.css";

const categories = [
  "Electronics",
  "Wallets",
  "Keys",
  "Bags",
  "Documents",
  "Clothing",
  "Accessories",
  "Others",
];

const FORM_STORAGE_KEY = "finditReportLostForm";
const PHOTO_DB_NAME = "FindItPhotoStorage";
const PHOTO_STORE_NAME = "photos";
const PHOTO_KEY = "reportLostPhoto";
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// --------------------------------------------------
// DEFAULT FORM DATA
// --------------------------------------------------

const getInitialFormData = () => {
  const defaultData = {
    title: "",
    description: "",
    category: "",
    location: "",
    date: "",
    contactPhone: "",
    shareContact: false,
  };

  try {
    const saved = localStorage.getItem(FORM_STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      return {
        ...defaultData,
        ...parsed,
        shareContact: parsed.shareContact === true,
      };
    }
  } catch (error) {
    console.error("Unable to restore form details:", error);
  }

  return defaultData;
};

// --------------------------------------------------
// INDEXEDDB PHOTO STORAGE
// --------------------------------------------------

const openPhotoDB = () => {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Photo storage is unavailable."));
      return;
    }

    const request = indexedDB.open(PHOTO_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
        db.createObjectStore(PHOTO_STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Save photo
const savePhoto = async (file) => {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      PHOTO_STORE_NAME,
      "readwrite"
    );

    transaction.objectStore(PHOTO_STORE_NAME).put(
      file,
      PHOTO_KEY
    );

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

// Restore photo after page reload
const getSavedPhoto = async () => {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      PHOTO_STORE_NAME,
      "readonly"
    );

    const request = transaction
      .objectStore(PHOTO_STORE_NAME)
      .get(PHOTO_KEY);

    request.onsuccess = () => {
      const result = request.result || null;
      db.close();
      resolve(result);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
};

// Delete saved photo
const deleteSavedPhoto = async () => {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      PHOTO_STORE_NAME,
      "readwrite"
    );

    transaction.objectStore(PHOTO_STORE_NAME).delete(PHOTO_KEY);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

// --------------------------------------------------
// IMAGE COMPRESSION
// --------------------------------------------------

const compressImage = async (file) => {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image.");
  }

  if (file.size <= 4.8 * 1024 * 1024) {
    return file;
  }

  if (typeof createImageBitmap !== "function") {
    throw new Error("Browser image compression is unavailable.");
  }

  let bitmap;

  try {
    bitmap = await createImageBitmap(file);

    let maxDimension = 1920;
    let quality = 0.86;
    let result = null;

    for (let attempt = 0; attempt < 12; attempt++) {
      const scale = Math.min(
        1,
        maxDimension / Math.max(bitmap.width, bitmap.height)
      );

      const width = Math.max(
        1,
        Math.round(bitmap.width * scale)
      );

      const height = Math.max(
        1,
        Math.round(bitmap.height * scale)
      );

      const canvas = document.createElement("canvas");

      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to process photo.");
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);

      context.drawImage(
        bitmap,
        0,
        0,
        width,
        height
      );

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (output) => {
            if (output) {
              resolve(output);
            } else {
              reject(new Error("Photo compression failed."));
            }
          },
          "image/jpeg",
          quality
        );
      });

      result = blob;

      if (blob.size <= 4.5 * 1024 * 1024) {
        break;
      }

      if (quality > 0.65) {
        quality -= 0.08;
      } else {
        maxDimension = Math.max(
          640,
          Math.round(maxDimension * 0.8)
        );

        quality = 0.82;
      }
    }

    if (!result || result.size > 4.8 * 1024 * 1024) {
      throw new Error("Unable to reduce photo size.");
    }

    return new File(
      [result],
      `lost-item-${Date.now()}.jpg`,
      {
        type: "image/jpeg",
        lastModified: Date.now(),
      }
    );

  } finally {
    if (bitmap) {
      bitmap.close();
    }
  }
};

// --------------------------------------------------
// REPORT LOST COMPONENT
// --------------------------------------------------

function ReportLost() {
  const navigate = useNavigate();

  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const previewUrlRef = useRef("");
  const mountedRef = useRef(true);
  const imageRequestRef = useRef(0);

  const [formData, setFormData] = useState(getInitialFormData);

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [restoringPhoto, setRestoringPhoto] = useState(true);

  // --------------------------------------------------
  // SAVE FORM DETAILS AUTOMATICALLY
  // --------------------------------------------------

  useEffect(() => {
    try {
      localStorage.setItem(
        FORM_STORAGE_KEY,
        JSON.stringify(formData)
      );
    } catch (error) {
      console.error("Unable to save form details:", error);
    }
  }, [formData]);

  // --------------------------------------------------
  // CREATE PHOTO PREVIEW
  // --------------------------------------------------

  const createPreview = (file) => {
    const newUrl = URL.createObjectURL(file);

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    previewUrlRef.current = newUrl;
    setPreviewUrl(newUrl);
  };

  // --------------------------------------------------
  // RESTORE SAVED PHOTO
  // --------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    let cancelled = false;

    const restorePhoto = async () => {
      try {
        const savedPhoto = await getSavedPhoto();

        if (
          cancelled ||
          !mountedRef.current ||
          !savedPhoto
        ) {
          return;
        }

        const restoredUrl = URL.createObjectURL(savedPhoto);

        previewUrlRef.current = restoredUrl;

        setImageFile(savedPhoto);
        setPreviewUrl(restoredUrl);

      } catch (error) {
        console.error("Unable to restore photo:", error);

      } finally {
        if (!cancelled && mountedRef.current) {
          setRestoringPhoto(false);
        }
      }
    };

    restorePhoto();

    return () => {
      cancelled = true;
      mountedRef.current = false;

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  // --------------------------------------------------
  // DATE RESTRICTION
  // --------------------------------------------------

  const today = new Date();

  const maxDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  // --------------------------------------------------
  // HANDLE INPUT CHANGES
  // --------------------------------------------------

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Contact-sharing permission
  const handleContactConsent = (event) => {
    setFormData((previous) => ({
      ...previous,
      shareContact: event.target.checked,
    }));
  };

  // --------------------------------------------------
  // HANDLE PHOTO SELECTION
  // --------------------------------------------------

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const isImage =
      file.type.startsWith("image/") ||
      /\.(jpg|jpeg|png|webp|heic|heif|avif|tiff|gif|bmp)$/i.test(
        file.name
      );

    if (!isImage) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Please choose a photo smaller than 50 MB.");
      return;
    }

    const requestId = ++imageRequestRef.current;

    setError("");
    setProcessingImage(true);

    setImageFile(file);
    createPreview(file);

    try {
      await savePhoto(file);

      if (
        !mountedRef.current ||
        requestId !== imageRequestRef.current
      ) {
        return;
      }

      let finalFile = file;

      try {
        finalFile = await compressImage(file);
      } catch (compressionError) {
        console.warn(
          "Keeping original photo:",
          compressionError
        );

        finalFile = file;
      }

      if (
        !mountedRef.current ||
        requestId !== imageRequestRef.current
      ) {
        return;
      }

      if (finalFile !== file) {
        await savePhoto(finalFile);
      }

      if (
        !mountedRef.current ||
        requestId !== imageRequestRef.current
      ) {
        return;
      }

      setImageFile(finalFile);

      if (finalFile !== file) {
        createPreview(finalFile);
      }

    } catch (err) {
      console.error("Photo processing error:", err);

      if (
        mountedRef.current &&
        requestId === imageRequestRef.current
      ) {
        setError(
          "Your photo is selected, but could not be saved for recovery. You can still submit it while this page remains open."
        );
      }

    } finally {
      if (
        mountedRef.current &&
        requestId === imageRequestRef.current
      ) {
        setProcessingImage(false);
      }
    }
  };

  // --------------------------------------------------
  // REMOVE SELECTED PHOTO
  // --------------------------------------------------

  const removeImage = async () => {
    // Invalidate any ongoing compression task
    imageRequestRef.current += 1;

    setProcessingImage(false);
    setImageFile(null);
    setPreviewUrl("");
    setError("");

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    if (cameraRef.current) {
      cameraRef.current.value = "";
    }

    if (galleryRef.current) {
      galleryRef.current.value = "";
    }

    try {
      await deleteSavedPhoto();
    } catch (err) {
      console.error("Unable to delete saved photo:", err);
    }
  };

  // --------------------------------------------------
  // SUBMIT LOST ITEM REPORT
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.category ||
      !formData.location.trim() ||
      !formData.date
    ) {
      setError("Please complete all required fields.");
      return;
    }

    // Validate phone number
    const phone = (formData.contactPhone || "").trim();

    const normalizedPhone = phone.replace(/[\s()-]/g, "");

    if (
      phone &&
      !/^\+?[1-9]\d{9,14}$/.test(normalizedPhone)
    ) {
      setError(
        "Please enter a valid phone number with country code."
      );
      return;
    }

    if (formData.shareContact && !phone) {
      setError(
        "Please enter your phone number before sharing it."
      );
      return;
    }

    if (restoringPhoto) {
      setError("Please wait while your saved photo is restored.");
      return;
    }

    if (processingImage) {
      setError("Please wait until your photo is ready.");
      return;
    }

    if (imageFile && imageFile.size > MAX_FILE_SIZE) {
      setError("Please choose a photo smaller than 50 MB.");
      return;
    }

    try {
      setLoading(true);

      const uploadData = new FormData();

      uploadData.append("title", formData.title.trim());
      uploadData.append("description", formData.description.trim());
      uploadData.append("category", formData.category);
      uploadData.append("location", formData.location.trim());
      uploadData.append("date", formData.date);
      uploadData.append("type", "lost");

      // Contact information
      uploadData.append("contactPhone", normalizedPhone);

      uploadData.append(
        "shareContact",
        String(formData.shareContact)
      );

      // Optional image
      if (imageFile) {
        uploadData.append("image", imageFile);
      }

      await API.post("/items", uploadData);

      // Clear saved form after successful submission
      localStorage.removeItem(FORM_STORAGE_KEY);

      try {
        await deleteSavedPhoto();
      } catch (photoError) {
        console.error("Photo cleanup error:", photoError);
      }

      alert("Lost item reported successfully!");

      navigate("/");

    } catch (err) {
      console.error("Report Lost Error:", err);

      if (err.response?.status === 401) {
        setError("Please log in before reporting an item.");
      } else {
        setError(
          err.response?.data?.message ||
          "Unable to report lost item. Please log in and try again."
        );
      }

    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="rl-page">
      <div className="rl-container">

        <Link to="/" className="rl-back">
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="rl-card">

          {/* PAGE HEADER */}
          <div className="rl-header">

            <div className="rl-header-icon">
              <Package size={30} />
            </div>

            <span className="rl-eyebrow">
              LET'S HELP YOU FIND IT
            </span>

            <h1>Report a Lost Item</h1>

            <p>
              Lost something? Share its details and help
              the community find your belongings.
            </p>

          </div>

          <form onSubmit={handleSubmit}>

            {/* SECTION 01 - ITEM INFORMATION */}
            <div className="rl-section">

              <div className="rl-section-heading">
                <span className="rl-section-number">01</span>

                <div>
                  <h2>Item Information</h2>
                  <p>Tell us about the item you lost.</p>
                </div>
              </div>

              <div className="rl-field">
                <label htmlFor="rl-title">
                  Item Name *
                </label>

                <input
                  id="rl-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Samsung mobile phone"
                  maxLength={100}
                  required
                />
              </div>

              <div className="rl-field">
                <label htmlFor="rl-description">
                  <FileText size={16} />
                  Item Description *
                </label>

                <textarea
                  id="rl-description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe its colour, brand, identifying features and other details..."
                  rows={4}
                  maxLength={1000}
                  required
                />

                <span className="rl-hint">
                  {formData.description.length}/1000 characters
                </span>
              </div>

              <div className="rl-field">
                <label htmlFor="rl-category">
                  Category *
                </label>

                <select
                  id="rl-category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a category</option>

                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div className="rl-divider" />

            {/* SECTION 02 - ITEM PHOTOGRAPH */}
            <div className="rl-section">

              <div className="rl-section-heading">
                <span className="rl-section-number">02</span>

                <div>
                  <h2>Item Photograph</h2>

                  <p>
                    Upload a reference photo if you have one.
                    This is optional.
                  </p>
                </div>
              </div>

              <div
                className={`rl-upload-area ${
                  previewUrl ? "has-image" : ""
                }`}
              >

                {processingImage ? (
                  <div className="rl-upload-icon">
                    <LoaderCircle size={30} className="rl-spin" />
                    <h3>Saving your photo...</h3>
                    <p>Please wait a moment.</p>
                  </div>

                ) : previewUrl ? (
                  <>

                    <img
                      src={previewUrl}
                      alt="Lost item preview"
                      className="rl-preview"
                    />

                    <div className="rl-preview-info">

                      <div>
                        <strong>Photo ready</strong>

                        <span>{imageFile?.name}</span>

                        <span>
                          Your photo is saved for recovery.
                        </span>
                      </div>

                      <button
                        type="button"
                        className="rl-remove"
                        onClick={removeImage}
                        aria-label="Remove photo"
                        disabled={loading}
                      >
                        <X size={18} />
                      </button>

                    </div>

                  </>

                ) : restoringPhoto ? (
                  <div className="rl-upload-icon">
                    <LoaderCircle size={30} className="rl-spin" />
                    <h3>Checking saved photo...</h3>
                    <p>Please wait a moment.</p>
                  </div>

                ) : (
                  <>

                    <div className="rl-upload-icon">
                      <ImagePlus size={30} />
                    </div>

                    <h3>Add a reference photo (Optional)</h3>

                    <p>
                      Choose a picture of the item
                      to help identify it.
                    </p>

                    <div className="rl-upload-actions">

                      <button
                        type="button"
                        className="rl-camera-btn"
                        onClick={() => cameraRef.current?.click()}
                        disabled={loading}
                      >
                        <Camera size={17} />
                        Take Photo
                      </button>

                      <button
                        type="button"
                        className="rl-gallery-btn"
                        onClick={() => galleryRef.current?.click()}
                        disabled={loading}
                      >
                        <Upload size={17} />
                        Upload Photo
                      </button>

                    </div>

                    <span className="rl-hint">
                      Automatic photo optimization
                    </span>

                  </>
                )}

              </div>

              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
                hidden
              />

              <input
                ref={galleryRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                hidden
              />

              {previewUrl && !processingImage && (
                <button
                  type="button"
                  className="rl-change-photo"
                  onClick={() => galleryRef.current?.click()}
                  disabled={loading}
                >
                  <ImagePlus size={16} />
                  Choose another photo
                </button>
              )}

            </div>

            <div className="rl-divider" />

            {/* SECTION 03 - CONTACT INFORMATION */}
            <div className="rl-section">

              <div className="rl-section-heading">
                <span className="rl-section-number">03</span>

                <div>
                  <h2>Contact Information</h2>

                  <p>
                    Let people contact you if they find your item.
                  </p>
                </div>
              </div>

              <div className="rl-field">

                <label htmlFor="rl-contactPhone">
                  <Phone size={16} />
                  Contact Phone Number
                </label>

                <input
                  id="rl-contactPhone"
                  type="tel"
                  name="contactPhone"
                  value={formData.contactPhone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  maxLength={16}
                  autoComplete="tel"
                />

                <span className="rl-hint">
                  Include your country code, for example +91.
                </span>

              </div>

              <label className="rl-contact-consent">

                <input
                  type="checkbox"
                  name="shareContact"
                  checked={Boolean(formData.shareContact)}
                  onChange={handleContactConsent}
                />

                <span>
                  I agree to share my phone number publicly
                  with people viewing this lost item.
                </span>

              </label>

              <p className="rl-hint">
                If you don't agree, your phone number will remain private.
              </p>

            </div>

            <div className="rl-divider" />

            {/* SECTION 04 - WHERE AND WHEN */}
            <div className="rl-section">

              <div className="rl-section-heading">
                <span className="rl-section-number">04</span>

                <div>
                  <h2>Where and When?</h2>
                  <p>Tell us when and where you lost it.</p>
                </div>
              </div>

              <div className="rl-field">

                <label htmlFor="rl-location">
                  <MapPin size={16} />
                  Lost Location *
                </label>

                <input
                  id="rl-location"
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. Madurai Bus Stand"
                  maxLength={200}
                  required
                />

              </div>

              <div className="rl-field">

                <label htmlFor="rl-date">
                  <Calendar size={16} />
                  Lost Date *
                </label>

                <input
                  id="rl-date"
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  max={maxDate}
                  required
                />

              </div>

            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div className="rl-error">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {/* SUBMIT AREA */}
            <div className="rl-submit-area">

              <button
                type="submit"
                className="rl-submit"
                disabled={
                  loading ||
                  processingImage ||
                  restoringPhoto
                }
              >
                {processingImage
                  ? "Saving Photo..."
                  : loading
                    ? "Submitting..."
                    : "Submit Lost Item"}
              </button>

              <p>
                <ShieldCheck size={15} />
                Your information helps reunite you with your item.
              </p>

            </div>

          </form>

        </div>

        <div className="rl-footer">
          <CheckCircle size={17} />

          We're here to help you find your belongings!

          <Link to="/find-items">
            Browse Found Items
          </Link>
        </div>

      </div>
    </div>
  );
}

export default ReportLost;
```