import api from "./api";

const userService = {

    // Get current user profile
    getProfile: async () => {
        const response = await api.get("/users/profile");
        return response.data;
    },

    // Update user profile
    updateProfile: async (userData) => {
        const response = await api.put(
            "/users/profile",
            userData
        );

        return response.data;
    },

    // Get user's reports
    getMyReports: async () => {
        const response = await api.get("/users/my-reports");
        return response.data;
    }

};

export default userService;