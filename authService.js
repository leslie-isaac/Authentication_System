import api from './api';

const authService = {
    login: async (email, password) => {
        const response = await api.post('/auth/login/', { email, password });
        return response.data;
    },

    register: async (userData) => {
        const response = await api.post('/auth/register/', userData);
        return response.data;
    },

    logout: async () => {
        const response = await api.post('/auth/logout/');
        return response.data;
    },

    googleLogin: async (code) => {
        const response = await api.post('/auth/google-login/', { code });
        return response.data;
    },

    setup2FA: async () => {
        const response = await api.post('/auth/2fa/setup/');
        return response.data;
    },

    verify2FA: async (otp) => {
        const response = await api.post('/auth/2fa/verify/', { otp });
        return response.data;
    },

    getUserProfile: async () => {
        // Assuming there's an endpoint to get current user info
        const response = await api.get('/auth/user/');
        return response.data;
    }
};

export default authService;
