import React from "react";

const categories = [
  "All",
  "Electronics",
  "Wallet",
  "Documents",
  "Bags",
  "Keys",
  "Accessories"
];

function CategoryFilter({ selected, onSelect }) {

  return (
    <div className="category-container">

      {categories.map((category) => (

        <button
          key={category}
          className={
            selected === category
              ? "category-btn active"
              : "category-btn"
          }
          onClick={() => onSelect(category)}
        >
          {category}
        </button>

      ))}

    </div>
  );
}

export default CategoryFilter;