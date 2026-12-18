import React, { useState } from "react";
import { Search, MapPin } from "lucide-react";

function SearchBar({ onSearch }) {

  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  function handleSearch(e) {
    e.preventDefault();

    onSearch({
      keyword,
      location
    });
  }

  return (
    <form className="search-bar" onSubmit={handleSearch}>

      <div className="search-input">
        <Search />
        <input
          type="text"
          placeholder="Search item name..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="search-input">
        <MapPin />
        <input
          type="text"
          placeholder="Enter location..."
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </div>

      <button type="submit" className="search-btn">
        Search
      </button>

    </form>
  );
}

export default SearchBar;