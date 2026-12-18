import React from "react";
import { Link } from "react-router-dom";
import { Search, User, Menu } from "lucide-react";

function Navbar() {
  return (
    <nav className="navbar">

      <Link to="/" className="logo">
        <Search size={28} />
        <span>FindIt</span>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/search">Find Items</Link>
        <Link to="/report-lost">Report Lost</Link>
        <Link to="/report-found">Report Found</Link>
      </div>

      <div className="nav-actions">
        <Link to="/login" className="login-btn">
          <User size={18} />
          Login
        </Link>

        <Link to="/register" className="register-btn">
          Sign Up
        </Link>
      </div>

      <button className="mobile-menu">
        <Menu />
      </button>

    </nav>
  );
}

export default Navbar;