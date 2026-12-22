import axios from "axios";

const api = axios.create({
  baseURL: "https://team-wallet-ovpg.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach authentication token to requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;