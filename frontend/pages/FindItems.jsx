
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    Search,
    MapPin,
    Calendar,
    Package,
    ArrowLeft,
    RefreshCw
} from "lucide-react";

import itemService from "../Services/itemService";
import "./FindItems.css";

const categories = [
    {
        name: "Electronics",
        image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=500"
    },
    {
        name: "Wallets",
        image: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=500"
    },
    {
        name: "Keys",
        image: "https://images.unsplash.com/photo-1582139329536-e7284fece509?w=500"
    },
    {
        name: "Bags",
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500"
    },
    {
        name: "Documents",
        image: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=500"
    },
    {
        name: "Accessories",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500"
    },
    {
        name: "Others",
        image: "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=500"
    }
];

const allItemsImage =
    "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=500";

// Backend API URL from frontend .env
const API_BASE_URL = import.meta.env.VITE_API_URL;

// Normalize category names
function normalizeCategory(value) {
    const category = (value || "").toLowerCase().trim();

    if (category === "other items" || category === "other") {
        return "others";
    }

    if (category === "accessory") {
        return "accessories";
    }

    return category;
}

// Get category placeholder image
function getCategoryImage(categoryName) {
    const normalized = normalizeCategory(categoryName);

    const category = categories.find(
        (item) => normalizeCategory(item.name) === normalized
    );

    return category?.image || allItemsImage;
}

// Convert backend relative image paths into complete URLs
function getItemImageUrl(imageUrl, category) {
    if (!imageUrl) {
        return getCategoryImage(category);
    }

    // Preserve an already complete image URL
    if (/^https?:\/\//i.test(imageUrl)) {
        return imageUrl;
    }

    try {
        if (!API_BASE_URL) {
            console.error("VITE_API_URL is missing in frontend .env");
            return getCategoryImage(category);
        }

        return new URL(imageUrl, API_BASE_URL).href;

    } catch (error) {
        console.error("Invalid item image URL:", error);
        return getCategoryImage(category);
    }
}

function FindItems() {
    const [searchParams, setSearchParams] = useSearchParams();

    const [items, setItems] = useState([]);

    const [search, setSearch] = useState(
        searchParams.get("search") || ""
    );

    const [type, setType] = useState("all");

    const [category, setCategory] = useState(
        searchParams.get("category") || "all"
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch all reported items
    const fetchItems = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await itemService.getAllItems();

            setItems(
                Array.isArray(response.items)
                    ? response.items
                    : []
            );

        } catch (err) {
            console.error("Find Items Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load items. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, []);

    // Search handling
    const handleSearch = (value) => {
        setSearch(value);

        const params = {};

        if (value.trim()) {
            params.search = value;
        }

        if (category !== "all") {
            params.category = category;
        }

        setSearchParams(params, { replace: true });
    };

    // Category handling
    const handleCategory = (value) => {
        setCategory(value);

        const params = {};

        if (search.trim()) {
            params.search = search;
        }

        if (value !== "all") {
            params.category = value;
        }

        setSearchParams(params, { replace: true });
    };

    // Filter items
    const filteredItems = items.filter((item) => {
        const searchText = search.toLowerCase().trim();

        const matchesSearch =
            (item.title || "").toLowerCase().includes(searchText) ||
            (item.description || "").toLowerCase().includes(searchText) ||
            (item.location || "").toLowerCase().includes(searchText);

        const matchesType =
            type === "all" ||
            (item.type || "").toLowerCase() === type;

        const matchesCategory =
            category === "all" ||
            normalizeCategory(item.category) ===
            normalizeCategory(category);

        return matchesSearch && matchesType && matchesCategory;
    });

    // Format date
    const formatDate = (date) => {
        if (!date) return "Date not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date not available";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="find-items-page">

            <header className="find-header">

                <Link to="/" className="back-home">
                    <ArrowLeft size={18} />
                    Back to Home
                </Link>

                <h1>Find Lost & Found Items</h1>

                <p>
                    Search reported items and help belongings
                    find their way home.
                </p>

            </header>

            <section className="find-container">

                {/* CATEGORY SECTION */}
                <div className="category-section">

                    <div className="category-heading">
                        <h2>Browse Categories</h2>
                        <p>
                            Find items quickly by choosing a category.
                        </p>
                    </div>

                    <div className="category-image-grid">

                        <button
                            type="button"
                            className={`category-image-card ${
                                category === "all" ? "active-category" : ""
                            }`}
                            onClick={() => handleCategory("all")}
                        >
                            <div className="category-image-wrapper">
                                <img
                                    src={allItemsImage}
                                    alt="All items"
                                />
                            </div>

                            <span>All Items</span>
                        </button>

                        {categories.map((item) => (
                            <button
                                type="button"
                                key={item.name}
                                className={`category-image-card ${
                                    normalizeCategory(category) ===
                                    normalizeCategory(item.name)
                                        ? "active-category"
                                        : ""
                                }`}
                                onClick={() => handleCategory(item.name)}
                            >
                                <div className="category-image-wrapper">
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        loading="lazy"
                                    />
                                </div>

                                <span>{item.name}</span>
                            </button>
                        ))}

                    </div>
                </div>

                {/* SEARCH AND FILTER */}
                <div className="filter-card">

                    <div className="find-search">
                        <Search size={20} />

                        <input
                            type="search"
                            placeholder="Search item name, description or location..."
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                        />
                    </div>

                    <div className="filter-row">

                        <div className="filter-group">
                            <label>Item Type</label>

                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                            >
                                <option value="all">All Items</option>
                                <option value="lost">Lost Items</option>
                                <option value="found">Found Items</option>
                            </select>
                        </div>

                        <div className="filter-group">
                            <label>Category</label>

                            <select
                                value={category}
                                onChange={(e) => handleCategory(e.target.value)}
                            >
                                <option value="all">All Categories</option>

                                {categories.map((item) => (
                                    <option
                                        key={item.name}
                                        value={item.name}
                                    >
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="button"
                            className="refresh-button"
                            onClick={fetchItems}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>

                    </div>
                </div>

                {/* RESULTS HEADING */}
                <div className="results-heading">
                    <h2>Available Reports</h2>
                    <span>{filteredItems.length} items found</span>
                </div>

                {loading && (
                    <div className="empty-message">
                        Loading items...
                    </div>
                )}

                {!loading && error && (
                    <div className="error-message">
                        {error}

                        <button onClick={fetchItems}>
                            Try Again
                        </button>
                    </div>
                )}

                {!loading && !error && filteredItems.length === 0 && (
                    <div className="empty-message">
                        <Package size={45} />

                        <h3>No Items Found</h3>

                        <p>
                            No reports match your search.
                            Try changing your filters or report an item.
                        </p>

                        <Link
                            to="/report-found"
                            className="report-link"
                        >
                            Report Found Item
                        </Link>
                    </div>
                )}

                {/* ITEM CARDS */}
                {!loading && !error && filteredItems.length > 0 && (
                    <div className="items-grid">

                       {filteredItems.map((item) => (

    <Link
        to={`/item/${item._id}`}
        className="item-card-link"
        key={item._id}
    >

                                <div className="item-image-wrapper">

                                    <img
                                        className="item-card-image"
                                        src={getItemImageUrl(
                                            item.imageUrl,
                                            item.category
                                        )}
                                        alt={item.title || "Reported item"}
                                        loading="lazy"
                                        onError={(event) => {
                                            event.currentTarget.onerror = null;

                                            event.currentTarget.src =
                                                getCategoryImage(item.category);
                                        }}
                                    />

                                </div>

                                <div className="item-card-content">

                                    <div className="item-card-top">

                                        <span
                                            className={
                                                item.type === "lost"
                                                    ? "item-badge lost"
                                                    : "item-badge found"
                                            }
                                        >
                                            {item.type === "lost"
                                                ? "LOST ITEM"
                                                : "FOUND ITEM"}
                                        </span>

                                        <span className="item-category">
                                            {item.category || "Others"}
                                        </span>

                                    </div>

                                    <h3>{item.title}</h3>

                                    <p className="item-description">
                                        {item.description}
                                    </p>

                                    <div className="item-details">

                                        <span>
                                            <MapPin size={16} />
                                            {item.location || "Location unavailable"}
                                        </span>

                                        <span>
                                            <Calendar size={16} />
                                            {formatDate(item.date)}
                                        </span>

                                    </div>

                                    {item.user?.name && (
                                        <div className="item-reporter">
                                            Reported by: {item.user.name}
                                        </div>
                                    )}

                                                               </div>

                            </Link>

                        ))}

                    </div>
                )}

            </section>
        </div>
    );
}

export default FindItems;
