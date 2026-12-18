const AI_API_URL = import.meta.env.VITE_AI_API_URL;

const aiService = {
    // Find matching lost and found items using AI
    matchItems: async (lostItem, foundItems) => {
        try {
            const response = await fetch(`${AI_API_URL}/match`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    lost_item: lostItem,
                    found_items: foundItems
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || "AI matching failed");
            }

            return await response.json();

        } catch (error) {
            console.error("AI Matching Error:", error);
            throw error;
        }
    }
};

export default aiService;
