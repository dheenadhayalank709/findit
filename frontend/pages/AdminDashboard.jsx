
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../Services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
    const navigate = useNavigate();

    const [statistics, setStatistics] = useState({});
    const [users, setUsers] = useState([]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const token = localStorage.getItem("token");
        const user = JSON.parse(localStorage.getItem("user") || "null");

        if (!token) {
            navigate("/login");
            return;
        }

        if (user?.role !== "admin") {
            navigate("/");
            return;
        }

        fetchDashboardData();
    }, [navigate]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError("");

            const [statsResponse, usersResponse, itemsResponse] =
                await Promise.all([
                    API.get("/admin/stats"),
                    API.get("/admin/users"),
                    API.get("/admin/items")
                ]);

            setStatistics(statsResponse.data.statistics || {});
            setUsers(usersResponse.data.users || []);
            setItems(itemsResponse.data.items || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteItem = async (itemId) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this item?"
        );

        if (!confirmDelete) return;

        try {
            await API.delete(`/admin/items/${itemId}`);

            alert("Item deleted successfully!");

            setItems((previousItems) =>
                previousItems.filter((item) => item._id !== itemId)
            );

            fetchDashboardData();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Failed to delete item."
            );
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    if (loading) {
        return <div className="admin-loading">Loading Admin Dashboard...</div>;
    }

    return (
        <div className="admin-dashboard">

            <header className="admin-header">
                <div>
                    <h1>FindIt Admin Dashboard</h1>
                    <p>Manage users and lost & found reports</p>
                </div>

                <button onClick={handleLogout} className="admin-logout">
                    Logout
                </button>
            </header>

            {error && <p className="admin-error">{error}</p>}

            {/* DASHBOARD STATISTICS */}
            <section className="admin-stats">
                <div className="stat-card">
                    <h3>Total Users</h3>
                    <h2>{statistics.totalUsers ?? 0}</h2>
                </div>

                <div className="stat-card">
                    <h3>Total Items</h3>
                    <h2>{statistics.totalItems ?? 0}</h2>
                </div>

                <div className="stat-card">
                    <h3>Lost Items</h3>
                    <h2>{statistics.lostItems ?? 0}</h2>
                </div>

                <div className="stat-card">
                    <h3>Found Items</h3>
                    <h2>{statistics.foundItems ?? 0}</h2>
                </div>

                <div className="stat-card">
                    <h3>Active Items</h3>
                    <h2>{statistics.activeItems ?? 0}</h2>
                </div>

                <div className="stat-card">
                    <h3>Resolved Items</h3>
                    <h2>{statistics.resolvedItems ?? 0}</h2>
                </div>
            </section>

            {/* REGISTERED USERS */}
            <section className="admin-section">
                <h2>Registered Users</h2>

                <div className="admin-table-container">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Joined</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.length > 0 ? (
                                users.map((user) => (
                                    <tr key={user._id}>
                                        <td>{user.name}</td>
                                        <td>{user.email}</td>
                                        <td>
                                            <span className={`role-badge ${user.role}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td>
                                            {user.createdAt
                                                ? new Date(user.createdAt).toLocaleDateString("en-IN")
                                                : "N/A"}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4">No users found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* MANAGE REPORTED ITEMS */}
            <section className="admin-section">
                <h2>Manage Reported Items</h2>

                <div className="admin-table-container">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Title</th>
                                <th>Category</th>
                                <th>Type</th>
                                <th>Location</th>
                                <th>Item Date</th>
                                <th>Contact Number</th>
                                <th>Status</th>
                                <th>Reported By</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {items.length > 0 ? (
                                items.map((item) => (
                                    <tr key={item._id}>
                                        <td>{item.title}</td>
                                        <td>{item.category}</td>
                                        <td>{item.type}</td>
                                        <td>{item.location}</td>

                                        <td>
                                            {item.date
                                                ? new Date(item.date).toLocaleDateString("en-IN")
                                                : "N/A"}
                                        </td>

                                        <td>
                                            {item.contactPhone || "Not provided"}
                                        </td>

                                        <td>{item.status}</td>

                                        <td>{item.user?.name || "Unknown"}</td>

                                        <td>
                                            <button
                                                className="delete-item-btn"
                                                onClick={() => handleDeleteItem(item._id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="9">No reported items found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <button
                className="admin-refresh"
                onClick={fetchDashboardData}
            >
                Refresh Dashboard
            </button>

        </div>
    );
}

export default AdminDashboard;
