import axios from "axios";

// One shared HTTP client. The API address comes from VITE_API_URL (set per environment).
const axiosClient = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });

// Before every request: attach the saved login token so the server knows who is calling
axiosClient.interceptors.request.use(config => {
  const token = localStorage.getItem("omanuniv_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// After every response: if the session has expired (401), clear the saved data and return to the login page
axiosClient.interceptors.response.use(r => r, error => {
  // A 401 from the login or register call itself just means wrong credentials, so it is ignored here
  const isAuthCall = error.config?.url?.startsWith("/auth/login") || error.config?.url?.startsWith("/auth/register");
  if (error.response?.status === 401 && !isAuthCall && localStorage.getItem("omanuniv_token")) {
    localStorage.removeItem("omanuniv_token");
    localStorage.removeItem("omanuniv_user");
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export default axiosClient;
