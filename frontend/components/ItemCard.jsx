import React from "react";
import { MapPin, Calendar } from "lucide-react";

function ItemCard({ item }) {

  return (
    <div className="item-card">

      <div className="item-image">
        <img
          src={item.image}
          alt={item.name}
        />

        <span className={
          item.type === "LOST"
            ? "status lost"
            : "status found"
        }>
          {item.type}
        </span>
      </div>

      <div className="item-details">

        <span className="item-category">
          {item.category}
        </span>

        <h3>{item.name}</h3>

        <p>{item.description}</p>

        <div className="item-info">
          <span>
            <MapPin size={15} />
            {item.location}
          </span>

          <span>
            <Calendar size={15} />
            {item.date}
          </span>
        </div>

        <button className="view-btn">
          View Details
        </button>

      </div>

    </div>
  );
}

export default ItemCard;