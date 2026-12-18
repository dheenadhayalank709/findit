import React from "react";
import ItemCard from "./ItemCard";

function ItemList({ items }) {

  if (items.length === 0) {
    return (
      <p className="no-items">
        No matching items found.
      </p>
    );
  }

  return (
    <div className="item-grid">

      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
        />
      ))}

    </div>
  );
}

export default ItemList;