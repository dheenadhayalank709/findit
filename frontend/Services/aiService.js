
const AI_API_URL = (import.meta.env.VITE_AI_API_URL || "").replace(/\/+$/, "");

const aiService = {
    // Find matching lost and found items using AI
    matchItems: async (lostItem, foundItems) => {
        try {
            if (!AI_API_URL) {
                throw new Error(
                    "AI service URL is missing. Check VITE_AI_API_URL in Render."
                );
            }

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

            // Read the response only once
            const responseText = await response.text();

            let data = null;

            // Safely parse JSON
            if (responseText.trim()) {
                try {
                    data = JSON.parse(responseText);
                } catch {
                    throw new Error(
                        `AI service returned an invalid response (HTTP ${response.status}).`
                    );
                }
            }

            // Handle unsuccessful responses
            if (!response.ok) {
                throw new Error(
                    data?.detail ||
                    data?.message ||
                    responseText ||
                    `AI matching failed. HTTP ${response.status}`
                );
            }

            // Handle empty responses
            if (!data) {
                throw new Error(
                    "AI service returned an empty response. Please check the AI server."
                );
            }

            // Validate matching results
            if (!Array.isArray(data.matches)) {
                throw new Error(
                    "AI service response format is invalid. Expected matches array."
                );
            }

            return data;

        } catch (error) {
            console.error("AI Matching Error:", error);
            throw error;
        }
    }
};

export default aiService;
