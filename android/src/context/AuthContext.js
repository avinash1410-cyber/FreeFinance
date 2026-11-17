import React, { createContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../config/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [tokens, setTokens] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCustomerProfile = useCallback(async () => {
    try {
      const res = await api.get('/account/');
      if (res.data) {
        setCustomer(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch customer profile:', err);
    }
  }, []);

  // Initialize from AsyncStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedTokens = await AsyncStorage.getItem('freefinance_auth_tokens');
        const storedUser = await AsyncStorage.getItem('freefinance_user');

        if (storedTokens && storedUser) {
          const parsedTokens = JSON.parse(storedTokens);
          const parsedUser = JSON.parse(storedUser);
          setTokens(parsedTokens);
          setUser(parsedUser);
          // Fetch latest live customer wallet data
          await fetchCustomerProfile();
        }
      } catch (e) {
        console.warn('Failed to load stored auth session:', e);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [fetchCustomerProfile]);

  const login = async (username, password) => {
    try {
      const res = await api.post('/api/token/', { username, password });
      if (res.data?.access) {
        const authData = res.data;
        const userData = { username };
        setTokens(authData);
        setUser(userData);
        await AsyncStorage.setItem('freefinance_auth_tokens', JSON.stringify(authData));
        await AsyncStorage.setItem('freefinance_user', JSON.stringify(userData));
        await fetchCustomerProfile();
        return { success: true };
      }
      return { success: false, error: 'Invalid response from server' };
    } catch (err) {
      const msg = err.response?.data?.detail || 'Invalid username or password';
      return { success: false, error: msg };
    }
  };

  const register = async (username, email, phone, password) => {
    try {
      const res = await api.post('/account/register/', {
        username,
        email,
        phone,
        password,
      });
      if (res.status === 200 || res.status === 201) {
        // Automatically login after successful registration
        return await login(username, password);
      }
      return { success: false, error: 'Registration failed' };
    } catch (err) {
      const msg = err.response?.data?.response || err.response?.data?.error || 'Registration failed';
      return { success: false, error: msg };
    }
  };

  const logout = async () => {
    setUser(null);
    setTokens(null);
    setCustomer(null);
    await AsyncStorage.removeItem('freefinance_auth_tokens');
    await AsyncStorage.removeItem('freefinance_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        customer,
        loading,
        login,
        register,
        logout,
        fetchCustomerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
