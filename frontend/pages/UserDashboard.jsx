
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../Services/api";
import "./UserDashboard.css";

const API_BASE_URL = import.meta.env.VITE_API_URL;

// Convert image path into a complete URL
function getItemImageUrl(imageUrl) {
    if (!imageUrl) return "";

    if (/^https?:\/\//i.test(imageUrl)) {
        return imageUrl;
    }

    try {
        return new URL(imageUrl, API_BASE_URL).href;
    } catch {
        return "";
    }
}

function UserDashboard() {
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});

    // Image editing states
    const [editImage, setEditImage] = useState(null);
    const [editImagePreview, setEditImagePreview] = useState("");

    // Check login and user role
    useEffect(() => {
        const token = localStorage.getItem("token");
        const savedUser = localStorage.getItem("user");

        if (!token || !savedUser) {
            navigate("/login");
            return;
        }

        try {
            const parsedUser = JSON.parse(savedUser);

            if (parsedUser.role === "admin") {
                navigate("/admin");
                return;
            }

            setUser(parsedUser);
        } catch {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            navigate("/login");
        }
    }, [navigate]);

    // Fetch user's reports
    const fetchMyItems = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/items/my/reports");

            setItems(response.data.items || []);
        } catch (err) {
            console.error("Fetch reports error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load your reported items."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchMyItems();
        }
    }, [user]);

    // Logout
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
    };

    // Start editing an item
    const startEditing = (item) => {
        setEditingId(item._id);

        setEditForm({
            title: item.title || "",
            description: item.description || "",
            category: item.category || "",
            location: item.location || "",
            date: item.date
                ? new Date(item.date).toISOString().split("T")[0]
                : "",
            contactPhone: item.contactPhone || "",
            shareContact: Boolean(item.shareContact),
        });

        setEditImage(null);

        setEditImagePreview(
            item.imageUrl ? getItemImageUrl(item.imageUrl) : ""
        );
    };

    // Handle normal form changes
    const handleEditChange = (e) => {
        const { name, value, type, checked } = e.target;

        setEditForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Handle image selection
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            alert("Image size must be less than 10 MB.");
            e.target.value = "";
            return;
        }

        setEditImage(file);

        setEditImagePreview(URL.createObjectURL(file));
    };

    // Cancel editing
    const cancelEditing = () => {
        setEditingId(null);
        setEditImage(null);
        setEditImagePreview("");
        setEditForm({});
    };

    // Save edited report
    const saveEdit = async (id) => {
        try {
            const formData = new FormData();

            formData.append("title", editForm.title);
            formData.append("description", editForm.description);
            formData.append("category", editForm.category);
            formData.append("location", editForm.location);
            formData.append("date", editForm.date);
            formData.append("contactPhone", editForm.contactPhone);
            formData.append(
                "shareContact",
                String(editForm.shareContact)
            );

            // Upload a replacement image only when selected
            if (editImage) {
                formData.append("image", editImage);
            }

            await API.put(`/items/${id}`, formData);

            alert("Item updated successfully!");

            cancelEditing();

            await fetchMyItems();

        } catch (err) {
            console.error("Update item error:", err);

            alert(
                err.response?.data?.message ||
                "Unable to update item."
            );
        }
    };

    // Delete report
    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this report?"
        );

        if (!confirmDelete) return;

        try {
            await API.delete(`/items/${id}`);

            alert("Item deleted successfully!");

            await fetchMyItems();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to delete item."
            );
        }
    };

    // Mark report as resolved
    const markResolved = async (id) => {
        const confirmResolve = window.confirm(
            "Are you sure you want to mark this item as resolved?"
        );

        if (!confirmResolve) return;

        try {
            await API.put(`/items/${id}`, {
                status: "resolved",
            });

            alert("Item marked as resolved!");

            await fetchMyItems();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update item status."
            );
        }
    };

    if (!user) return null;

    const firstName = user.name?.split(" ")[0] || "User";

    // Dashboard action cards
    const actions = [
        {
            icon: "⌕",
            title: "Report Lost Item",
            description:
                "Lost something? Create a report and let the community help you.",
            link: "/report-lost",
            button: "Report Lost",
            color: "blue"
        },
        {
            icon: "◇",
            title: "Report Found Item",
            description:
                "Found something? Help reunite it with its rightful owner.",
            link: "/report-found",
            button: "Report Found",
            color: "green"
        },
        {
            icon: "▦",
            title: "Find Items",
            description:
                "Explore reported lost and found belongings in your community.",
            link: "/find-items",
            button: "Browse Items",
            color: "purple"
        },
        {
            icon: "✧",
            title: "AI Matching",
            description:
                "Discover possible matches between lost and found reports.",
            link: "/ai-matches",
            button: "Explore Matches",
            color: "orange"
        }
    ];

    return (
        <div className="user-dashboard">

            {/* SIDEBAR */}
            <aside className="user-sidebar">

                <Link to="/" className="dashboard-logo">
                    <span className="logo-symbol">⌕</span>
                    Find<span>It</span>
                </Link>

                <div className="sidebar-section">
                    <p className="sidebar-heading">WORKSPACE</p>

                    <Link
                        to="/user-dashboard"
                        className="sidebar-link active"
                    >
                        <span>▦</span> Dashboard
                    </Link>

                    <Link to="/find-items" className="sidebar-link">
                        <span>⌕</span> Find Items
                    </Link>

                    <Link to="/report-lost" className="sidebar-link">
                        <span>＋</span> Report Lost
                    </Link>

                    <Link to="/report-found" className="sidebar-link">
                        <span>◇</span> Report Found
                    </Link>

                    <Link to="/ai-matches" className="sidebar-link">
                        <span>✧</span> AI Matching
                    </Link>
                </div>

                <div className="sidebar-bottom">

                    <div className="sidebar-help">
                        <div className="help-icon">?</div>
                        <strong>Need help?</strong>

                        <p>
                            FindIt is here to help you reconnect
                            with your belongings.
                        </p>

                        <Link to="/">Visit Homepage →</Link>
                    </div>

                    <button
                        className="sidebar-logout"
                        onClick={handleLogout}
                    >
                        ↪ &nbsp; Log Out
                    </button>

                </div>
            </aside>

            {/* MAIN DASHBOARD */}
            <main className="dashboard-main">

                {/* TOP BAR */}
                <header className="dashboard-topbar">

                    <div>
                        <p className="topbar-label">USER WORKSPACE</p>
                        <h2>Dashboard</h2>
                    </div>

                    <div className="topbar-profile">

                        <div className="profile-avatar">
                            {firstName.charAt(0).toUpperCase()}
                        </div>

                        <div className="profile-details">
                            <strong>{user.name}</strong>
                            <span>Member Account</span>
                        </div>

                    </div>
                </header>

                <div className="dashboard-content">

                    {/* WELCOME SECTION */}
                    <section className="welcome-banner">

                        <div className="welcome-text">

                            <span className="welcome-tag">
                                YOUR FINDIT ACCOUNT
                            </span>

                            <h1>Welcome back, {firstName}!</h1>

                            <p>
                                Your community is ready to help.
                                Report lost belongings, share found items,
                                and reconnect people with what matters.
                            </p>

                            <Link
                                to="/find-items"
                                className="welcome-button"
                            >
                                Explore Items <span>→</span>
                            </Link>

                        </div>

                        <div className="welcome-decoration">

                            <div className="decoration-circle">
                                <span>⌕</span>
                            </div>

                            <div className="decoration-card">
                                <span className="decoration-check">✓</span>
                                Helping people reconnect
                            </div>

                        </div>
                    </section>

                    {/* ACCOUNT OVERVIEW */}
                    <section className="account-panel">

                        <div>
                            <span className="section-eyebrow">
                                ACCOUNT OVERVIEW
                            </span>

                            <h2>Your Profile</h2>

                            <p>
                                Manage and view your account information.
                            </p>
                        </div>

                        <div className="account-info">

                            <div className="account-avatar">
                                {firstName.charAt(0).toUpperCase()}
                            </div>

                            <div>
                                <strong>{user.name}</strong>
                                <span>{user.email}</span>
                                <small>Regular User</small>
                            </div>

                        </div>
                    </section>

                    {/* DASHBOARD ACTIONS */}
                    <section className="actions-section">

                        <div className="section-header">

                            <div>
                                <span className="section-eyebrow">
                                    GET STARTED
                                </span>

                                <h2>What would you like to do?</h2>

                                <p>Choose an action to continue.</p>
                            </div>

                        </div>

                        <div className="action-grid">

                            {actions.map((action) => (
                                <article
                                    className="action-card"
                                    key={action.title}
                                >

                                    <div className={`action-icon ${action.color}`}>
                                        {action.icon}
                                    </div>

                                    <h3>{action.title}</h3>

                                    <p>{action.description}</p>

                                    <Link
                                        to={action.link}
                                        className="action-link"
                                    >
                                        {action.button}
                                        <span>→</span>
                                    </Link>

                                </article>
                            ))}

                        </div>
                    </section>

                    {/* MY REPORTED ITEMS */}
                    <section className="my-reports-section">

                        <div className="section-header">

                            <div>
                                <span className="section-eyebrow">
                                    ITEM MANAGEMENT
                                </span>

                                <h2>My Reported Items</h2>

                                <p>
                                    View and manage the items you have reported.
                                </p>
                            </div>

                            <button
                                className="refresh-reports"
                                onClick={fetchMyItems}
                                disabled={loading}
                            >
                                ↻ Refresh
                            </button>

                        </div>

                        {loading && (
                            <p>Loading your reports...</p>
                        )}

                        {error && (
                            <p className="reports-error">
                                {error}
                            </p>
                        )}

                        {!loading && !error && items.length === 0 && (
                            <div className="empty-reports">
                                <h3>No reports yet</h3>

                                <p>
                                    Your lost and found reports
                                    will appear here.
                                </p>
                            </div>
                        )}

                        {!loading && !error && (
                            <div className="my-reports-grid">

                                {items.map((item) => (

                                    <article
                                        className="my-report-card"
                                        key={item._id}
                                    >

                                        {/* EDIT REPORT FORM */}
                                        {editingId === item._id ? (

                                            <div className="report-edit-form">

                                                <h3>Edit Report</h3>

                                                {/* IMAGE UPLOAD */}
                                                <label>Item Image</label>

                                                <div className="edit-image-section">

                                                    {editImagePreview && (
                                                        <img
                                                            src={editImagePreview}
                                                            alt="Item preview"
                                                            className="edit-image-preview"
                                                        />
                                                    )}

                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleImageChange}
                                                    />

                                                    <small>
                                                        Select a new image to replace
                                                        the existing photo.
                                                        Maximum size: 10 MB.
                                                    </small>

                                                </div>

                                                <label>Title</label>

                                                <input
                                                    name="title"
                                                    value={editForm.title || ""}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Description</label>

                                                <textarea
                                                    name="description"
                                                    value={editForm.description || ""}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Category</label>

                                                <input
                                                    name="category"
                                                    value={editForm.category || ""}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Location</label>

                                                <input
                                                    name="location"
                                                    value={editForm.location || ""}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Date</label>

                                                <input
                                                    type="date"
                                                    name="date"
                                                    value={editForm.date || ""}
                                                    onChange={handleEditChange}
                                                />

                                                <label>
                                                    Contact Phone Number
                                                </label>

                                                <input
                                                    type="tel"
                                                    name="contactPhone"
                                                    value={editForm.contactPhone || ""}
                                                    onChange={handleEditChange}
                                                    placeholder="Enter your contact number"
                                                />

                                                <label className="contact-consent-label">

                                                    <input
                                                        type="checkbox"
                                                        name="shareContact"
                                                        checked={Boolean(editForm.shareContact)}
                                                        onChange={handleEditChange}
                                                    />

                                                    Allow others to see my contact number

                                                </label>

                                                {/* EDIT BUTTONS */}
                                                <div className="report-actions">

                                                    <button
                                                        type="button"
                                                        onClick={() => saveEdit(item._id)}
                                                        className="report-save"
                                                    >
                                                        Save Changes
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={cancelEditing}
                                                        className="report-cancel"
                                                    >
                                                        Cancel
                                                    </button>

                                                </div>

                                            </div>

                                        ) : (

                                            <>

                                                {/* UPLOADED ITEM PHOTO */}
                                                <div
                                                    style={{
                                                        width: "100%",
                                                        height: "190px",
                                                        overflow: "hidden",
                                                        borderRadius: "12px",
                                                        marginBottom: "15px",
                                                        background: "#f1f3f5"
                                                    }}
                                                >

                                                    {item.imageUrl ? (

                                                        <img
                                                            src={getItemImageUrl(item.imageUrl)}
                                                            alt={item.title || "Reported item"}
                                                            loading="lazy"
                                                            style={{
                                                                width: "100%",
                                                                height: "100%",
                                                                objectFit: "cover"
                                                            }}
                                                            onError={(event) => {
                                                                event.currentTarget.style.display = "none";
                                                            }}
                                                        />

                                                    ) : (

                                                        <div
                                                            style={{
                                                                height: "100%",
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                                color: "#777"
                                                            }}
                                                        >
                                                            No photo uploaded
                                                        </div>

                                                    )}

                                                </div>

                                                {/* ITEM TYPE AND STATUS */}
                                                <div className="report-card-top">

                                                    <span className={`report-type ${item.type}`}>
                                                        {item.type?.toUpperCase()}
                                                    </span>

                                                    <span className={`report-status ${item.status}`}>
                                                        {item.status}
                                                    </span>

                                                </div>

                                                {/* ITEM DETAILS */}
                                                <h3>{item.title}</h3>

                                                <p>{item.description}</p>

                                                <div className="report-meta">

                                                    <span>
                                                        Category: {item.category}
                                                    </span>

                                                    <span>
                                                        Location: {item.location}
                                                    </span>

                                                    <span>
                                                        Date: {item.date
                                                            ? new Date(item.date).toLocaleDateString()
                                                            : "Not available"}
                                                    </span>

                                                </div>

                                                {/* CONTACT INFORMATION */}
                                                {item.shareContact && item.contactPhone && (

                                                    <div className="report-contact">

                                                        <strong>
                                                            Contact Phone:
                                                        </strong>{" "}

                                                        <a href={`tel:${item.contactPhone}`}>
                                                            {item.contactPhone}
                                                        </a>

                                                        <span className="contact-shared-badge">
                                                            Contact sharing enabled
                                                        </span>

                                                    </div>

                                                )}

                                                {!item.shareContact && (

                                                    <div className="report-contact-private">
                                                        Contact number is private
                                                    </div>

                                                )}

                                                {/* REPORT ACTIONS */}
                                                <div className="report-actions">

                                                    <button
                                                        onClick={() => startEditing(item)}
                                                        className="report-edit"
                                                    >
                                                        Edit
                                                    </button>

                                                    {item.status !== "resolved" && (

                                                        <button
                                                            onClick={() => markResolved(item._id)}
                                                            className="report-resolve"
                                                        >
                                                            Mark Resolved
                                                        </button>

                                                    )}

                                                    <button
                                                        onClick={() => handleDelete(item._id)}
                                                        className="report-delete"
                                                    >
                                                        Delete
                                                    </button>

                                                </div>

                                            </>

                                        )}

                                    </article>

                                ))}

                            </div>
                        )}

                    </section>

                </div>

            </main>

        </div>
    );
}

export default UserDashboard;
