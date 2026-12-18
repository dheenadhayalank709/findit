```jsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  FileText,
  ImagePlus,
  Camera,
  Upload,
  MapPin,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
  X,
  LoaderCircle,
  Phone,
} from "lucide-react";

import API from "../Services/api";
import "./ReportFound.css";

const categories = [
  "Electronics",
  "Wallets",
  "Keys",
  "Bags",
  "Documents",
  "Accessories",
  "Others",
];

const STORAGE_KEY = "finditReportFoundForm";
const MAX_FILE_SIZE = 50 * 1024 * 1024;

const PHOTO_DB_NAME = "FindItPhotoStorage";
const PHOTO_STORE_NAME = "photos";
const PHOTO_KEY = "reportFoundPhoto";

const emptyForm = {
  title: "",
  description: "",
  category: "",
  location: "",
  date: "",
  contactPhone: "",
  shareContact: false,
};

// --------------------------------------------------
// INDEXEDDB PHOTO STORAGE
// --------------------------------------------------

function openPhotoDB() {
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
}

// Save photo in IndexedDB
async function savePhoto(file) {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      PHOTO_STORE_NAME,
      "readwrite"
    );

    transaction.objectStore(PHOTO_STORE_NAME).put(
      {
        blob: file,
        name: file.name,
        type: file.type || "image/jpeg",
        lastModified: file.lastModified || Date.now(),
      },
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
}

// Restore saved photo
async function loadSavedPhoto() {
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
      const saved = request.result;
      db.close();

      if (!saved) {
        resolve(null);
        return;
      }

      resolve(
        new File(
          [saved.blob],
          saved.name || `findit-photo-${Date.now()}.jpg`,
          {
            type: saved.type || "image/jpeg",
            lastModified: saved.lastModified || Date.now(),
          }
        )
      );
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

// Delete saved photo
async function deleteSavedPhoto() {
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
}

// --------------------------------------------------
// IMAGE COMPRESSION
// --------------------------------------------------

async function compressImage(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image.");
  }

  if (file.size <= 4.8 * 1024 * 1024) {
    return file;
  }

  if (typeof createImageBitmap !== "function") {
    throw new Error("Browser compression is unavailable.");
  }

  const bitmap = await createImageBitmap(file);

  try {
    const maxDimension = 1920;

    let scale = Math.min(
      1,
      maxDimension / Math.max(bitmap.width, bitmap.height)
    );

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not process this photo.");
    }

    let blob = null;

    for (let attempt = 0; attempt < 8; attempt++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));

      context.clearRect(0, 0, canvas.width, canvas.height);

      context.drawImage(
        bitmap,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const quality = Math.max(0.35, 0.85 - attempt * 0.07);

      blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", quality);
      });

      if (blob && blob.size <= 4.8 * 1024 * 1024) {
        break;
      }

      scale *= 0.8;
    }

    if (!blob || blob.size > 4.8 * 1024 * 1024) {
      throw new Error("Compression could not reduce the photo size.");
    }

    return new File(
      [blob],
      `findit-photo-${Date.now()}.jpg`,
      {
        type: "image/jpeg",
        lastModified: Date.now(),
      }
    );
  } finally {
    bitmap.close();
  }
}

// --------------------------------------------------
// REPORT FOUND COMPONENT
// --------------------------------------------------

function ReportFound() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);

      return saved
        ? { ...emptyForm, ...JSON.parse(saved) }
        : { ...emptyForm };
    } catch {
      return { ...emptyForm };
    }
  });

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [restoringPhoto, setRestoringPhoto] = useState(true);

  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const previewUrlRef = useRef("");
  const mountedRef = useRef(true);
  const imageRequestRef = useRef(0);

  // --------------------------------------------------
  // SAVE FORM DATA
  // --------------------------------------------------

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(formData)
      );
    } catch (err) {
      console.warn("Unable to save form details:", err);
    }
  }, [formData]);

  // --------------------------------------------------
  // IMAGE PREVIEW
  // --------------------------------------------------

  const updatePreview = (file) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const newUrl = URL.createObjectURL(file);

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
        const savedFile = await loadSavedPhoto();

        if (
          cancelled ||
          !mountedRef.current ||
          !savedFile
        ) {
          return;
        }

        setImageFile(savedFile);
        updatePreview(savedFile);

      } catch (err) {
        console.error("Could not restore saved photo:", err);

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
  // FORM INPUT HANDLING
  // --------------------------------------------------

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleContactConsent = (event) => {
    setFormData((previous) => ({
      ...previous,
      shareContact: event.target.checked,
    }));
  };

  // --------------------------------------------------
  // HANDLE IMAGE SELECTION
  // --------------------------------------------------

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("This photo exceeds the 50 MB upload limit.");
      return;
    }

    const requestId = ++imageRequestRef.current;

    setError("");

    updatePreview(file);
    setImageFile(file);
    setProcessingImage(true);

    try {
      await savePhoto(file);

      if (
        !mountedRef.current ||
        requestId !== imageRequestRef.current
      ) {
        return;
      }

      const optimizedFile = await compressImage(file);

      if (
        !mountedRef.current ||
        requestId !== imageRequestRef.current
      ) {
        return;
      }

      setImageFile(optimizedFile);

      await savePhoto(optimizedFile);

    } catch (err) {
      console.error("Photo processing error:", err);

      if (
        mountedRef.current &&
        requestId === imageRequestRef.current
      ) {
        setError(
          "Photo optimization failed. The original photo will be used."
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
  // REMOVE PHOTO
  // --------------------------------------------------

  const removePhoto = async () => {
    // Cancel any ongoing image processing result
    imageRequestRef.current += 1;

    setProcessingImage(false);

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    setImageFile(null);
    setPreviewUrl("");
    setError("");

    if (cameraRef.current) {
      cameraRef.current.value = "";
    }

    if (galleryRef.current) {
      galleryRef.current.value = "";
    }

    try {
      await deleteSavedPhoto();
    } catch (err) {
      console.error("Could not delete saved photo:", err);
    }
  };

  // --------------------------------------------------
  // SUBMIT FOUND ITEM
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
      setError("This photo exceeds the 50 MB upload limit.");
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("description", formData.description.trim());
      data.append("category", formData.category);
      data.append("type", "found");
      data.append("location", formData.location.trim());
      data.append("date", formData.date);
      data.append("contactPhone", normalizedPhone);
      data.append("shareContact", String(formData.shareContact));

      if (imageFile) {
        data.append("image", imageFile);
      }

      const response = await API.post("/items", data);

      console.log("Item submitted:", response.data);

      sessionStorage.removeItem(STORAGE_KEY);

      try {
        await deleteSavedPhoto();
      } catch (err) {
        console.warn("Could not clear local photo backup:", err);
      }

      navigate("/find-items");

    } catch (err) {
      console.error("Submit error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to submit your report. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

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
  // UI
  // --------------------------------------------------

  return (
    <div className="found-page">
      <div className="found-container">

        {/* BACK BUTTON */}
        <button
          type="button"
          className="found-back-button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        {/* PAGE HEADER */}
        <header className="found-header">
          <div className="found-header-icon">
            <Package size={32} />
          </div>

          <h1>Report a Found Item</h1>

          <p>
            Help someone get their lost belongings back.
            Share the details of the item you found.
          </p>
        </header>

        <form
          className="found-form-card"
          onSubmit={handleSubmit}
        >

          {/* SECTION 01 - ITEM INFORMATION */}
          <section className="found-section">

            <div className="found-section-heading">
              <div className="found-section-icon">
                <FileText size={21} />
              </div>

              <div>
                <h2>Item Information</h2>
                <p>Tell us about the item you found.</p>
              </div>
            </div>

            <div className="found-field">
              <label htmlFor="found-title">
                Item Name <span>*</span>
              </label>

              <input
                id="found-title"
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Example: Brown Rose Wallet"
                required
              />
            </div>

            <div className="found-field">
              <label htmlFor="found-description">
                Description <span>*</span>
              </label>

              <textarea
                id="found-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the item, its colour, brand and other identifying details..."
                rows="4"
                required
              />
            </div>

            <div className="found-field">
              <label htmlFor="found-category">
                Category <span>*</span>
              </label>

              <select
                id="found-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="">Select a category</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

          </section>

          <div className="found-divider" />

          {/* SECTION 02 - PHOTO */}
          <section className="found-section">

            <div className="found-section-heading">
              <div className="found-section-icon">
                <ImagePlus size={21} />
              </div>

              <div>
                <h2>Item Photograph</h2>
                <p>
                  Add a clear photo if available. Photograph is optional.
                </p>
              </div>
            </div>

            <div className="found-upload-area">

              {previewUrl ? (
                <div className="found-preview">

                  <img
                    src={previewUrl}
                    alt="Selected found item"
                  />

                  <button
                    type="button"
                    className="found-remove-photo"
                    onClick={removePhoto}
                    aria-label="Remove photo"
                  >
                    <X size={19} />
                  </button>

                  <div className="found-photo-success">
                    <CheckCircle2 size={17} />
                    Photo selected
                  </div>

                </div>
              ) : (
                <div className="found-upload-placeholder">

                  <div className="found-upload-icon">
                    {processingImage || restoringPhoto ? (
                      <LoaderCircle
                        className="found-spin"
                        size={34}
                      />
                    ) : (
                      <ImagePlus size={34} />
                    )}
                  </div>

                  <strong>
                    {restoringPhoto
                      ? "Checking saved photo..."
                      : processingImage
                        ? "Preparing your photo..."
                        : "Add an item photo (Optional)"}
                  </strong>

                  <span>
                    Take a new photo or choose one from your gallery.
                  </span>

                </div>
              )}

              <div className="found-upload-buttons">

                <button
                  type="button"
                  className="found-camera-button"
                  onClick={() => cameraRef.current?.click()}
                  disabled={
                    processingImage ||
                    restoringPhoto ||
                    loading
                  }
                >
                  <Camera size={19} />
                  Take Photo
                </button>

                <button
                  type="button"
                  className="found-gallery-button"
                  onClick={() => galleryRef.current?.click()}
                  disabled={
                    processingImage ||
                    restoringPhoto ||
                    loading
                  }
                >
                  <Upload size={19} />
                  Upload Photo
                </button>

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

              <p className="found-upload-note">
                Your photo is optimized automatically when possible.
                Photos must be under 50 MB.
              </p>

            </div>

          </section>

          <div className="found-divider" />

          {/* SECTION 03 - CONTACT INFORMATION */}
          <section className="found-section">

            <div className="found-section-heading">
              <div className="found-section-icon">
                <Phone size={21} />
              </div>

              <div>
                <h2>Contact Information</h2>
                <p>
                  Allow the item's owner to contact you if needed.
                </p>
              </div>
            </div>

            <div className="found-field">
              <label htmlFor="found-contactPhone">
                Contact Phone Number
              </label>

              <input
                id="found-contactPhone"
                type="tel"
                name="contactPhone"
                value={formData.contactPhone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                maxLength={16}
                autoComplete="tel"
              />

              <span className="found-upload-note">
                Include your country code, for example +91.
              </span>
            </div>

            <label className="found-contact-consent">

              <input
                type="checkbox"
                name="shareContact"
                checked={Boolean(formData.shareContact)}
                onChange={handleContactConsent}
              />

              <span>
                I agree to share my phone number publicly with
                people viewing this found item.
              </span>

            </label>

            <p className="found-contact-hint">
              If you don't agree, your phone number will remain private.
            </p>

          </section>

          <div className="found-divider" />

          {/* SECTION 04 - LOCATION AND DATE */}
          <section className="found-section">

            <div className="found-section-heading">
              <div className="found-section-icon">
                <MapPin size={21} />
              </div>

              <div>
                <h2>Location and Date</h2>
                <p>Where and when did you find it?</p>
              </div>
            </div>

            <div className="found-field">
              <label htmlFor="found-location">
                Found Location <span>*</span>
              </label>

              <div className="found-input-with-icon">
                <MapPin size={19} />

                <input
                  id="found-location"
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Where did you find this item?"
                  required
                />
              </div>
            </div>

            <div className="found-field">
              <label htmlFor="found-date">
                Date Found <span>*</span>
              </label>

              <div className="found-input-with-icon">
                <CalendarDays size={19} />

                <input
                  id="found-date"
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  max={maxDate}
                  required
                />
              </div>
            </div>

          </section>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="found-error">
              {error}
            </div>
          )}

          {/* PRIVACY NOTE */}
          <div className="found-privacy-note">
            <ShieldCheck size={20} />

            <span>
              Your report helps reunite lost items with their owners.
            </span>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            className="found-submit-button"
            disabled={
              loading ||
              processingImage ||
              restoringPhoto
            }
          >
            {loading ? (
              <>
                <LoaderCircle
                  className="found-spin"
                  size={20}
                />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 size={20} />
                Submit Found Item
              </>
            )}
          </button>

        </form>

        <p className="found-footer">
          FindIt · Helping lost belongings find their way home.
        </p>

      </div>
    </div>
  );
}

export default ReportFound;
```