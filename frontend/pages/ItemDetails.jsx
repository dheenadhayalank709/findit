```jsx
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Package,
  Phone,
  MessageCircle,
  ShieldCheck,
  Image as ImageIcon,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import API from "../Services/api";

function ItemDetails() {
  const { id } = useParams();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchItem = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get(`/items/${id}`);

        if (!cancelled) {
          setItem(response.data.item || response.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            "Unable to load item details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchItem();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Build the correct image URL
  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return "";

    if (imageUrl.startsWith("http")) {
      return imageUrl;
    }

    const baseURL = API.defaults.baseURL || "http://localhost:5000/api";
    const serverURL = baseURL.replace(/\/api\/?$/, "");

    return `${serverURL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
  };

  // Contact information is public only with permission
  const contactPhone = (item?.contactPhone || "").trim();

  const normalizedPhone = contactPhone.replace(/[\s()-]/g, "");

  const canContact =
    item?.shareContact === true &&
    /^\+?[1-9]\d{9,14}$/.test(normalizedPhone);

  const phoneLink = `tel:${normalizedPhone}`;

  // WhatsApp requires an international number with country code
  const whatsappNumber = normalizedPhone.replace(/^\+/, "");

  const whatsappLink = `https://wa.me/${whatsappNumber}`;

  if (loading) {
    return (
      <div style={styles.centerMessage}>
        <LoaderCircle className="item-details-spin" size={30} />
        <p>Loading item details...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div style={styles.centerMessage}>
        <AlertCircle size={35} color="#dc2626" />

        <h2>{error || "Item not found"}</h2>

        <Link to="/find-items" style={styles.backLink}>
          <ArrowLeft size={17} />
          Back to Find Items
        </Link>
      </div>
    );
  }

  const imageUrl = getImageUrl(item.imageUrl);

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <Link to="/find-items" style={styles.backLink}>
          <ArrowLeft size={18} />
          Back to Find Items
        </Link>

        <div style={styles.card}>

          {imageUrl ? (
            <img
              src={imageUrl}
              alt={item.title || "Reported item"}
              style={styles.image}
            />
          ) : (
            <div style={styles.noImage}>
              <ImageIcon size={55} color="#94a3b8" />
              <p>No photo available</p>
            </div>
          )}

          <div style={styles.content}>

            <div style={styles.badges}>
              <span style={styles.typeBadge}>
                {item.type === "lost" ? "Lost Item" : "Found Item"}
              </span>

              <span style={styles.statusBadge}>
                {item.status || "active"}
              </span>
            </div>

            <h1 style={styles.title}>
              {item.title || "Item Details"}
            </h1>

            <p style={styles.description}>
              {item.description || "No description available."}
            </p>

            <div style={styles.detailRow}>
              <Package size={19} color="#2563eb" />
              <span>
                <strong>Category:</strong>{" "}
                {item.category || "Not available"}
              </span>
            </div>

            <div style={styles.detailRow}>
              <MapPin size={19} color="#2563eb" />
              <span>
                <strong>Location:</strong>{" "}
                {item.location || "Not available"}
              </span>
            </div>

            <div style={styles.detailRow}>
              <Calendar size={19} color="#2563eb" />
              <span>
                <strong>Reported Date:</strong>{" "}
                {item.date
                  ? new Date(item.date).toLocaleDateString()
                  : item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString()
                    : "Not available"}
              </span>
            </div>

            <div style={styles.divider} />

            {/* Contact Information */}

            <div style={styles.contactSection}>
              <h2>Contact Person</h2>

              {canContact ? (
                <>
                  <div style={styles.permissionNote}>
                    <ShieldCheck size={19} color="#15803d" />
                    <span>
                      The person who submitted this report has allowed
                      contact sharing.
                    </span>
                  </div>

                  <div style={styles.contactButtons}>

                    <a
                      href={phoneLink}
                      style={styles.callButton}
                    >
                      <Phone size={19} />
                      Call
                    </a>

                    <a
                      href={whatsappLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={styles.whatsappButton}
                    >
                      <MessageCircle size={19} />
                      WhatsApp
                    </a>

                  </div>
                </>
              ) : (
                <div style={styles.privateNote}>
                  <ShieldCheck size={20} color="#64748b" />
                  <span>
                    Contact details have not been shared by the person
                    who submitted this report.
                  </span>
                </div>
              )}
            </div>

          </div>
        </div>

        <p style={styles.footer}>
          FindIt - Helping lost items find their owners.
        </p>

      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "35px 18px",
    background: "#f3f6fc",
    fontFamily: "Arial, Helvetica, sans-serif",
    color: "#172554",
  },

  container: {
    maxWidth: "850px",
    margin: "0 auto",
  },

  centerMessage: {
    minHeight: "70vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "15px",
    textAlign: "center",
    fontFamily: "Arial, sans-serif",
  },

  backLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "22px",
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: "600",
  },

  card: {
    overflow: "hidden",
    background: "#ffffff",
    border: "1px solid #e5eaf3",
    borderRadius: "18px",
    boxShadow: "0 12px 35px rgba(30,64,120,0.07)",
  },

  image: {
    display: "block",
    width: "100%",
    maxHeight: "420px",
    objectFit: "contain",
    background: "#f8fafc",
  },

  noImage: {
    minHeight: "220px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    background: "#f8fafc",
    color: "#64748b",
  },

  content: {
    padding: "30px",
  },

  badges: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "15px",
  },

  typeBadge: {
    padding: "7px 13px",
    borderRadius: "20px",
    background: "#eaf1ff",
    color: "#2563eb",
    fontSize: "13px",
    fontWeight: "700",
  },

  statusBadge: {
    padding: "7px 13px",
    borderRadius: "20px",
    background: "#dcfce7",
    color: "#15803d",
    fontSize: "13px",
    fontWeight: "700",
  },

  title: {
    margin: "0 0 15px",
    fontSize: "28px",
    color: "#172554",
  },

  description: {
    marginBottom: "25px",
    color: "#64748b",
    fontSize: "15px",
    lineHeight: "1.7",
  },

  detailRow: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "17px",
    color: "#475569",
    fontSize: "14px",
  },

  divider: {
    height: "1px",
    margin: "28px 0",
    background: "#e5eaf3",
  },

  contactSection: {
    padding: "20px",
    borderRadius: "13px",
    background: "#f8faff",
    border: "1px solid #e2e8f0",
  },

  permissionNote: {
    display: "flex",
    alignItems: "flex-start",
    gap: "9px",
    marginTop: "14px",
    color: "#15803d",
    fontSize: "13px",
    lineHeight: "1.6",
  },

  privateNote: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    marginTop: "14px",
    color: "#64748b",
    fontSize: "13px",
    lineHeight: "1.6",
  },

  contactButtons: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "20px",
  },

  callButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "9px",
    padding: "12px 22px",
    borderRadius: "9px",
    background: "#2563eb",
    color: "#ffffff",
    textDecoration: "none",
    fontWeight: "700",
  },

  whatsappButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "9px",
    padding: "12px 22px",
    borderRadius: "9px",
    background: "#16a34a",
    color: "#ffffff",
    textDecoration: "none",
    fontWeight: "700",
  },

  footer: {
    marginTop: "25px",
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "12px",
  },
};

export default ItemDetails;
```