import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true, // Important for HttpOnly cookies
    headers: {
        'Content-Type': 'application/json',
    },
});

// Response interceptor for token refresh
api.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                await api.post('/auth/token/refresh/');
                return api(originalRequest);
            } catch (refreshError) {
                // If refresh fails, user needs to login again
                console.error('Token refresh failed:', refreshError);
                // We might want to dispatch a logout action or redirect here
                // For now, we'll let the error propagate and handle it in AuthContext
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
