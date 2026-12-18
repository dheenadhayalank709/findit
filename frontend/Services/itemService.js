```javascript
import api from "./api";

const itemService = {

    // Get all reported items
    getAllItems: async () => {
        const response = await api.get("/items");
        return response.data;
    },

    // Get active found items for AI matching
    getFoundItems: async () => {
        const response = await api.get("/items", {
            params: {
                type: "found",
                status: "active"
            }
        });

        return response.data;
    },

    // Get the logged-in user's reports
    getMyItems: async () => {
        const response = await api.get("/items/my/reports");
        return response.data;
    },

    // Get item by ID
    getItemById: async (id) => {
        const response = await api.get(`/items/${id}`);
        return response.data;
    },

    // Report lost item
    reportLostItem: async (itemData) => {
        const data = itemData instanceof FormData
            ? itemData
            : { ...itemData };

        if (data instanceof FormData) {
            data.set("type", "lost");
        } else {
            data.type = "lost";
        }

        const response = await api.post("/items", data);
        return response.data;
    },

    // Report found item
    reportFoundItem: async (itemData) => {
        const data = itemData instanceof FormData
            ? itemData
            : { ...itemData };

        if (data instanceof FormData) {
            data.set("type", "found");
        } else {
            data.type = "found";
        }

        const response = await api.post("/items", data);
        return response.data;
    },

    // Search items
    searchItems: async (keyword, location) => {
        const response = await api.get("/items", {
            params: {
                search: keyword,
                location
            }
        });

        return response.data;
    }

};

export default itemService;
```