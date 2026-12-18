
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Sparkles,
  ArrowLeft,
  BrainCircuit,
  ShieldCheck,
  Package,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  SearchCheck,
  Image as ImageIcon,
} from "lucide-react";

import aiService from "../Services/aiService";
import itemService from "../Services/itemService";
import "./MatchPage.css";

// Build photo URLs using the same backend address as the frontend API.
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

const getImageUrl = (imageUrl) => {
  if (!imageUrl) return "";

  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }

  return `${API_ORIGIN}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
};

function MatchPage() {
  const [lostItems, setLostItems] = useState([]);
  const [selectedLostId, setSelectedLostId] = useState("");

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingReports, setLoadingReports] = useState(true);

  const [error, setError] = useState("");
  const [reportsError, setReportsError] = useState("");
  const [searched, setSearched] = useState(false);

  // Load the logged-in user's lost reports.
  useEffect(() => {
    const loadLostItems = async () => {
      try {
        setLoadingReports(true);
        setReportsError("");

        const response = await itemService.getMyItems();
        const databaseItems = response.items || [];

        const userLostItems = databaseItems.filter(
          (item) => item.type === "lost"
        );

        setLostItems(userLostItems);

        if (userLostItems.length > 0) {
          setSelectedLostId(String(userLostItems[0]._id));
        }
      } catch (err) {
        console.error("Loading Lost Reports Error:", err);

        setReportsError(
          err.response?.data?.message ||
          "Unable to load your lost reports. Please log in again and try."
        );
      } finally {
        setLoadingReports(false);
      }
    };

    loadLostItems();
  }, []);

  const selectedLostItem = lostItems.find(
    (item) => String(item._id) === selectedLostId
  );

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!selectedLostItem) {
      setError("Please select one of your lost-item reports.");
      return;
    }

    if (
      !selectedLostItem.description?.trim() &&
      !selectedLostItem.title?.trim()
    ) {
      setError("Your lost-item report needs a title or description.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResults([]);
      setSearched(false);

      // Get active found items from MongoDB.
      const response = await itemService.getFoundItems();
      const databaseItems = response.items || [];

      // Include their uploaded photo URLs.
      const foundItems = databaseItems.map((item) => ({
        id: String(item._id),
        title: item.title || "",
        description: item.description || "",
        category: item.category || "",
        location: item.location || "",
        imageUrl: item.imageUrl || "",
      }));

      if (foundItems.length === 0) {
        setError(
          "No active found items are available in the database yet."
        );
        return;
      }

      // Use the selected lost report, including its photo.
      const lostItemData = {
        title: selectedLostItem.title || "",
        description:
          selectedLostItem.description ||
          selectedLostItem.title ||
          "",
        category: selectedLostItem.category || "",
        location: selectedLostItem.location || "",
        imageUrl: selectedLostItem.imageUrl || "",
      };

      // Send both text and image URLs to the AI service.
      const data = await aiService.matchItems(
        lostItemData,
        foundItems
      );

      setResults(data.matches || []);
      setSearched(true);

    } catch (err) {
      console.error("AI Matching Error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "Unable to find matches. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatSimilarity = (similarity) => {
    if (similarity === null || similarity === undefined) {
      return "Not available";
    }

    const score = Number(similarity);

    if (!Number.isFinite(score)) return "Not available";

    return `${(score * 100).toFixed(1)}%`;
  };

  const getScoreWidth = (score) => {
    const value = Number(score);

    if (!Number.isFinite(value)) return "0%";

    return `${Math.max(0, Math.min(100, value * 100))}%`;
  };

  return (
    <div className="ai-page">

      {/* Navigation */}
      <nav className="ai-navbar">
        <Link to="/" className="ai-brand">
          <span className="ai-brand-icon">
            <Search size={23} />
          </span>
          <span>
            Find<span>It</span>
          </span>
        </Link>

        <Link to="/" className="ai-back-link">
          <ArrowLeft size={17} />
          Back to Home
        </Link>
      </nav>

      {/* Hero Section */}
      <section className="ai-hero">
        <div className="ai-hero-content">

          <div className="ai-label">
            <Sparkles size={16} />
            POWERED BY ARTIFICIAL INTELLIGENCE
          </div>

          <h1>
            Find Your Lost Item
            <span> With AI Matching</span>
          </h1>

          <p>
            Select your lost-item report and let our AI compare
            its description and photo with real found-item
            reports from our database.
          </p>

          <div className="ai-features">
            <span>
              <ShieldCheck size={17} />
              Smart Matching
            </span>

            <span>
              <BrainCircuit size={17} />
              Text and Image AI
            </span>

            <span>
              <CheckCircle2 size={17} />
              Real Database Records
            </span>
          </div>

        </div>
      </section>

      {/* Main Content */}
      <main className="ai-main">

        <section className="ai-search-card">

          <div className="ai-card-heading">
            <div className="ai-heading-icon">
              <SearchCheck size={27} />
            </div>

            <div>
              <h2>Select Your Lost Item</h2>
              <p>
                Choose an item you have already reported as lost.
                We will use its details and uploaded photo.
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch}>

            <label htmlFor="lost-item-select">
              Your Lost-Item Reports
            </label>

            {loadingReports ? (
              <div className="ai-loading">
                <LoaderCircle className="ai-spinner" size={24} />
                <p>Loading your lost-item reports...</p>
              </div>
            ) : reportsError ? (
              <div className="ai-error">
                <AlertCircle size={20} />
                <span>{reportsError}</span>
              </div>
            ) : lostItems.length === 0 ? (
              <div className="ai-empty">
                <Package size={32} />
                <h3>No Lost Reports Found</h3>
                <p>
                  Please report a lost item first. Then return here
                  to compare it with found items.
                </p>
                <Link to="/report-lost">
                  Report a Lost Item
                </Link>
              </div>
            ) : (
              <>
                <select
                  id="lost-item-select"
                  className="ai-report-select"
                  value={selectedLostId}
                  onChange={(event) => {
                    setSelectedLostId(event.target.value);
                    setResults([]);
                    setError("");
                    setSearched(false);
                  }}
                  disabled={loading}
                >
                  {lostItems.map((item) => (
                    <option
                      key={item._id}
                      value={String(item._id)}
                    >
                      {item.title || item.description || "Untitled item"}
                    </option>
                  ))}
                </select>

                {selectedLostItem && (
                  <div className="ai-selected-preview">

                    {selectedLostItem.imageUrl ? (
                      <img
                        src={getImageUrl(selectedLostItem.imageUrl)}
                        alt={selectedLostItem.title || "Lost item"}
                        className="ai-preview-image"
                      />
                    ) : (
                      <div className="ai-preview-placeholder">
                        <ImageIcon size={35} />
                        <span>No photo uploaded</span>
                      </div>
                    )}

                    <div className="ai-preview-details">
                      <h3>{selectedLostItem.title}</h3>

                      <p>
                        {selectedLostItem.description ||
                          "No description available."}
                      </p>

                      {selectedLostItem.category && (
                        <span>
                          Category: {selectedLostItem.category}
                        </span>
                      )}

                      {selectedLostItem.location && (
                        <span>
                          Location: {selectedLostItem.location}
                        </span>
                      )}
                    </div>

                  </div>
                )}

                <div className="ai-input-footer">
                  <span>
                    {lostItems.length} lost report(s) available
                  </span>

                  <span>
                    Your uploaded photo will be compared when available.
                  </span>
                </div>

                <button
                  type="submit"
                  className="ai-submit-btn"
                  disabled={loading || !selectedLostItem}
                >
                  {loading ? (
                    <>
                      <LoaderCircle className="ai-spinner" size={20} />
                      Finding Matches...
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} />
                      Find AI Matches
                    </>
                  )}
                </button>
              </>
            )}

          </form>

        </section>

        {/* Information Section */}
        <div className="ai-info-card">
          <div className="ai-info-icon">
            <BrainCircuit size={24} />
          </div>

          <div>
            <h3>How AI Matching Works</h3>
            <p>
  FindIt uses AI-powered text similarity to compare
  item names and descriptions. MobileCLIP2 analyses
  uploaded photos when available. When both photos
  are available, the system combines text and image
  similarity scores. If photos are unavailable,
  matching continues using text similarity.
</p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="ai-error">
            <AlertCircle size={21} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading Message */}
        {loading && (
          <div className="ai-loading">
            <LoaderCircle className="ai-spinner" size={30} />
            <h3>AI is searching for your item...</h3>
            <p>
              Comparing descriptions and available item photos.
            </p>
          </div>
        )}

        {/* Matching Results */}
        {!loading && results.length > 0 && (
          <section className="ai-results">

            <div className="ai-results-heading">
              <div>
                <span className="ai-results-label">
                  SEARCH COMPLETED
                </span>
                <h2>Matching Results</h2>
                <p>
                  Found items ranked by their combined similarity score.
                </p>
              </div>

              <span className="ai-result-count">
                {results.length} Matches
              </span>
            </div>

            <div className="ai-results-grid">

              {results.map((result, index) => {
                const item = result.item || {};

                const combinedScore =
                  result.combined_similarity ?? result.similarity;

                return (
                  <article
                    className="ai-result-card"
                    key={item.id || index}
                  >

                    {item.imageUrl && (
                      <img
  src={getImageUrl(item.imageUrl)}
  alt={item.title || "Found item"}
  className="ai-item-image"
  loading="lazy"
/>
                    )}

                    <div className="ai-result-top">
                      <div className="ai-result-icon">
                        <Package size={25} />
                      </div>

                      <span className="ai-match-score">
                        {formatSimilarity(combinedScore)}
                      </span>
                    </div>

                    <span className="ai-match-label">
                      COMBINED MATCH SCORE
                    </span>

                    <h3>
                      {item.title ||
                        item.description ||
                        "Found item description unavailable"}
                    </h3>

                    <p>{item.description || ""}</p>

                    {item.category && (
                      <p>Category: {item.category}</p>
                    )}

                    {item.location && (
                      <p>Location: {item.location}</p>
                    )}

                    <div className="ai-score-details">
                      <div className="ai-score-line">
                        <span>Text similarity</span>
                        <strong>
                          {formatSimilarity(result.text_similarity)}
                        </strong>
                      </div>

                      <div className="ai-score-bar">
                        <div
                          className="ai-score-fill"
                          style={{
                            width: getScoreWidth(
                              result.text_similarity
                            ),
                          }}
                        />
                      </div>

                      <div className="ai-score-line">
                        <span>Image similarity</span>
                        <strong>
                          {result.image_available
                            ? formatSimilarity(result.image_similarity)
                            : "Not available"}
                        </strong>
                      </div>

                      {result.image_available && (
                        <div className="ai-score-bar">
                          <div
                            className="ai-score-fill"
                            style={{
                              width: getScoreWidth(
                                result.image_similarity
                              ),
                            }}
                          />
                        </div>
                      )}

                      <div className="ai-score-line">
                        <span>Combined score</span>
                        <strong>
                          {formatSimilarity(combinedScore)}
                        </strong>
                      </div>

                      <div className="ai-score-bar">
                        <div
                          className="ai-score-fill"
                          style={{
                            width: getScoreWidth(combinedScore),
                          }}
                        />
                      </div>
                    </div>

                    <div className="ai-result-bottom">
                      <span>
                        <CheckCircle2 size={16} />
                        AI compared
                      </span>
                      <span>Match #{index + 1}</span>
                    </div>

                  </article>
                );
              })}

            </div>

          </section>
        )}

        {/* No Matches */}
        {!loading &&
          searched &&
          results.length === 0 &&
          !error && (
            <div className="ai-empty">
              <Search size={35} />
              <h3>No Matching Items Found</h3>
              <p>
                We couldn't find similar found-item records.
                Try again when more found items are reported.
              </p>
            </div>
          )}

        {/* Initial State */}
        {!loading &&
          !loadingReports &&
          !searched &&
          !error &&
          lostItems.length > 0 && (
            <div className="ai-empty">
              <div className="ai-empty-icon">
                <Package size={34} />
              </div>
              <h3>Ready to Find Your Belongings?</h3>
              <p>
                Select one of your lost reports above to
                discover potentially matching found items.
              </p>
            </div>
          )}

      </main>

      {/* Footer */}
      <footer className="ai-footer">
        <div className="ai-footer-brand">
          <Search size={20} />
          Find<span>It</span>
        </div>

        <p>
          Helping lost belongings find their way home.
        </p>

        <small>
  Similarity scores are not probabilities or guarantees
  of a match. Image comparison uses MobileCLIP2 AI
  visual embeddings when photos are available.
        </small>

        <Link to="/">Back to Home</Link>
      </footer>

    </div>
  );
}

export default MatchPage;
