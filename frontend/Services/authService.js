import API from "./api";

// Register
export const registerUser = async (userData) => {
  const response = await API.post(
    "/auth/register",
    userData
  );

  if (response.data.token) {
    localStorage.setItem("token", response.data.token);
  }

  return response.data;
};

// Login
export const loginUser = async (userData) => {
  const response = await API.post(
    "/auth/login",
    userData
  );

  if (response.data.token) {
    localStorage.setItem("token", response.data.token);
  }

  return response.data;
};

// Get current user
export const getCurrentUser = async () => {
  const response = await API.get("/auth/me");

  return response.data;
};

// Logout
export const logoutUser = () => {
  localStorage.removeItem("token");
};