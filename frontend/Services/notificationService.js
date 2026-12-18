import api from "./api";

const notificationService = {

    // Get notifications
    getNotifications: async () => {
        const response = await api.get("/notifications");
        return response.data;
    },

    // Mark notification as read
    markAsRead: async (notificationId) => {
        const response = await api.put(
            `/notifications/${notificationId}/read`
        );

        return response.data;
    }

};

export default notificationService;