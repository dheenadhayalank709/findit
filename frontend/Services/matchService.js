import api from "./api";

const matchService = {

    // Get all potential matches
    getMatches: async () => {
        const response = await api.get("/matches");
        return response.data;
    },

    // Get matches for a particular item
    getMatchesByItem: async (itemId) => {
        const response = await api.get(
            `/matches/${itemId}`
        );

        return response.data;
    },

    // Request recovery
    requestRecovery: async (matchId) => {
        const response = await api.post(
            "/recovery",
            {
                match_id: matchId
            }
        );

        return response.data;
    }

};

export default matchService;