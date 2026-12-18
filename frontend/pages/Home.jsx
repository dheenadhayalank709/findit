
import React, { useState } from "react";
import {
  Search,
  UserRound,
  ShieldCheck,
  CircleCheck,
  HeartHandshake,
  Plus,
  ArrowRight,
  Package,
  Smartphone,
  Wallet,
  KeyRound,
  BriefcaseBusiness,
  BookOpen,
  Menu,
  X,
  SearchCheck,
} from "lucide-react";

const categories = [
  { name: "Electronics", icon: Smartphone },
  { name: "Wallets", icon: Wallet },
  { name: "Keys", icon: KeyRound },
  { name: "Bags", icon: BriefcaseBusiness },
  { name: "Documents", icon: BookOpen },
  { name: "Other Items", icon: Package },
];

const steps = [
  {
    icon: Search,
    number: "01",
    title: "Search Items",
    description:
      "Browse reported lost and found items to see if your belongings are listed.",
  },
  {
    icon: Package,
    number: "02",
    title: "Report an Item",
    description:
      "Post details about something you've lost or an item you've found.",
  },
  {
    icon: HeartHandshake,
    number: "03",
    title: "Reconnect",
    description:
      "Connect with the right person and help belongings find their way home.",
  },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="nav-container">
        <a href="/" className="brand">
          <Search size={27} strokeWidth={2.5} />
          <span>
            Find<span className="brand-blue">It</span>
          </span>
        </a>

        <button
          className="mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? "nav-links active" : "nav-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#find-items" onClick={() => setMenuOpen(false)}>Find Items</a>
          <a href="/report-lost" onClick={() => setMenuOpen(false)}>Report Lost</a>
          <a href="/report-found" onClick={() => setMenuOpen(false)}>Report Found</a>
          <a href="/ai-matches" onClick={() => setMenuOpen(false)}>AI Matching</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How It Works</a>
        </nav>

        <div className="nav-actions">
          <a href="/login" className="login-btn">
            <UserRound size={17} /> Login
          </a>
          <a href="/register" className="signup-btn">Sign Up</a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const [search, setSearch] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();

    window.location.href =
      `/find-items?search=${encodeURIComponent(search)}`;
  };

  return (
    <section className="hero" id="home">
      <div className="hero-container">
        <div className="hero-content">
          <div className="trust-badge">
            <ShieldCheck size={17} />
            Your trusted Lost & Found community
          </div>

          <h1>
            Lost Something?
            <span>Let's Find It Together.</span>
          </h1>

          <p className="hero-description">
            Don't let a lost item ruin your day. Search reported items,
            connect with helpful people, and reunite with your belongings.
          </p>

          <form className="search-form" onSubmit={handleSearch}>
            <Search size={20} className="search-icon" />

            <input
              type="search"
              placeholder="Search for keys, wallet, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search lost and found items"
            />

            <button type="submit">Search Items</button>
          </form>

          <div className="hero-buttons">
            <a href="/report-lost" className="primary-btn">
              <Search size={19} />
              Report Lost Item
            </a>

            <a href="/report-found" className="secondary-btn">
              <Plus size={20} />
              Report Found Item
            </a>
          </div>

          <div className="hero-note">
            <CircleCheck size={18} />
            <span>Simple, safe and community-powered.</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1000&q=85"
              alt="Travel backpack ready for an adventure"
            />
          </div>

          <div className="floating-card found-card">
            <div className="floating-icon green">
              <CircleCheck size={23} />
            </div>
            <div>
              <strong>Found Something?</strong>
              <span>Help someone today</span>
            </div>
          </div>

          <div className="floating-card community-card">
            <div className="floating-icon blue">
              <HeartHandshake size={24} />
            </div>
            <div>
              <strong>One Community</strong>
              <span>Helping people reconnect</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="stats-section">
      <div className="stats-container">
        <div className="stat-item">
          <div className="stat-icon"><Package /></div>
          <div>
            <h3>Easy Reporting</h3>
            <p>Report lost or found items</p>
          </div>
        </div>

        <div className="stat-item">
          <div className="stat-icon"><SearchCheck /></div>
          <div>
            <h3>Quick Discovery</h3>
            <p>Find belongings faster</p>
          </div>
        </div>

        <div className="stat-item">
          <div className="stat-icon"><ShieldCheck /></div>
          <div>
            <h3>Community Trust</h3>
            <p>Built around helping others</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Categories() {
  return (
    <section className="categories-section" id="find-items">
      <div className="section-heading">
        <span className="section-label">EXPLORE CATEGORIES</span>
        <h2>What Are You Looking For?</h2>
        <p>Browse different categories to find your missing belongings.</p>
      </div>

      <div className="category-grid">
        {categories.map((category) => {
          const Icon = category.icon;

          return (
            <a
              href={`/find-items?category=${encodeURIComponent(category.name)}`}
              className="category-card"
              key={category.name}
            >
              <div className="category-icon">
                <Icon size={27} />
              </div>
              <h3>{category.name}</h3>
              <ArrowRight size={18} className="category-arrow" />
            </a>
          );
        })}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="how-section" id="how-it-works">
      <div className="section-heading">
        <span className="section-label">HOW FINDIT WORKS</span>
        <h2>Three Simple Steps</h2>
        <p>Getting your belongings back has never been easier.</p>
      </div>

      <div className="steps-grid">
        {steps.map((step) => {
          const Icon = step.icon;

          return (
            <div className="step-card" key={step.number}>
              <span className="step-number">{step.number}</span>
              <div className="step-icon">
                <Icon size={29} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="cta-section">
      <div className="cta-content">
        <div className="cta-icon">
          <HeartHandshake size={32} />
        </div>

        <h2>Found Something? Make Someone's Day!</h2>

        <p>
          Your small act of kindness could make a big difference.
          Help someone get their belongings back.
        </p>

        <a href="/report-found" className="cta-button">
          Report Found Item <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <a href="/" className="brand footer-logo">
            <Search size={25} />
            <span>
              Find<span className="brand-blue">It</span>
            </span>
          </a>

          <p>Helping lost belongings find their way home.</p>
        </div>

        <div className="footer-links">
          <a href="#home">Home</a>
          <a href="#find-items">Find Items</a>
          <a href="/report-lost">Report Lost</a>
          <a href="/report-found">Report Found</a>
          <a href="/ai-matches">AI Matching</a>
          <a href="/login">Login</a>
          <a href="/register">Sign Up</a>
          <a href="#how-it-works">How It Works</a>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} FindIt. All rights reserved.</p>
        <p>Made with care for the community.</p>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <Stats />
        <Categories />
        <HowItWorks />
        <CallToAction />
      </main>

      <Footer />
    </>
  );
}
