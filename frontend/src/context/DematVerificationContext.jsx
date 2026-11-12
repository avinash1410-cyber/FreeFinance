import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import AuthContext from './AuthContext';

const DematVerificationContext = createContext();

export const useDematVerification = () => {
  return useContext(DematVerificationContext);
};

export const DematVerificationProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [isDematVerified, setIsDematVerified] = useState(false);
  const [dematAccount, setDematAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkVerification = useCallback(async () => {
    try {
      const token = localStorage.getItem('authTokens')
        ? JSON.parse(localStorage.getItem('authTokens')).access
        : null;

      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get('/api/broker/verification-status/', { headers });

      if (res.data) {
        setIsDematVerified(Boolean(res.data.is_demat_verified));
        setDematAccount({
          broker: res.data.broker_name,
          ucc: res.data.ucc,
          isSandbox: res.data.is_sandbox,
          isTrader: res.data.is_trader,
          isTraderVerified: res.data.is_trader_verified,
        });
      }
    } catch (err) {
      console.warn('[DematVerification] Could not fetch status, defaulting to view-only mode.');
      setIsDematVerified(false);
      setDematAccount(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkVerification();
  }, [user, checkVerification]);

  const connectSandbox = async () => {
    try {
      const token = localStorage.getItem('authTokens')
        ? JSON.parse(localStorage.getItem('authTokens')).access
        : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.post('/api/broker/sandbox-connect/', {}, { headers });
      await checkVerification();
      return true;
    } catch (e) {
      console.error('Error connecting sandbox:', e);
      return false;
    }
  };

  const connectLiveUpstox = async () => {
    try {
      const res = await axios.get('/api/broker/auth-url/?broker=UPSTOX');
      if (res.data.auth_url) {
        window.location.href = res.data.auth_url;
      }
    } catch (e) {
      console.error('Error getting auth URL:', e);
    }
  };

  const disconnectBroker = async () => {
    try {
      const token = localStorage.getItem('authTokens')
        ? JSON.parse(localStorage.getItem('authTokens')).access
        : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.post('/api/broker/disconnect/', {}, { headers });
      await checkVerification();
    } catch (e) {
      console.error('Error disconnecting broker:', e);
    }
  };

  const value = {
    isDematVerified,
    dematAccount,
    loading,
    viewOnly: !isDematVerified,
    checkVerification,
    connectSandbox,
    connectLiveUpstox,
    disconnectBroker,
  };

  return (
    <DematVerificationContext.Provider value={value}>
      {children}
    </DematVerificationContext.Provider>
  );
};

export default DematVerificationContext;
