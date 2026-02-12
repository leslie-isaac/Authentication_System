import { createContext, useState, useEffect, useContext } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        checkAuthStatus();
    }, []);

    const checkAuthStatus = async () => {
        try {
            // Try to fetch user profile to check if session is valid
            const userData = await authService.getUserProfile();
            setUser(userData);
            setIsAuthenticated(true);
        } catch (error) {
            setUser(null);
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        const data = await authService.login(email, password);
        if (data.user) {
            setUser(data.user);
            setIsAuthenticated(true);
        }
        return data; // Return data for handling 2FA or errors
    };

    const register = async (userData) => {
        return await authService.register(userData);
    };

    const logout = async () => {
        try {
            await authService.logout();
        } catch (error) {
            console.error('Logout error', error);
        } finally {
            setUser(null);
            setIsAuthenticated(false);
        }
    };

    const verify2FA = async (otp) => {
        const data = await authService.verify2FA(otp);
        if (data.user) {
            setUser(data.user);
            setIsAuthenticated(true);
        }
        return data;
    }

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            isAuthenticated,
            login,
            register,
            logout,
            verify2FA,
            checkAuthStatus
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
