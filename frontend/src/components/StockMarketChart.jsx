import React, { useState, useRef, useEffect, useMemo } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import CandlestickChartIcon from '@mui/icons-material/CandlestickChart';
import BarChartIcon from '@mui/icons-material/BarChart';
import TimelineIcon from '@mui/icons-material/Timeline';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import RAGAgentWidget from './RAGAgentWidget';

const ChartCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 26px 24px 20px;
  margin-bottom: 30px;
  box-shadow: 0 15px 35px -10px rgba(0, 0, 0, 0.5);
  position: relative;
  transition: all 0.2s ease;

  ${({ isFullScreen }) =>
    isFullScreen &&
    `
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    z-index: 99999 !important;
    border-radius: 0 !important;
    border: none !important;
    margin: 0 !important;
    padding: 24px 32px 30px !important;
    overflow-y: auto !important;
    background: #0b1120 !important;
  `}

  &:fullscreen {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100vw;
    height: 100vh;
    z-index: 99999;
    border-radius: 0;
    border: none;
    margin: 0;
    padding: 24px 32px 30px;
    overflow-y: auto;
    background: #0b1120;
  }
`;

const ChartHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 16px;
`;

const ModeTabs = styled.div`
  display: flex;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 4px;
  gap: 4px;
`;

const ModeButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: ${({ active }) => (active ? 'rgba(56, 189, 248, 0.15)' : 'transparent')};
  color: ${({ active }) => (active ? '#38bdf8' : '#94a3b8')};
  border: 1px solid ${({ active }) => (active ? 'rgba(56, 189, 248, 0.35)' : 'transparent')};
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.05);
  }
`;

const HeaderControls = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const FullscreenBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: ${({ active }) => (active ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.05)')};
  color: ${({ active }) => (active ? '#38bdf8' : '#94a3b8')};
  border: 1px solid ${({ active }) => (active ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)')};
  padding: 6px 13px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
    background: rgba(56, 189, 248, 0.15);
    border-color: #38bdf8;
  }
`;

const TimeframeRow = styled.div`
  display: flex;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 4px;
  gap: 2px;
`;

const TimeframeBtn = styled.button`
  background: ${({ active }) => (active ? '#10b981' : 'transparent')};
  color: ${({ active }) => (active ? '#ffffff' : '#94a3b8')};
  border: none;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
  }
`;

const HUDBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: rgba(15, 23, 42, 0.6);
  border-radius: 10px;
  margin-bottom: 16px;
  font-size: 13px;
  color: #94a3b8;
  flex-wrap: wrap;
  gap: 12px;
  border: 1px solid rgba(255, 255, 255, 0.04);

  strong {
    color: #f8fafc;
    font-weight: 700;
  }

  .green {
    color: #10b981;
    font-weight: 700;
  }

  .red {
    color: #ef4444;
    font-weight: 700;
  }
`;

const CanvasContainer = styled.div`
  position: relative;
  width: 100%;
  height: ${({ isFullScreen }) => (isFullScreen ? 'calc(100vh - 280px)' : '380px')};
  min-height: ${({ isFullScreen }) => (isFullScreen ? '460px' : '380px')};
  cursor: crosshair;
  transition: height 0.2s ease;
`;

const Canvas = styled.canvas`
  width: 100%;
  height: 100%;
  display: block;
`;

const IndicatorToggles = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 14px;
  flex-wrap: wrap;
`;

const IndicatorPill = styled.button`
  background: ${({ active }) => (active ? 'rgba(167, 139, 250, 0.15)' : 'rgba(255, 255, 255, 0.03)')};
  border: 1px solid ${({ active }) => (active ? '#a78bfa' : 'rgba(255, 255, 255, 0.08)')};
  color: ${({ active }) => (active ? '#c4b5fd' : '#94a3b8')};
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
  }
`;

const MarketDepthSection = styled.div`
  margin-top: 26px;
  padding-top: 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
`;

const DepthTitle = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: #f8fafc;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const DepthGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const DepthTable = styled.table`
  width: 100%;
  font-size: 12px;
  border-collapse: collapse;

  th {
    color: #64748b;
    font-weight: 600;
    text-align: right;
    padding: 6px 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);

    &:first-child {
      text-align: left;
    }
  }

  td {
    padding: 6px 8px;
    text-align: right;
    color: #cbd5e1;

    &:first-child {
      text-align: left;
    }
  }

  .bid-price {
    color: #10b981;
    font-weight: 700;
  }

  .ask-price {
    color: #ef4444;
    font-weight: 700;
  }
`;

const RatioBarWrapper = styled.div`
  margin-top: 14px;
`;

const RatioBar = styled.div`
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  display: flex;
  background: #0f172a;
`;

const RatioSegment = styled.div`
  width: ${({ pct }) => pct}%;
  background: ${({ color }) => color};
  height: 100%;
`;

const RatioLabels = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  margin-top: 6px;
  color: #94a3b8;

  .bids { color: #10b981; font-weight: 700; }
  .asks { color: #ef4444; font-weight: 700; }
`;

// Progressive live graph cadence: lock the active point into history and append a new point every 5 seconds (configurable)
export const PROGRESSION_INTERVAL_MS = 5000;

// Helper: Generate progressive real-time OHLC candlestick series matching current clock time
function generateCandles(basePrice, timeframe) {
  let count = 45;
  let volatility = 0.008;
  let drift = 0.0004;
  let stepMs = 60 * 1000;

  switch (timeframe) {
    case '1D':
      count = 50;
      volatility = 0.005;
      drift = 0.0002;
      stepMs = 60 * 1000; // 1-minute steps
      break;
    case '1W':
      count = 45;
      volatility = 0.01;
      drift = 0.0008;
      stepMs = 15 * 60 * 1000; // 15-minute steps
      break;
    case '1M':
      count = 30;
      volatility = 0.018;
      drift = 0.002;
      stepMs = 24 * 3600 * 1000; // 1-day steps
      break;
    case '1Y':
      count = 52;
      volatility = 0.03;
      drift = 0.004;
      stepMs = 7 * 24 * 3600 * 1000; // 1-week steps
      break;
    case '5Y':
    case 'ALL':
      count = 60;
      volatility = 0.045;
      drift = 0.008;
      stepMs = 30 * 24 * 3600 * 1000; // 1-month steps
      break;
    default:
      count = 35;
  }

  const candles = [];
  let currentPrice = basePrice * (1 - drift * count * 0.7);
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const seed = Math.sin((i + 1) * 997 + basePrice) * 10000;
    const rand = seed - Math.floor(seed);
    const rand2 = Math.cos((i + 1) * 331 + basePrice) - Math.floor(Math.cos((i + 1) * 331 + basePrice));

    const change = (rand - 0.47) * volatility * currentPrice;
    const open = currentPrice;
    const close = Math.max(1, open + change);
    const high = Math.max(open, close) + Math.abs(rand2) * volatility * 0.8 * currentPrice;
    const low = Math.min(open, close) - Math.abs(rand) * volatility * 0.8 * currentPrice;
    const volume = Math.floor(15000 + Math.abs(rand2) * 85000);

    const candleTimestamp = now - (count - 1 - i) * stepMs;
    const d = new Date(candleTimestamp);
    let label = '';
    if (timeframe === '1D') {
      label = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (timeframe === '1W') {
      label = `${d.toLocaleDateString([], { weekday: 'short' })} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (timeframe === '1M' || timeframe === '1Y') {
      label = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } else {
      label = d.toLocaleDateString([], { month: 'short', year: 'numeric' });
    }

    candles.push({
      timestamp: candleTimestamp,
      time: label,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume,
    });

    currentPrice = close;
  }

  if (candles.length > 0) {
    candles[candles.length - 1].close = basePrice;
    candles[candles.length - 1].high = Math.max(candles[candles.length - 1].high, basePrice);
    candles[candles.length - 1].low = Math.min(candles[candles.length - 1].low, basePrice);
    candles[candles.length - 1].timestamp = now;
  }

  return candles;
}

const StockMarketChart = ({ stock }) => {
  const basePrice = stock?.price || 185;
  const [chartMode, setChartMode] = useState('area'); // 'area', 'candle', 'volume'
  const [timeframe, setTimeframe] = useState('1D'); // '1D', '1W', '1M', '1Y', '5Y', 'ALL'
  const [showEMA, setShowEMA] = useState(true);
  const [showVolume, setShowVolume] = useState(true);
  const [showBaseline, setShowBaseline] = useState(true);
  const [hoverData, setHoverData] = useState(null);
  const [depthData, setDepthData] = useState(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [resizeKey, setResizeKey] = useState(0);

  const [baselinePrice, setBaselinePrice] = useState(() => {
    if (stock?.previous_close && Number(stock.previous_close) > 0) {
      return Number(stock.previous_close);
    }
    return basePrice;
  });

  const [candles, setCandles] = useState(() => generateCandles(basePrice, '1D'));

  // Keep baseline synchronized if stock updates
  useEffect(() => {
    if (stock?.previous_close && Number(stock.previous_close) > 0) {
      setBaselinePrice(Number(stock.previous_close));
    }
  }, [stock?.id, stock?.previous_close]);

  const canvasRef = useRef(null);
  const chartCardRef = useRef(null);

  // Synchronize fullscreen mode with browser fullscreen events & keypresses
  useEffect(() => {
    const handleFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullScreen(active);
      setResizeKey((k) => k + 1);
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullScreen) {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullScreen(false);
        setResizeKey((k) => k + 1);
      }
    };
    const handleResize = () => {
      setResizeKey((k) => k + 1);
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [isFullScreen]);

  const toggleFullScreen = () => {
    if (!isFullScreen) {
      if (chartCardRef.current?.requestFullscreen) {
        chartCardRef.current.requestFullscreen().catch(() => {});
      }
      setIsFullScreen(true);
    } else {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullScreen(false);
    }
    setTimeout(() => setResizeKey((k) => k + 1), 60);
  };

  // Initial baseline candle load (runs once per stock/timeframe to establish baseline history without wiping subsequent live chain)
  useEffect(() => {
    if (!stock?.id && !stock?.symbol && !stock?.name) return;
    let isMounted = true;
    const intervalMap = {
      '1D': '1m',
      '1W': '5m',
      '1M': '15m',
      '1Y': '1h',
      '5Y': '1d',
      'ALL': '1d',
    };
    const interval = intervalMap[timeframe] || '5m';

    const url = stock.id
      ? `/stock/${stock.id}/candles/?interval=${interval}&count=45`
      : `/stock/index/${encodeURIComponent(stock.symbol || stock.name)}/candles/?interval=${interval}&count=45`;

    axios
      .get(url)
      .then((res) => {
        if (isMounted && Array.isArray(res.data) && res.data.length > 0) {
          const parsed = res.data.map((c) => {
            const d = new Date(c.timestamp);
            let label = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            if (timeframe === '1Y' || timeframe === '5Y' || timeframe === 'ALL') {
              label = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
            }
            return {
              timestamp: d.getTime(),
              time: label,
              open: c.open,
              high: c.high,
              low: c.low,
              close: c.close,
              volume: c.volume,
            };
          });
          setCandles(parsed);
          if (!stock?.previous_close && parsed.length > 0) {
            setBaselinePrice(parsed[0].open);
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          setCandles(generateCandles(basePrice, timeframe));
        }
      });

    return () => {
      isMounted = false;
    };
  }, [stock?.id, stock?.symbol, stock?.name, timeframe]);

  // Fixed 5-second cadence: locks previous point into permanent history and appends a new progressive live point
  useEffect(() => {
    const timer = setInterval(() => {
      setCandles((prev) => {
        if (!prev || prev.length === 0) return prev;

        const now = Date.now();
        const last = prev[prev.length - 1];
        const d = new Date(now);
        const timeLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        // Previous point is now fixed in history!
        // Append a new progressive live point starting at the previous close
        const newPoint = {
          timestamp: now,
          time: timeLabel,
          open: last.close,
          high: last.close,
          low: last.close,
          close: last.close,
          volume: Math.floor(1000 + Math.random() * 2500),
        };

        const next = [...prev, newPoint];
        // Retain generous continuous history (80 points) so previous graph is never suddenly lost
        if (next.length > 80) {
          next.shift();
        }
        return next;
      });
    }, PROGRESSION_INTERVAL_MS);

    return () => clearInterval(timer);
  }, []);

  // Live tick updates: smoothly updates the active tip in place between 5-second interval locks
  useEffect(() => {
    if (!basePrice) return;
    setCandles((prev) => {
      if (!prev || prev.length === 0) return prev;
      const updated = [...prev];
      const tip = { ...updated[updated.length - 1] };
      tip.close = basePrice;
      tip.high = Math.max(tip.high, basePrice);
      tip.low = Math.min(tip.low, basePrice);
      updated[updated.length - 1] = tip;
      return updated;
    });
  }, [basePrice]);

  // Fetch real L2 Market Depth from Exchange
  useEffect(() => {
    if (!stock?.id) return;
    const fetchDepth = () => {
      axios
        .get(`/stock/${stock.id}/depth/`)
        .then((res) => {
          if (res.data && res.data.bids && res.data.asks) {
            setDepthData(res.data);
          }
        })
        .catch(() => {});
    };

    fetchDepth();
    const intervalId = setInterval(fetchDepth, 2500); // Live poll depth
    return () => clearInterval(intervalId);
  }, [stock?.id]);

  // Compute 20-period EMA
  const emaData = useMemo(() => {
    const k = 2 / (20 + 1);
    const ema = [];
    let prevEMA = candles[0]?.close || basePrice;

    candles.forEach((c) => {
      prevEMA = c.close * k + prevEMA * (1 - k);
      ema.push(parseFloat(prevEMA.toFixed(2)));
    });
    return ema;
  }, [candles, basePrice]);

  // Effective baseline reference price (prev close or starting open)
  const effectiveBaseline = baselinePrice || candles[0]?.open || basePrice;

  // Stats calculation
  const lastPrice = hoverData ? hoverData.close : (candles[candles.length - 1]?.close || basePrice);
  const periodDiff = lastPrice - effectiveBaseline;
  const periodDiffPct = ((periodDiff / effectiveBaseline) * 100).toFixed(2);
  const isPositive = periodDiff >= 0;

  // Render chart on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;

    // Handle high DPI displays
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Padding
    const padTop = 30;
    const padBottom = 45;
    const padLeft = 10;
    const padRight = 65;

    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    // Clear background
    ctx.clearRect(0, 0, width, height);

    if (candles.length === 0) return;

    // Find min and max price
    let minP = Math.min(...candles.map((c) => c.low));
    let maxP = Math.max(...candles.map((c) => c.high));
    if (showEMA) {
      minP = Math.min(minP, ...emaData);
      maxP = Math.max(maxP, ...emaData);
    }
    if (showBaseline) {
      minP = Math.min(minP, effectiveBaseline);
      maxP = Math.max(maxP, effectiveBaseline);
    }
    const rangeP = maxP - minP || 1;
    minP -= rangeP * 0.05;
    maxP += rangeP * 0.05;
    const adjustedRange = maxP - minP;

    // Max volume for volume bars
    const maxVol = Math.max(...candles.map((c) => c.volume)) || 1;

    // Coordinate helpers
    const getX = (idx) => padLeft + (idx / (candles.length - 1)) * chartW;
    const getY = (price) => padTop + chartH - ((price - minP) / adjustedRange) * chartH;

    // 1. Draw horizontal price grid lines and labels
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';

    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
      const p = minP + (i / gridLines) * adjustedRange;
      const y = getY(p);

      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      // Right axis price label
      ctx.fillText(`₹${p.toFixed(0)}`, width - padRight + 8, y + 4);
    }

    // 2. Draw vertical time grid lines and labels
    ctx.textAlign = 'center';
    const step = Math.ceil(candles.length / 6);
    for (let i = 0; i < candles.length; i += step) {
      const x = getX(i);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + chartH);
      ctx.stroke();

      // Time label on bottom axis
      ctx.fillText(candles[i].time, x, height - 15);
    }

    // 2.5 Draw Baseline Reference Dash Line (Reference threshold on which chart turns Green / Red)
    if (showBaseline) {
      const baseY = getY(effectiveBaseline);
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)'; // Distinct slate reference dashed line
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, baseY);
      ctx.lineTo(width - padRight, baseY);
      ctx.stroke();

      // Pill label on the left edge of the chart
      const baseLabel = `Baseline: ₹${effectiveBaseline.toFixed(2)}`;
      ctx.font = 'bold 10px sans-serif';
      const labelW = ctx.measureText(baseLabel).width;

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(padLeft + 8, baseY - 10, labelW + 14, 20);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft + 8, baseY - 10, labelW + 14, 20);

      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'left';
      ctx.fillText(baseLabel, padLeft + 15, baseY + 4);

      // Right Axis Baseline Badge
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(width - padRight + 2, baseY - 9, 60, 18);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.strokeRect(width - padRight + 2, baseY - 9, 60, 18);
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText(`₹${effectiveBaseline.toFixed(1)}`, width - padRight + 32, baseY + 4);

      ctx.restore();
    }

    // 3. Draw Volume Histogram at bottom (if enabled)
    if (showVolume || chartMode === 'volume') {
      const volH = chartH * 0.22;
      const barW = Math.max(2, (chartW / candles.length) * 0.65);

      candles.forEach((c, idx) => {
        const x = getX(idx);
        const bH = (c.volume / maxVol) * volH;
        const y = padTop + chartH - bH;

        ctx.fillStyle = c.close >= c.open ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(x - barW / 2, y, barW, bH);
      });
    }

    // 4. Draw Main Chart (Area or Candlestick)
    if (chartMode === 'area') {
      const baseY = getY(effectiveBaseline);
      const baseRatio = Math.max(0.001, Math.min(0.999, (baseY - padTop) / chartH));

      // Draw Gradient Area: lush green above dashed baseline, coral red below dashed baseline
      const grad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
      grad.addColorStop(Math.max(0, baseRatio - 0.02), 'rgba(16, 185, 129, 0.03)');
      grad.addColorStop(baseRatio, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(Math.min(1, baseRatio + 0.02), 'rgba(239, 68, 68, 0.03)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0.35)');

      ctx.beginPath();
      ctx.moveTo(getX(0), getY(candles[0].close));
      for (let i = 1; i < candles.length; i++) {
        const x = getX(i);
        const y = getY(candles[i].close);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(getX(candles.length - 1), padTop + chartH);
      ctx.lineTo(getX(0), padTop + chartH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Draw Main Line: Green above the dashed line, Red below the dashed line
      const lineGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
      lineGrad.addColorStop(0, '#10b981');
      lineGrad.addColorStop(Math.max(0, baseRatio - 0.005), '#10b981');
      lineGrad.addColorStop(Math.min(1, baseRatio + 0.005), '#ef4444');
      lineGrad.addColorStop(1, '#ef4444');

      ctx.beginPath();
      ctx.moveTo(getX(0), getY(candles[0].close));
      for (let i = 1; i < candles.length; i++) {
        ctx.lineTo(getX(i), getY(candles[i].close));
      }
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Pulsing dot at last point
      const lastX = getX(candles.length - 1);
      const lastY = getY(candles[candles.length - 1].close);
      ctx.beginPath();
      ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
      ctx.fillStyle = isPositive ? '#10b981' : '#ef4444';
      ctx.fill();
    } else if (chartMode === 'candle' || chartMode === 'volume') {
      // Draw Candlesticks
      const candleW = Math.max(3, (chartW / candles.length) * 0.7);

      candles.forEach((c, idx) => {
        const x = getX(idx);
        const isUp = c.close >= c.open;
        const color = isUp ? '#10b981' : '#ef4444';

        // Draw Wick
        ctx.beginPath();
        ctx.moveTo(x, getY(c.high));
        ctx.lineTo(x, getY(c.low));
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Draw Body
        const topY = getY(Math.max(c.open, c.close));
        const botY = getY(Math.min(c.open, c.close));
        const bodyH = Math.max(2, botY - topY);

        ctx.fillStyle = color;
        ctx.fillRect(x - candleW / 2, topY, candleW, bodyH);
      });
    }

    // 5. Draw EMA Line if enabled
    if (showEMA) {
      ctx.beginPath();
      ctx.moveTo(getX(0), getY(emaData[0]));
      for (let i = 1; i < emaData.length; i++) {
        ctx.lineTo(getX(i), getY(emaData[i]));
      }
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // 6. Draw Crosshair & Hover Tooltip if hovering
    if (hoverData) {
      const hX = getX(hoverData.index);
      const hY = getY(hoverData.close);

      // Vertical line
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hX, padTop);
      ctx.lineTo(hX, padTop + chartH);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(padLeft, hY);
      ctx.lineTo(width - padRight, hY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Point circle
      ctx.beginPath();
      ctx.arc(hX, hY, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isPositive ? '#10b981' : '#ef4444';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Y-axis badge
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(width - padRight + 2, hY - 10, 58, 20);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`₹${hoverData.close}`, width - padRight + 31, hY + 4);
    } else if (candles.length > 0) {
      // 7. Live Current Price Reference Line & X/Y badges when not hovering
      const curPrice = candles[candles.length - 1].close;
      const curY = getY(curPrice);
      const lastX = getX(candles.length - 1);

      // Dash line extending across chart at live price
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = isPositive ? 'rgba(16, 185, 129, 0.45)' : 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, curY);
      ctx.lineTo(width - padRight, curY);
      ctx.stroke();
      ctx.restore();

      // Right axis live price badge
      ctx.fillStyle = isPositive ? '#10b981' : '#ef4444';
      ctx.fillRect(width - padRight + 2, curY - 10, 60, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`₹${curPrice.toFixed(2)}`, width - padRight + 32, curY + 4);

      // Bottom axis live progressive time pill
      const lastTimeStr = candles[candles.length - 1].time || 'LIVE';
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lastX - 35, height - 26, 70, 18);
      ctx.strokeStyle = isPositive ? '#10b981' : '#ef4444';
      ctx.lineWidth = 1;
      ctx.strokeRect(lastX - 35, height - 26, 70, 18);
      ctx.fillStyle = isPositive ? '#34d399' : '#f87171';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lastTimeStr, lastX, height - 13);
    }
  }, [candles, chartMode, showEMA, showVolume, showBaseline, isPositive, hoverData, emaData, isFullScreen, resizeKey, effectiveBaseline]);

  // Handle mouse move for crosshair
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;

    const padLeft = 10;
    const padRight = 65;
    const chartW = width - padLeft - padRight;

    if (x >= padLeft && x <= width - padRight) {
      const ratio = (x - padLeft) / chartW;
      const idx = Math.min(candles.length - 1, Math.max(0, Math.round(ratio * (candles.length - 1))));
      setHoverData({
        ...candles[idx],
        index: idx,
      });
    }
  };

  const handleMouseLeave = () => {
    setHoverData(null);
  };

  // Market Depth Data (5 Best Bids & Asks) from Exchange
  const bids = depthData?.bids?.map((b) => ({ price: b.price.toFixed(2), orders: b.orders, qty: b.quantity })) || [
    { price: (basePrice - 0.2).toFixed(2), orders: 12, qty: 1450 },
    { price: (basePrice - 0.5).toFixed(2), orders: 8, qty: 2300 },
    { price: (basePrice - 0.8).toFixed(2), orders: 19, qty: 5800 },
    { price: (basePrice - 1.2).toFixed(2), orders: 31, qty: 8900 },
    { price: (basePrice - 1.7).toFixed(2), orders: 45, qty: 12400 },
  ];

  const asks = depthData?.asks?.map((a) => ({ price: a.price.toFixed(2), orders: a.orders, qty: a.quantity })) || [
    { price: (basePrice + 0.2).toFixed(2), orders: 9, qty: 1100 },
    { price: (basePrice + 0.45).toFixed(2), orders: 14, qty: 1850 },
    { price: (basePrice + 0.9).toFixed(2), orders: 22, qty: 4200 },
    { price: (basePrice + 1.4).toFixed(2), orders: 28, qty: 6700 },
    { price: (basePrice + 1.95).toFixed(2), orders: 50, qty: 14200 },
  ];

  const totalBidQty = bids.reduce((acc, b) => acc + b.qty, 0);
  const totalAskQty = asks.reduce((acc, a) => acc + a.qty, 0);
  const totalDepth = totalBidQty + totalAskQty;
  const bidPct = Math.round((totalBidQty / totalDepth) * 100);
  const askPct = 100 - bidPct;

  return (
    <ChartCard ref={chartCardRef} isFullScreen={isFullScreen}>
      <ChartHeader>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <ModeTabs>
            <ModeButton active={chartMode === 'area'} onClick={() => setChartMode('area')}>
              <TimelineIcon style={{ fontSize: 16 }} />
              Area Chart
            </ModeButton>
            <ModeButton active={chartMode === 'candle'} onClick={() => setChartMode('candle')}>
              <CandlestickChartIcon style={{ fontSize: 16 }} />
              Candlestick
            </ModeButton>
            <ModeButton active={chartMode === 'volume'} onClick={() => setChartMode('volume')}>
              <BarChartIcon style={{ fontSize: 16 }} />
              Volume Profile
            </ModeButton>
          </ModeTabs>
          {isFullScreen && (
            <span style={{ color: '#38bdf8', fontSize: 13, fontWeight: 700, paddingLeft: 4 }}>
              {stock?.name} • Pro Fullscreen View
            </span>
          )}
        </div>

        <HeaderControls>
          <TimeframeRow>
            {['1D', '1W', '1M', '1Y', '5Y', 'ALL'].map((tf) => (
              <TimeframeBtn
                key={tf}
                active={timeframe === tf}
                onClick={() => {
                  setTimeframe(tf);
                  setHoverData(null);
                }}
              >
                {tf}
              </TimeframeBtn>
            ))}
          </TimeframeRow>

          <FullscreenBtn
            active={isFullScreen}
            onClick={toggleFullScreen}
            title={isFullScreen ? "Exit Fullscreen Mode (Esc)" : "Expand Chart to Fullscreen"}
          >
            {isFullScreen ? (
              <>
                <FullscreenExitIcon style={{ fontSize: 18 }} />
                Exit Fullscreen
              </>
            ) : (
              <>
                <FullscreenIcon style={{ fontSize: 18 }} />
                Fullscreen
              </>
            )}
          </FullscreenBtn>
        </HeaderControls>
      </ChartHeader>

      <HUDBar>
        <div>
          <span>{hoverData ? `Time: ` : `Period Return (${timeframe}): `}</span>
          <strong>{hoverData ? hoverData.time : `${isPositive ? '+' : ''}₹${periodDiff.toFixed(2)}`}</strong>
          <span className={isPositive ? 'green' : 'red'} style={{ marginLeft: 6 }}>
            ({isPositive ? '+' : ''}{periodDiffPct}%)
          </span>
        </div>

        {hoverData ? (
          <div style={{ display: 'flex', gap: 14 }}>
            <span>O: <strong>₹{hoverData.open}</strong></span>
            <span>H: <strong>₹{hoverData.high}</strong></span>
            <span>L: <strong>₹{hoverData.low}</strong></span>
            <span>C: <strong>₹{hoverData.close}</strong></span>
            <span>Vol: <strong>{hoverData.volume ? hoverData.volume.toLocaleString() : '—'}</strong></span>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <span>Base: <strong style={{ color: '#94a3b8' }}>₹{effectiveBaseline.toFixed(2)}</strong></span>
            <span>High: <strong>₹{candles.length ? Math.max(...candles.map((c) => c.high)).toFixed(2) : basePrice.toFixed(2)}</strong></span>
            <span>Low: <strong>₹{candles.length ? Math.min(...candles.map((c) => c.low)).toFixed(2) : basePrice.toFixed(2)}</strong></span>
            <span>Latest: <strong style={{ color: '#38bdf8' }}>₹{basePrice.toFixed(2)}</strong></span>
            <span style={{ color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
              PROGRESSIVE STREAMING
            </span>
          </div>
        )}
      </HUDBar>

      <CanvasContainer isFullScreen={isFullScreen} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <Canvas ref={canvasRef} />
      </CanvasContainer>

      <IndicatorToggles>
        <IndicatorPill active={showBaseline} onClick={() => setShowBaseline(!showBaseline)}>
          <span style={{ width: 14, height: 0, borderTop: '2px dashed #94a3b8', display: 'inline-block' }} />
          Baseline Dash Line
        </IndicatorPill>

        <IndicatorPill active={showEMA} onClick={() => setShowEMA(!showEMA)}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#a78bfa' }} />
          20 EMA Line
        </IndicatorPill>

        <IndicatorPill active={showVolume} onClick={() => setShowVolume(!showVolume)}>
          <LayersOutlinedIcon style={{ fontSize: 14 }} />
          Volume Bars
        </IndicatorPill>
      </IndicatorToggles>

      {/* TradingView / Zerodha Market Depth Section */}
      <MarketDepthSection>
        <DepthTitle>
          <InfoOutlinedIcon style={{ fontSize: 16, color: '#38bdf8' }} />
          Market Depth & Order Book (Live Bids / Asks)
        </DepthTitle>

        <DepthGrid>
          <div>
            <div style={{ color: '#10b981', fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
              Best Buy Orders (Bids)
            </div>
            <DepthTable>
              <thead>
                <tr>
                  <th>Orders</th>
                  <th>Quantity</th>
                  <th>Bid Price</th>
                </tr>
              </thead>
              <tbody>
                {bids.map((b, i) => (
                  <tr key={i}>
                    <td>{b.orders}</td>
                    <td>{b.qty.toLocaleString()}</td>
                    <td className="bid-price">₹{b.price}</td>
                  </tr>
                ))}
              </tbody>
            </DepthTable>
          </div>

          <div>
            <div style={{ color: '#ef4444', fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
              Best Sell Orders (Asks)
            </div>
            <DepthTable>
              <thead>
                <tr>
                  <th>Ask Price</th>
                  <th>Quantity</th>
                  <th>Orders</th>
                </tr>
              </thead>
              <tbody>
                {asks.map((a, i) => (
                  <tr key={i}>
                    <td className="ask-price">₹{a.price}</td>
                    <td>{a.qty.toLocaleString()}</td>
                    <td>{a.orders}</td>
                  </tr>
                ))}
              </tbody>
            </DepthTable>
          </div>
        </DepthGrid>

        <RatioBarWrapper>
          <RatioBar>
            <RatioSegment color="#10b981" pct={bidPct} />
            <RatioSegment color="#ef4444" pct={askPct} />
          </RatioBar>
          <RatioLabels>
            <span className="bids">Total Buy Demand: {bidPct}% ({totalBidQty.toLocaleString()} shares)</span>
            <span className="asks">Total Sell Supply: {askPct}% ({totalAskQty.toLocaleString()} shares)</span>
          </RatioLabels>
        </RatioBarWrapper>
      </MarketDepthSection>

      {/* Floating RAG Agent inside Fullscreen Chart Container */}
      {isFullScreen && (
        <RAGAgentWidget isFullscreenOverlay={true} initialStock={stock} />
      )}
    </ChartCard>
  );
};

export default StockMarketChart;
