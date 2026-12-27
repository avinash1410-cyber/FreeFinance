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
  const [dematFunds, setDematFunds] = useState({ availableMargin: 0, usedMargin: 0, payinAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingFunds, setLoadingFunds] = useState(false);

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('authTokens')
      ? JSON.parse(localStorage.getItem('authTokens')).access
      : null;
    return token ? { Authorization: `Bearer ${token}` } : null;
  }, []);

  const fetchFunds = useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers) {
      return;
    }
    try {
      setLoadingFunds(true);
      const res = await axios.get('/api/broker/funds/', { headers });
      if (res.data && res.data.funds) {
        const equity = res.data.funds.equity || {};
        const newMargin = Number(equity.available_margin || 0);
        const newUsed = Number(equity.used_margin || 0);
        const newPayin = Number(equity.payin_amount || 0);

        setDematFunds((prev) => {
          // If funds increased from previous value, user just deposited money!
          if (prev && prev.availableMargin < newMargin && prev.availableMargin >= 0) {
            console.log(`[Upstox] Deposit detected! New Available Margin: ₹${newMargin}`);
          }
          return {
            availableMargin: newMargin,
            usedMargin: newUsed,
            payinAmount: newPayin,
            equity: equity,
            commodity: res.data.funds.commodity || {},
            platformBalance: res.data.platform_balance || 0,
            accountHolder: res.data.account_holder,
            broker: res.data.broker,
            ucc: res.data.ucc,
          };
        });
      }
    } catch (e) {
      console.warn('[DematVerification] Could not fetch live funds:', e);
    } finally {
      setLoadingFunds(false);
    }
  }, [getAuthHeaders]);

  const checkVerification = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      if (!headers) {
        setIsDematVerified(false);
        setDematAccount(null);
        setDematFunds({ availableMargin: 0, usedMargin: 0, payinAmount: 0 });
        return;
      }

      const res = await axios.get('/api/broker/verification-status/', { headers });

      if (res.data) {
        const verified = Boolean(res.data.is_demat_verified);
        setIsDematVerified(verified);
        setDematAccount({
          broker: res.data.broker_name,
          ucc: res.data.ucc,
          accountHolder: res.data.broker_user_name,
          isSandbox: res.data.is_sandbox,
          isTrader: res.data.is_trader,
          isTraderVerified: res.data.is_trader_verified,
        });

        if (verified) {
          fetchFunds();
        }
      }
    } catch (err) {
      console.warn('[DematVerification] Could not fetch status, defaulting to view-only mode.');
      setIsDematVerified(false);
      setDematAccount(null);
    } finally {
      setLoading(false);
    }
  }, [fetchFunds, getAuthHeaders]);

  // Window focus listener and periodic polling for real-time fund deposits
  useEffect(() => {
    checkVerification();

    // Auto-refresh funds whenever user switches back to this tab
    const handleFocus = () => {
      fetchFunds();
    };
    window.addEventListener('focus', handleFocus);

    // Poll every 15 seconds to detect live Upstox deposits in background
    const interval = setInterval(() => {
      fetchFunds();
    }, 15000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [user, checkVerification, fetchFunds]);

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
      const headers = getAuthHeaders();
      if (!headers) {
        window.location.href = '/login';
        return;
      }
      const res = await axios.get('/api/broker/auth-url/?broker=UPSTOX', { headers });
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
    dematFunds,
    loadingFunds,
    loading,
    viewOnly: !isDematVerified,
    checkVerification,
    fetchFunds,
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
