import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from "react-router-dom";
import styled, { keyframes, css } from "styled-components";
import axios from "axios";
import { CircularProgress } from "@mui/material";
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import PopUp from '../components/PopUp';
import StockMarketChart from '../components/StockMarketChart';
import AuthContext from '../context/AuthContext';
import { LiveMarketContext } from '../context/LiveMarketContext';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import StockLogo, { getStockMeta } from '../components/StockLogo';
import useAxios from '../utils/useAxios';

export const Container = styled.div`
  display: flex;
  justify-content: flex-start;
  width: 100%;
`;

export const BlackBox = styled.div`
  background-color: #1e293b;
  color: white;
  padding: 24px;
  flex: 1;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
`;

export const BlackBox2 = styled.div`
  background-color: #1e293b;
  color: white;
  padding: 24px;
  width: 75%;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
`;

export const BlackBox3 = styled.div`
  background-color: #1e293b;
  color: white;
  padding: 24px;
  border-radius: 16px;
`;

export const Graph = styled.svg`
  width: 100%;
  height: 160px;
`;

export const Bar = styled.rect`
  fill: #10b981;
  rx: 4;
`;

export const Text = styled.text`
  fill: #94a3b8;
  font-size: 12px;
  text-anchor: middle;
`;

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

const Content = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

const StockHero = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 24px;
  margin-bottom: 30px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
`;

const TickerInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const ExchangeCode = styled.span`
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #38bdf8;
  font-size: 13px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
  letter-spacing: 0.5px;
`;

const BadgeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 6px;
`;

const SectorBadge = styled.span`
  background: rgba(148, 163, 184, 0.1);
  border: 1px solid rgba(148, 163, 184, 0.2);
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
`;

const LiveRadarBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: ${({ isClosed }) => (isClosed ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)')};
  border: 1px solid ${({ isClosed }) => (isClosed ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)')};
  color: ${({ isClosed }) => (isClosed ? '#f87171' : '#34d399')};
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  letter-spacing: 0.5px;

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${({ isClosed }) => (isClosed ? '#ef4444' : '#10b981')};
    box-shadow: 0 0 8px ${({ isClosed }) => (isClosed ? '#ef4444' : '#10b981')};
  }
`;

const Name = styled.h1`
  font-size: 28px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0;
  letter-spacing: -0.5px;
`;

const CapBadge = styled.span`
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  font-size: 13px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 6px;
`;

const PriceCol = styled.div`
  text-align: right;

  @media (max-width: 768px) {
    text-align: left;
  }
`;

const flashGreen = keyframes`
  0% { background-color: rgba(16, 185, 129, 0.45); color: #34d399; }
  100% { background-color: transparent; color: #ffffff; }
`;

const flashRed = keyframes`
  0% { background-color: rgba(239, 68, 68, 0.45); color: #f87171; }
  100% { background-color: transparent; color: #ffffff; }
`;

const Price = styled.div`
  font-size: 34px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: -1px;
  padding: 2px 8px;
  border-radius: 8px;
  display: inline-block;
  transition: all 0.25s ease;
  animation: ${({ flash }) =>
    flash === 'up'
      ? css`${flashGreen} 0.7s ease-out`
      : flash === 'down'
      ? css`${flashRed} 0.7s ease-out`
      : 'none'};
`;

const Change = styled.div`
  color: #10b981;
  font-size: 15px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: flex-end;

  @media (max-width: 768px) {
    justify-content: flex-start;
  }
`;

const ActionRow = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 30px;
`;

const BuyBtn = styled.button`
  background: #10b981;
  color: white;
  border: none;
  padding: 12px 28px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #059669;
  }
`;

const SellBtn = styled.button`
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
  padding: 12px 28px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(239, 68, 68, 0.25);
  }
`;

const WatchlistBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: ${({ inWatchlist }) =>
    inWatchlist ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.05)'};
  border: 1px solid
    ${({ inWatchlist }) =>
      inWatchlist ? '#f59e0b' : 'rgba(255, 255, 255, 0.15)'};
  color: ${({ inWatchlist }) => (inWatchlist ? '#fbbf24' : '#cbd5e1')};
  padding: 12px 22px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    color: #fbbf24;
    border-color: #f59e0b;
    background: rgba(245, 158, 11, 0.22);
    transform: translateY(-1px);
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  margin-bottom: 30px;

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 500px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 20px;
`;

const StatLabel = styled.div`
  font-size: 12px;
  text-transform: uppercase;
  color: #64748b;
  font-weight: 700;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
`;

const StatVal = styled.div`
  font-size: 20px;
  font-weight: 800;
  color: #f8fafc;
`;

const PerformanceBarsCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 22px 24px;
  margin-bottom: 30px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const RangeRow = styled.div`
  margin-bottom: 18px;

  &:last-child {
    margin-bottom: 0;
  }
`;

const RangeHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  margin-bottom: 8px;

  .label {
    color: #94a3b8;
    font-weight: 600;
    text-transform: uppercase;
    font-size: 11px;
    letter-spacing: 0.5px;
  }

  .extremes {
    display: flex;
    gap: 16px;
    color: #cbd5e1;
    font-weight: 700;

    .low { color: #ef4444; }
    .high { color: #10b981; }
  }
`;

const SliderTrack = styled.div`
  height: 8px;
  background: #0f172a;
  border-radius: 999px;
  position: relative;
  overflow: visible;
`;

const SliderFill = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: ${({ pct }) => Math.max(0, Math.min(100, pct))}%;
  background: linear-gradient(90deg, #ef4444 0%, #f59e0b 50%, #10b981 100%);
  border-radius: 999px;
  transition: width 0.35s ease;
`;

const SliderPin = styled.div`
  position: absolute;
  top: 50%;
  left: ${({ pct }) => Math.max(0, Math.min(100, pct))}%;
  transform: translate(-50%, -50%);
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #ffffff;
  border: 3px solid #38bdf8;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.8);
  transition: left 0.35s ease;
`;

const FundamentalsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);

  @media (max-width: 768px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const FundItem = styled.div`
  .f-label {
    font-size: 11px;
    color: #64748b;
    text-transform: uppercase;
    font-weight: 600;
  }
  .f-val {
    font-size: 15px;
    font-weight: 700;
    color: #f8fafc;
    margin-top: 2px;
  }
`;

const INDEX_METADATA = {
  'nifty-50': {
    id: 'nifty-50',
    isIndex: true,
    name: 'NIFTY 50 Benchmark Index (NIFTY)',
    symbol: 'NIFTY',
    ticker: '^NSEI',
    price: 24367.90,
    previous_close: 24169.50,
    change: 198.40,
    p_change: 0.82,
    low: 24280.10,
    high: 24420.50,
    yearly_low: 18837.85,
    yearly_high: 26277.35,
    open: 24210.00,
    close: 24169.50,
    volume: 342500000,
    vwap: 24340.20,
    market_cap: '₹245.8 L Cr',
    exchange: 'NSE',
    lot_size: 25,
  },
  'sensex': {
    id: 'sensex',
    isIndex: true,
    name: 'BSE SENSEX 30 Benchmark (SENSEX)',
    symbol: 'SENSEX',
    ticker: '^BSESN',
    price: 79824.15,
    previous_close: 79283.95,
    change: 540.20,
    p_change: 0.68,
    low: 79450.30,
    high: 79980.00,
    yearly_low: 63583.07,
    yearly_high: 85978.25,
    open: 79510.00,
    close: 79283.95,
    volume: 182000000,
    vwap: 79750.00,
    market_cap: '₹410.2 L Cr',
    exchange: 'BSE',
    lot_size: 10,
  },
  'bank-nifty': {
    id: 'bank-nifty',
    isIndex: true,
    name: 'NIFTY Bank Sectoral Index (BANKNIFTY)',
    symbol: 'BANKNIFTY',
    ticker: '^NSEBANK',
    price: 51840.60,
    previous_close: 52019.50,
    change: -178.90,
    p_change: -0.34,
    low: 51750.40,
    high: 52110.00,
    yearly_low: 42105.40,
    yearly_high: 54467.35,
    open: 52020.00,
    close: 52019.50,
    volume: 125000000,
    vwap: 51890.30,
    market_cap: '₹48.9 L Cr',
    exchange: 'NSE',
    lot_size: 15,
  },
  'nasdaq-100': {
    id: 'nasdaq-100',
    isIndex: true,
    name: 'NASDAQ 100 Technology Index (NASDAQ)',
    symbol: 'NASDAQ',
    ticker: '^NDX',
    price: 18421.30,
    previous_close: 18195.50,
    change: 225.80,
    p_change: 1.24,
    low: 18290.00,
    high: 18490.00,
    yearly_low: 14058.33,
    yearly_high: 20690.97,
    open: 18310.00,
    close: 18195.50,
    volume: 852000000,
    vwap: 18395.00,
    market_cap: '$22.4 T',
    exchange: 'NASDAQ',
    lot_size: 1,
  }
};
INDEX_METADATA['nifty'] = INDEX_METADATA['nifty-50'];
INDEX_METADATA['nifty50'] = INDEX_METADATA['nifty-50'];
INDEX_METADATA['banknifty'] = INDEX_METADATA['bank-nifty'];
INDEX_METADATA['nasdaq'] = INDEX_METADATA['nasdaq-100'];
INDEX_METADATA['nasdaq100'] = INDEX_METADATA['nasdaq-100'];

function ViewStock() {
  const { id } = useParams();
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openPopup, setOpenPopup] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [inWatchlist, setInWatchlist] = useState(false);

  const { user } = useContext(AuthContext);
  const { getLiveQuote, isMarketOpen } = useContext(LiveMarketContext) || {};
  const navigate = useNavigate();
  const api = useAxios();

  const checkWatchlistStatus = async () => {
    if (!user) return;
    try {
      const res = await api.get('/account/my_watchlist/');
      if (Array.isArray(res.data)) {
        const targetId = Number(stock?.id || id);
        const targetName = stock?.name || '';
        const found = res.data.some(
          (wl) =>
            wl.stock &&
            wl.stock.some(
              (s) => s.id === targetId || s.name === targetName || (stock?.symbol && s.symbol === stock?.symbol)
            )
        );
        setInWatchlist(found);
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    if (stock && user) {
      checkWatchlistStatus();
    }
  }, [stock, user]);

  useEffect(() => {
    const rawId = String(id || '').toLowerCase().trim();
    if (INDEX_METADATA[rawId]) {
      setStock(INDEX_METADATA[rawId]);
      setLoading(false);
      return;
    }

    const fetchStock = () => {
      axios
        .get(`/stock/${id}/`)
        .then((res) => {
          setStock(res.data);
        })
        .catch((err) => {
          console.error(err);
        })
        .finally(() => {
          setLoading(false);
        });
    };

    fetchStock();
    const timer = setInterval(fetchStock, 3000);
    return () => clearInterval(timer);
  }, [id]);

  const live = stock && getLiveQuote ? getLiveQuote(stock.name, stock.price) : null;
  const currentPrice = live?.price ? live.price : (stock?.price || 0);
  const currentPChange = live?.p_change !== undefined ? live.p_change : (stock?.p_change || 0);
  const currentChange = live?.change !== undefined ? live.change : (stock?.change || 0);
  const isUp = currentPChange >= 0;

  // Dynamic intraday & 52-week levels based on live streaming ticks & chart price
  const livePrice = Number(currentPrice || 0);

  // Today's range: dynamically tracks live chart price
  const baseLow = Number(live?.low ?? stock?.low ?? (livePrice * 0.98));
  const baseHigh = Number(live?.high ?? stock?.high ?? (livePrice * 1.02));
  const todayLow = Math.min(baseLow, livePrice);
  const todayHigh = Math.max(baseHigh, livePrice);
  const todayRangeDiff = todayHigh - todayLow;
  const todayPct = todayRangeDiff > 0
    ? Math.max(0, Math.min(100, ((livePrice - todayLow) / todayRangeDiff) * 100))
    : 50;

  // 52-Week range: dynamically tracks live chart price
  const baseYearlyLow = Number(live?.yearly_low ?? stock?.yearly_low ?? (livePrice * 0.72));
  const baseYearlyHigh = Number(live?.yearly_high ?? stock?.yearly_high ?? (livePrice * 1.45));
  const yearlyLow = Math.min(baseYearlyLow, todayLow);
  const yearlyHigh = Math.max(baseYearlyHigh, todayHigh);
  const yearlyRangeDiff = yearlyHigh - yearlyLow;
  const yearlyPct = yearlyRangeDiff > 0
    ? Math.max(0, Math.min(100, ((livePrice - yearlyLow) / yearlyRangeDiff) * 100))
    : 50;

  // Circuit limits & reference prices
  const openPrice = Number(live?.open ?? stock?.open ?? livePrice);
  const previousClose = Number(live?.close ?? stock?.close ?? stock?.previous_close ?? livePrice);
  const upperCircuit = Number(live?.upper_circuit ?? stock?.upper_circuit ?? (previousClose * 1.10));
  const lowerCircuit = Number(live?.lower_circuit ?? stock?.lower_circuit ?? (previousClose * 0.90));
  const liveVwap = Number(live?.vwap ?? stock?.vwap ?? livePrice);
  const liveVolume = Number(live?.volume ?? stock?.volume ?? 0);

  const handleOpenPopup = (type) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setActionType(type);
    setOpenPopup(true);
  };

  const getTicker = (name) => {
    if (!name) return 'STK';
    const match = name.match(/\(([^)]+)\)/);
    if (match) return match[1];
    return name.slice(0, 4).toUpperCase();
  };

  return (
    <Page>
      <Announcement />
      <Navbar />

      <Content>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
            <CircularProgress style={{ color: '#10b981' }} />
          </div>
        ) : stock ? (
          <>
            {(() => {
              const meta = getStockMeta(stock.name || stock.symbol || '');
              return (
                <>
                  <StockHero>
                    <TickerInfo>
                      <StockLogo name={stock.name || stock.symbol} size={64} />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <Name>{meta.name}</Name>
                          <ExchangeCode>{meta.code}</ExchangeCode>
                        </div>
                        <BadgeRow>
                          <CapBadge>Market Cap: {stock.market_cap || 'Large Cap'}</CapBadge>
                          {meta.sector && <SectorBadge>{meta.sector}</SectorBadge>}
                          <LiveRadarBadge isClosed={!isMarketOpen}>
                            {isMarketOpen ? 'LIVE NSE' : 'MARKET CLOSED'}
                          </LiveRadarBadge>
                        </BadgeRow>
                      </div>
                    </TickerInfo>

                    <PriceCol>
                      <Price flash={isMarketOpen ? live?.flash : null}>
                        ₹{Number(currentPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Price>
                      <Change style={{ color: isUp ? '#10b981' : '#ef4444' }}>
                        {isUp ? <TrendingUpIcon style={{ fontSize: 18 }} /> : <TrendingDownIcon style={{ fontSize: 18 }} />}
                        {isUp ? '+' : ''}{Number(currentPChange).toFixed(2)}% ({Number(currentChange).toFixed(2)})
                      </Change>
                    </PriceCol>
                  </StockHero>

                  <ActionRow>
                    <BuyBtn onClick={() => handleOpenPopup('buy')}>
                      {isMarketOpen
                        ? (stock.isIndex ? `Trade Call / Long ${stock.symbol}` : 'Buy Stock')
                        : (stock.isIndex ? `Trade Call / Long (AMO)` : 'Buy Stock (AMO)')}
                    </BuyBtn>
                    <SellBtn onClick={() => handleOpenPopup('sell')}>
                      {isMarketOpen
                        ? (stock.isIndex ? `Trade Put / Short ${stock.symbol}` : 'Sell Position')
                        : (stock.isIndex ? `Trade Put / Short (AMO)` : 'Sell Position (AMO)')}
                    </SellBtn>
                    <WatchlistBtn
                      inWatchlist={inWatchlist}
                      onClick={() => handleOpenPopup('add')}
                      title={inWatchlist ? "In Watchlist (Click to manage)" : "Add to Watchlist"}
                    >
                      {inWatchlist ? (
                        <>
                          <BookmarkIcon style={{ fontSize: 18, color: '#f59e0b' }} />
                          <span>In Watchlist</span>
                        </>
                      ) : (
                        <>
                          <BookmarkBorderIcon style={{ fontSize: 18 }} />
                          <span>Add to Watchlist</span>
                        </>
                      )}
                    </WatchlistBtn>
                  </ActionRow>
                </>
              );
            })()}

            <StatsGrid>
              <StatCard>
                <StatLabel>Market Cap</StatLabel>
                <StatVal>{stock.market_cap || '2.5T'}</StatVal>
              </StatCard>
              <StatCard>
                <StatLabel>52-Week Range</StatLabel>
                <StatVal>₹{yearlyLow.toFixed(0)} - ₹{yearlyHigh.toFixed(0)}</StatVal>
              </StatCard>
              <StatCard>
                <StatLabel>Live Volume</StatLabel>
                <StatVal>{liveVolume ? `${(liveVolume / 1000).toFixed(1)}k Shares` : '380k Shares'}</StatVal>
              </StatCard>
              <StatCard>
                <StatLabel>VWAP</StatLabel>
                <StatVal>₹{liveVwap.toFixed(2)}</StatVal>
              </StatCard>
            </StatsGrid>

            {/* TradingView / Groww / Zerodha Interactive Real-Time Chart Suite */}
            <StockMarketChart stock={{ ...stock, price: currentPrice, previous_close: previousClose }} />

            {/* Groww & Zerodha Style Performance & Key Levels */}
            <PerformanceBarsCard>
              <div style={{ fontWeight: 800, fontSize: 16, color: '#f8fafc', marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span>Performance & Intraday Levels (Live Exchange Feed)</span>
                <span style={{ fontSize: 12, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                  Live Sync (₹{livePrice.toFixed(2)})
                </span>
              </div>

              <RangeRow>
                <RangeHeader>
                  <span className="label">Today's Range</span>
                  <div className="extremes">
                    <span>Low: <strong className="low">₹{todayLow.toFixed(2)}</strong></span>
                    <span style={{ color: '#38bdf8', fontWeight: 700, fontSize: 12 }}>
                      LTP: <strong>₹{livePrice.toFixed(2)}</strong>
                    </span>
                    <span>High: <strong className="high">₹{todayHigh.toFixed(2)}</strong></span>
                  </div>
                </RangeHeader>
                <SliderTrack>
                  <SliderFill pct={todayPct} />
                  <SliderPin pct={todayPct} title={`Current: ₹${livePrice.toFixed(2)} (${todayPct.toFixed(1)}%)`} />
                </SliderTrack>
              </RangeRow>

              <RangeRow style={{ marginTop: 18 }}>
                <RangeHeader>
                  <span className="label">52-Week Range</span>
                  <div className="extremes">
                    <span>52W Low: <strong className="low">₹{yearlyLow.toFixed(2)}</strong></span>
                    <span style={{ color: '#38bdf8', fontWeight: 700, fontSize: 12 }}>
                      LTP: <strong>₹{livePrice.toFixed(2)}</strong>
                    </span>
                    <span>52W High: <strong className="high">₹{yearlyHigh.toFixed(2)}</strong></span>
                  </div>
                </RangeHeader>
                <SliderTrack>
                  <SliderFill pct={yearlyPct} />
                  <SliderPin pct={yearlyPct} title={`52W Current: ₹${livePrice.toFixed(2)} (${yearlyPct.toFixed(1)}%)`} />
                </SliderTrack>
              </RangeRow>

              <FundamentalsGrid>
                <FundItem>
                  <div className="f-label">Open Price</div>
                  <div className="f-val">₹{openPrice.toFixed(2)}</div>
                </FundItem>
                <FundItem>
                  <div className="f-label">Previous Close</div>
                  <div className="f-val">₹{previousClose.toFixed(2)}</div>
                </FundItem>
                <FundItem>
                  <div className="f-label">Upper Circuit (+10%)</div>
                  <div className="f-val" style={{ color: '#10b981' }}>₹{upperCircuit.toFixed(2)}</div>
                </FundItem>
                <FundItem>
                  <div className="f-label">Lower Circuit (-10%)</div>
                  <div className="f-val" style={{ color: '#ef4444' }}>₹{lowerCircuit.toFixed(2)}</div>
                </FundItem>
              </FundamentalsGrid>
            </PerformanceBarsCard>

            <PopUp
              open={openPopup}
              onClose={() => {
                setOpenPopup(false);
                checkWatchlistStatus();
              }}
              actionType={actionType}
              stockId={stock.id || stock.symbol || id}
              stock={stock}
            />
          </>
        ) : (
          <p style={{ color: '#64748b', textAlign: 'center', padding: '60px 0' }}>
            Stock not found.
          </p>
        )}
      </Content>

      <Footer />
    </Page>
  );
}

export default ViewStock;
