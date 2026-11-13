import React, { createContext, useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

export const LiveMarketContext = createContext(null);

export const extractSymbol = (name) => {
  if (!name) return '';
  const match = name.match(/\(([^)]+)\)/);
  if (match) return match[1].trim().toUpperCase();
  return name.trim().toUpperCase();
};

export const LiveMarketProvider = ({ children }) => {
  const [ticks, setTicks] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const [isMarketOpen, setIsMarketOpen] = useState(false);
  const [marketSession, setMarketSession] = useState('CLOSED');
  const [marketStatusMessage, setMarketStatusMessage] = useState('Market Closed');
  const [lastTickTime, setLastTickTime] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const processTickBatch = useCallback((tickList, marketOpenOverride = null) => {
    if (!Array.isArray(tickList)) return;

    setTicks((prev) => {
      const next = { ...prev };
      const now = Date.now();

      tickList.forEach((t) => {
        const sym = t.symbol.toUpperCase();
        const prevTick = prev[sym];
        let flash = null;

        const effectiveMarketOpen = marketOpenOverride !== null ? marketOpenOverride : isMarketOpen;

        if (effectiveMarketOpen && prevTick && prevTick.ltp !== undefined) {
          if (t.ltp > prevTick.ltp) flash = 'up';
          else if (t.ltp < prevTick.ltp) flash = 'down';
        }

        next[sym] = {
          symbol: sym,
          ltp: t.ltp,
          change: t.change,
          p_change: t.p_change,
          volume: t.volume,
          open: t.open ?? prevTick?.open,
          high: t.high ?? (prevTick?.high ? Math.max(prevTick.high, t.ltp) : t.ltp),
          low: t.low ?? (prevTick?.low ? Math.min(prevTick.low, t.ltp) : t.ltp),
          close: t.close ?? prevTick?.close,
          vwap: t.vwap ?? prevTick?.vwap,
          upper_circuit: t.upper_circuit ?? prevTick?.upper_circuit,
          lower_circuit: t.lower_circuit ?? prevTick?.lower_circuit,
          yearly_high: t.yearly_high ?? prevTick?.yearly_high,
          yearly_low: t.yearly_low ?? prevTick?.yearly_low,
          timestamp: t.timestamp,
          flash: flash,
          lastUpdated: now,
        };
      });

      return next;
    });

    setLastTickTime(new Date().toLocaleTimeString());
  }, [isMarketOpen]);

  // Initial and periodic Market Status Check
  useEffect(() => {
    const fetchStatus = () => {
      axios
        .get('/api/v1/exchange/status')
        .then((res) => {
          if (res.data) {
            setIsMarketOpen(Boolean(res.data.is_open));
            setMarketSession(res.data.session || (res.data.is_open ? 'REGULAR_OPEN' : 'CLOSED'));
            setMarketStatusMessage(res.data.message || '');
          }
        })
        .catch(() => {});
    };

    fetchStatus();
    const statusTimer = setInterval(fetchStatus, 15000);
    return () => clearInterval(statusTimer);
  }, []);

  // Connect to Exchange WebSocket
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/ticks`;

    const connectWs = () => {
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.is_open !== undefined) {
              setIsMarketOpen(Boolean(data.is_open));
              setMarketSession(data.session || (data.is_open ? 'REGULAR_OPEN' : 'CLOSED'));
              setMarketStatusMessage(data.message || '');
            }
            if (data.type === 'TICK_BROADCAST' && Array.isArray(data.ticks)) {
              processTickBatch(data.ticks, Boolean(data.is_open));
            }
          } catch (err) {
            console.error('Error parsing tick message:', err);
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
          reconnectTimeoutRef.current = setTimeout(connectWs, 3000);
        };

        ws.onerror = () => {
          setIsConnected(false);
          try { ws.close(); } catch (_) {}
        };
      } catch (err) {
        setIsConnected(false);
        reconnectTimeoutRef.current = setTimeout(connectWs, 3000);
      }
    };

    connectWs();

    // Secondary HTTP fallback polling every 3s
    const pollInterval = setInterval(() => {
      axios
        .get('/api/v1/market/quotes')
        .then((res) => {
          if (res.data && Array.isArray(res.data.quotes)) {
            const batch = res.data.quotes.map((q) => ({
              symbol: q.symbol,
              ltp: q.last_price,
              change: q.change,
              p_change: q.p_change,
              volume: q.volume,
              open: q.open,
              high: q.high,
              low: q.low,
              close: q.close,
              vwap: q.vwap,
              upper_circuit: q.upper_circuit,
              lower_circuit: q.lower_circuit,
              yearly_high: q.yearly_high,
              yearly_low: q.yearly_low,
              timestamp: q.timestamp,
            }));
            processTickBatch(batch);
          }
        })
        .catch(() => {});
    }, 3000);

    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      clearInterval(pollInterval);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [processTickBatch]);

  // Helper for components to get the live price of any stock
  const getLiveQuote = useCallback(
    (nameOrSymbol, fallbackPrice = 0) => {
      const sym = extractSymbol(nameOrSymbol);
      const tick = ticks[sym];

      if (tick) {
        return {
          price: tick.ltp,
          change: tick.change,
          p_change: tick.p_change,
          volume: tick.volume,
          open: tick.open,
          high: tick.high ? Math.max(tick.high, tick.ltp) : tick.ltp,
          low: tick.low ? Math.min(tick.low, tick.ltp) : tick.ltp,
          close: tick.close,
          vwap: tick.vwap,
          upper_circuit: tick.upper_circuit,
          lower_circuit: tick.lower_circuit,
          yearly_high: tick.yearly_high,
          yearly_low: tick.yearly_low,
          flash: tick.flash,
          isUp: (tick.p_change || 0) >= 0,
          timestamp: tick.timestamp,
        };
      }

      return {
        price: fallbackPrice,
        change: 0,
        p_change: 0,
        volume: 0,
        flash: null,
        isUp: true,
        timestamp: null,
      };
    },
    [ticks]
  );

  return (
    <LiveMarketContext.Provider
      value={{
        ticks,
        isConnected,
        isMarketOpen,
        marketSession,
        marketStatusMessage,
        lastTickTime,
        getLiveQuote,
        extractSymbol,
      }}
    >
      {children}
    </LiveMarketContext.Provider>
  );
};

export default LiveMarketContext;
