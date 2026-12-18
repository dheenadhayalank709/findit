
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import AdminDashboard from "./pages/AdminDashboard.jsx";
import UserDashboard from "./pages/UserDashboard.jsx";
import Home from "./pages/Home.jsx";
import MatchPage from "./pages/MatchPage.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ReportLost from "./pages/ReportLost.jsx";
import ReportFound from "./pages/ReportFound.jsx";
import FindItems from "./pages/FindItems.jsx";
import ItemDetails from "./pages/ItemDetails.jsx";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />

                <Route path="/find-items" element={<FindItems />} />

                <Route
                    path="/item/:id"
                    element={<ItemDetails />}
                />

                <Route path="/ai-matches" element={<MatchPage />} />

                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/report-lost" element={<ReportLost />} />
                <Route path="/report-found" element={<ReportFound />} />

                <Route path="/admin" element={<AdminDashboard />} />

                <Route
                    path="/user-dashboard"
                    element={<UserDashboard />}
                />

                <Route
                    path="*"
                    element={
                        <div style={{
                            padding: "80px",
                            textAlign: "center"
                        }}>
                            <h1>Page Coming Soon</h1>
                            <p>
                                This page will be available in the next
                                development step.
                            </p>
                            <a href="/">Return Home</a>
                        </div>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
