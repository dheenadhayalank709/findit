
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../Services/api";
import "./UserDashboard.css";

const API_BASE_URL = import.meta.env.VITE_API_URL;

// Convert the saved backend image path into a complete URL
function getItemImageUrl(imageUrl) {
    if (!imageUrl) return "";

    if (/^https?:\/\//i.test(imageUrl)) {
        return imageUrl;
    }

    return new URL(imageUrl, API_BASE_URL).href;
}

function UserDashboard() {
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});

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

    const fetchMyItems = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/items/my/reports");
            setItems(response.data.items || []);
        } catch (err) {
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

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
    };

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
        });
    };

    const handleEditChange = (e) => {
        setEditForm({
            ...editForm,
            [e.target.name]: e.target.value,
        });
    };

    const saveEdit = async (id) => {
        try {
            await API.put(`/items/${id}`, editForm);

            alert("Item updated successfully!");
            setEditingId(null);
            fetchMyItems();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update item."
            );
        }
    };

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this report?"
        );

        if (!confirmDelete) return;

        try {
            await API.delete(`/items/${id}`);

            alert("Item deleted successfully!");
            fetchMyItems();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to delete item."
            );
        }
    };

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
            fetchMyItems();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update item status."
            );
        }
    };

    if (!user) return null;

    const firstName = user.name?.split(" ")[0] || "User";

    const actions = [
        {
            icon: "⌕",
            title: "Report Lost Item",
            description: "Lost something? Create a report and let the community help you.",
            link: "/report-lost",
            button: "Report Lost",
            color: "blue"
        },
        {
            icon: "◇",
            title: "Report Found Item",
            description: "Found something? Help reunite it with its rightful owner.",
            link: "/report-found",
            button: "Report Found",
            color: "green"
        },
        {
            icon: "▦",
            title: "Find Items",
            description: "Explore reported lost and found belongings in your community.",
            link: "/find-items",
            button: "Browse Items",
            color: "purple"
        },
        {
            icon: "✧",
            title: "AI Matching",
            description: "Discover possible matches between lost and found reports.",
            link: "/ai-matches",
            button: "Explore Matches",
            color: "orange"
        }
    ];

    return (
        <div className="user-dashboard">

            <aside className="user-sidebar">
                <Link to="/" className="dashboard-logo">
                    <span className="logo-symbol">⌕</span>
                    Find<span>It</span>
                </Link>

                <div className="sidebar-section">
                    <p className="sidebar-heading">WORKSPACE</p>

                    <Link to="/user-dashboard" className="sidebar-link active">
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
                        <p>FindIt is here to help you reconnect with your belongings.</p>
                        <Link to="/">Visit Homepage →</Link>
                    </div>

                    <button className="sidebar-logout" onClick={handleLogout}>
                        ↪ &nbsp; Log Out
                    </button>
                </div>
            </aside>

            <main className="dashboard-main">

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

                            <Link to="/find-items" className="welcome-button">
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

                    <section className="account-panel">
                        <div>
                            <span className="section-eyebrow">
                                ACCOUNT OVERVIEW
                            </span>
                            <h2>Your Profile</h2>
                            <p>Manage and view your account information.</p>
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
                                <article className="action-card" key={action.title}>
                                    <div className={`action-icon ${action.color}`}>
                                        {action.icon}
                                    </div>

                                    <h3>{action.title}</h3>
                                    <p>{action.description}</p>

                                    <Link to={action.link} className="action-link">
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
                                <p>View and manage the items you have reported.</p>
                            </div>

                            <button
                                className="refresh-reports"
                                onClick={fetchMyItems}
                                disabled={loading}
                            >
                                ↻ Refresh
                            </button>
                        </div>

                        {loading && <p>Loading your reports...</p>}

                        {error && (
                            <p className="reports-error">{error}</p>
                        )}

                        {!loading && !error && items.length === 0 && (
                            <div className="empty-reports">
                                <h3>No reports yet</h3>
                                <p>Your lost and found reports will appear here.</p>
                            </div>
                        )}

                        {!loading && !error && (
                            <div className="my-reports-grid">
                                {items.map((item) => (
                                    <article className="my-report-card" key={item._id}>

                                        {editingId === item._id ? (
                                            <div className="report-edit-form">
                                                <h3>Edit Report</h3>

                                                <label>Title</label>
                                                <input
                                                    name="title"
                                                    value={editForm.title}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Description</label>
                                                <textarea
                                                    name="description"
                                                    value={editForm.description}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Category</label>
                                                <input
                                                    name="category"
                                                    value={editForm.category}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Location</label>
                                                <input
                                                    name="location"
                                                    value={editForm.location}
                                                    onChange={handleEditChange}
                                                />

                                                <label>Date</label>
                                                <input
                                                    type="date"
                                                    name="date"
                                                    value={editForm.date}
                                                    onChange={handleEditChange}
                                                />

                                                <div className="report-actions">
                                                    <button
                                                        onClick={() => saveEdit(item._id)}
                                                        className="report-save"
                                                    >
                                                        Save Changes
                                                    </button>

                                                    <button
                                                        onClick={() => setEditingId(null)}
                                                        className="report-cancel"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                {/* UPLOADED ITEM PHOTO */}
                                                <div style={{
                                                    width: "100%",
                                                    height: "190px",
                                                    overflow: "hidden",
                                                    borderRadius: "12px",
                                                    marginBottom: "15px",
                                                    background: "#f1f3f5"
                                                }}>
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
                                                        <div style={{
                                                            height: "100%",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            color: "#777"
                                                        }}>
                                                            No photo uploaded
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="report-card-top">
                                                    <span className={`report-type ${item.type}`}>
                                                        {item.type?.toUpperCase()}
                                                    </span>

                                                    <span className={`report-status ${item.status}`}>
                                                        {item.status}
                                                    </span>
                                                </div>

                                                <h3>{item.title}</h3>
                                                <p>{item.description}</p>

                                                <div className="report-meta">
                                                    <span>Category: {item.category}</span>
                                                    <span>Location: {item.location}</span>
                                                    <span>
                                                        Date: {item.date
                                                            ? new Date(item.date).toLocaleDateString()
                                                            : "Not available"}
                                                    </span>
                                                </div>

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

                    <footer className="dashboard-footer">
                        <span>© 2026 FindIt. All rights reserved.</span>
                        <span>Helping people find what matters.</span>
                    </footer>

                </div>
            </main>
        </div>
    );
}

export default UserDashboard;
