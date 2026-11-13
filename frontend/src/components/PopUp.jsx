import React, { useState, useEffect, useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import styled, { keyframes, css } from 'styled-components';
import useAxios from "../utils/useAxios";
import { useToast } from "../context/ToastContext";
import { LiveMarketContext } from "../context/LiveMarketContext";
import { useDematVerification } from '../context/DematVerificationContext';
import StockLogo, { getStockMeta } from './StockLogo';
import CloseIcon from '@mui/icons-material/Close';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import LaunchIcon from '@mui/icons-material/Launch';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.97) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
`;

const pulseGreen = keyframes`
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
  50% { transform: scale(1.02); box-shadow: 0 0 14px 2px rgba(16, 185, 129, 0.8); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
`;

const pulseRed = keyframes`
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
  50% { transform: scale(1.02); box-shadow: 0 0 14px 2px rgba(239, 68, 68, 0.8); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
`;

const radarPulse = keyframes`
  0% { transform: scale(0.95); opacity: 0.8; }
  50% { transform: scale(1.3); opacity: 0.3; }
  100% { transform: scale(0.95); opacity: 0.8; }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(11, 17, 32, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
`;

const DialogCard = styled.div`
  background: #111827;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  width: 100%;
  max-width: 440px;
  box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.05);
  animation: ${fadeIn} 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const CardHeader = styled.div`
  padding: 20px 22px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

const HeaderTitles = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const CompanyName = styled.h3`
  font-size: 17px;
  font-weight: 700;
  color: #f9fafb;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const PriceRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 3px;
  font-size: 13px;
  color: #94a3b8;
  font-weight: 500;
`;

const LivePrice = styled.span`
  color: ${({ isUp }) => (isUp ? '#34d399' : '#f87171')};
  font-weight: 800;
  transition: all 0.2s ease;
  animation: ${({ flash }) =>
    flash === 'up'
      ? css`${pulseGreen} 0.5s ease-out`
      : flash === 'down'
      ? css`${pulseRed} 0.5s ease-out`
      : 'none'};
`;

const ChangePill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-weight: 700;
  color: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
  font-size: 12px;
`;

const CloseButton = styled.button`
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  display: flex;
  padding: 6px;
  border-radius: 8px;
  transition: all 0.15s ease;
  flex-shrink: 0;

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.08);
  }
`;

const SideTabs = styled.div`
  display: flex;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(15, 23, 42, 0.6);
`;

const SideTab = styled.button`
  flex: 1;
  padding: 12px 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.5px;
  border: none;
  background: transparent;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
  color: ${({ active, side }) =>
    active ? (side === 'buy' ? '#10b981' : '#ef4444') : '#64748b'};

  &::after {
    content: '';
    position: absolute;
    bottom: -1px;
    left: 0;
    right: 0;
    height: 3px;
    background: ${({ active, side }) =>
      active ? (side === 'buy' ? '#10b981' : '#ef4444') : 'transparent'};
    transition: all 0.2s ease;
  }

  &:hover {
    color: ${({ side }) => (side === 'buy' ? '#34d399' : '#f87171')};
  }
`;

const Body = styled.div`
  padding: 20px 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const ProductPillsRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const ProductPill = styled.button`
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? '#38bdf8' : 'rgba(255, 255, 255, 0.12)')};
  background: ${({ active }) => (active ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.03)')};
  color: ${({ active }) => (active ? '#38bdf8' : '#94a3b8')};
  transition: all 0.15s ease;

  .sub {
    font-size: 10px;
    opacity: 0.75;
    margin-left: 3px;
  }

  &:hover {
    border-color: rgba(56, 189, 248, 0.5);
    color: #f1f5f9;
  }
`;

const FormGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
`;

const InputCol = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const InputLabel = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const HoldingTag = styled.span`
  font-size: 11px;
  color: #94a3b8;
  cursor: ${({ canClick }) => (canClick ? 'pointer' : 'default')};
  user-select: none;

  strong {
    color: ${({ hasShares }) => (hasShares ? '#10b981' : '#f87171')};
    font-weight: 700;
  }

  ${({ canClick }) =>
    canClick &&
    css`
      &:hover strong {
        text-decoration: underline;
        color: #38bdf8;
      }
    `}
`;

const StyledInput = styled.input`
  width: 100%;
  padding: 11px 13px;
  background: #0b1120;
  border: 1px solid ${({ hasError }) => (hasError ? '#ef4444' : 'rgba(255, 255, 255, 0.12)')};
  border-radius: 10px;
  color: #f8fafc;
  font-size: 14px;
  font-weight: 600;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: ${({ hasError }) => (hasError ? '#ef4444' : '#38bdf8')};
  }

  &:disabled {
    background: #0f172a;
    color: #64748b;
  }
`;

const MarketInputBox = styled.div`
  width: 100%;
  padding: 6px 10px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  transition: border-color 0.2s ease;
`;

const MarketLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  .at-market {
    color: #cbd5e1;
    font-size: 12px;
    font-weight: 700;
  }
`;

const LiveRadar = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
    box-shadow: 0 0 6px ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
    animation: ${radarPulse} 1.5s infinite ease-in-out;
  }
`;

const MarketBadge = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  padding: 4px 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
  background: ${({ isUp }) =>
    isUp ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)'};
  border: 1px solid
    ${({ isUp }) =>
      isUp ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'};

  animation: ${({ flash }) =>
    flash === 'up'
      ? css`${pulseGreen} 0.5s ease-out`
      : flash === 'down'
      ? css`${pulseRed} 0.5s ease-out`
      : 'none'};

  .price {
    font-size: 13px;
    font-weight: 800;
    color: ${({ isUp }) => (isUp ? '#34d399' : '#f87171')};
    line-height: 1.1;
  }

  .change {
    font-size: 10px;
    font-weight: 700;
    color: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
    margin-top: 1px;
  }
`;

const OrderTypeToggle = styled.div`
  display: flex;
  background: #0b1120;
  border-radius: 8px;
  padding: 2px;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const TypeBtn = styled.button`
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  background: ${({ active }) => (active ? '#38bdf8' : 'transparent')};
  color: ${({ active }) => (active ? '#0f172a' : '#94a3b8')};
  transition: all 0.15s ease;
`;

const AlertCard = styled.div`
  background: ${({ type }) =>
    type === 'error'
      ? 'rgba(239, 68, 68, 0.12)'
      : type === 'warning'
      ? 'rgba(245, 158, 11, 0.12)'
      : 'rgba(56, 189, 248, 0.10)'};
  border: 1px solid
    ${({ type }) =>
      type === 'error'
        ? 'rgba(239, 68, 68, 0.35)'
        : type === 'warning'
        ? 'rgba(245, 158, 11, 0.35)'
        : 'rgba(56, 189, 248, 0.35)'};
  border-radius: 12px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const AlertTitle = styled.div`
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 6px;
  color: ${({ type }) =>
    type === 'error' ? '#f87171' : type === 'warning' ? '#fbbf24' : '#38bdf8'};
`;

const AlertDesc = styled.div`
  font-size: 12px;
  line-height: 1.45;
  color: #cbd5e1;

  strong {
    color: #f8fafc;
  }
`;

const DepositLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 700;
  color: #38bdf8;
  text-decoration: underline;
  margin-top: 3px;

  &:hover {
    color: #7dd3fc;
  }
`;

const FooterBox = styled.div`
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 14px;
  margin-top: 2px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const FooterBalanceRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
`;

const BalanceLabel = styled.span`
  color: #94a3b8;
  .val {
    color: #f1f5f9;
    font-weight: 700;
    margin-left: 4px;
  }
`;

const ApproxReq = styled.span`
  color: #94a3b8;
  .val {
    color: ${({ hasFundDeficit }) => (hasFundDeficit ? '#f87171' : '#f1f5f9')};
    font-weight: 800;
    font-size: 15px;
    margin-left: 4px;
  }
`;

const PrimaryButton = styled.button`
  width: 100%;
  padding: 13px 20px;
  border-radius: 10px;
  border: none;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  color: white;
  transition: all 0.2s ease;
  letter-spacing: 0.5px;
  background: ${({ side, disabled }) =>
    disabled
      ? '#334155'
      : side === 'buy'
      ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
      : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'};

  &:hover {
    transform: ${({ disabled }) => (disabled ? 'none' : 'translateY(-1px)')};
    box-shadow: ${({ side, disabled }) =>
      disabled
        ? 'none'
        : side === 'buy'
        ? '0 8px 16px -4px rgba(16, 185, 129, 0.4)'
        : '0 8px 16px -4px rgba(239, 68, 68, 0.4)'};
  }

  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
    color: #94a3b8;
  }
`;

const VerificationAlert = styled.div`
  text-align: center;
  padding: 12px 4px 6px;
`;

const ActionSubmitBtn = styled.button`
  padding: 11px 18px;
  border-radius: 10px;
  border: none;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  color: white;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
`;

const CancelBtn = styled.button`
  padding: 11px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: #94a3b8;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.05);
  }
`;

export default function PopUp({ open, onClose, actionType, stockId, stock = null, client_id = null }) {
  const [stockData, setStockData] = useState(stock || null);
  const [side, setSide] = useState(actionType === 'sell' ? 'sell' : 'buy');
  const [productType, setProductType] = useState('delivery'); // delivery | intraday
  const [orderType, setOrderType] = useState('MARKET'); // MARKET | LIMIT
  const [quantity, setQuantity] = useState('1');
  const [limitPrice, setLimitPrice] = useState('');
  const [watchlistName, setWatchlistName] = useState('Favorites');
  const [existingWatchlists, setExistingWatchlists] = useState([]);
  const [selectedWatchlist, setSelectedWatchlist] = useState('Favorites');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [holdingQuantity, setHoldingQuantity] = useState(0);
  const [loadingPosition, setLoadingPosition] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const api = useAxios();
  const { showToast } = useToast();
  const { getLiveQuote, ticks, isMarketOpen } = useContext(LiveMarketContext) || {};
  const { isDematVerified, dematFunds, connectSandbox, connectLiveUpstox } = useDematVerification();

  // Reset side when opened
  useEffect(() => {
    if (actionType === 'sell') {
      setSide('sell');
    } else if (actionType === 'buy') {
      setSide('buy');
    }
  }, [actionType, open]);

  // Keep stockData updated from props or fetch if missing
  useEffect(() => {
    if (!open) return;
    if (stock) {
      setStockData(stock);
    } else if (stockId) {
      api
        .get(`/stock/${stockId}/`)
        .then((res) => {
          if (res.data) setStockData(res.data);
        })
        .catch(() => {});
    }
  }, [open, stock, stockId, api]);

  // Fetch user holding quantity for this specific stock
  useEffect(() => {
    if (!open || !stockId) return;
    setLoadingPosition(true);
    api
      .get(`/account/position/${stockId}/`)
      .then((res) => {
        if (res.data && typeof res.data.holding_quantity === 'number') {
          setHoldingQuantity(res.data.holding_quantity);
        }
      })
      .catch(() => {
        setHoldingQuantity(0);
      })
      .finally(() => {
        setLoadingPosition(false);
      });
  }, [open, stockId, api]);

  // Fetch user watchlists when adding to watchlist
  useEffect(() => {
    if (!open || actionType !== 'add') return;
    api
      .get('/account/my_watchlist/')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setExistingWatchlists(res.data);
          setSelectedWatchlist(res.data[0].name);
          setIsCreatingNew(false);
        } else {
          setExistingWatchlists([]);
          setSelectedWatchlist('Favorites');
          setIsCreatingNew(false);
        }
      })
      .catch(() => {
        setExistingWatchlists([]);
        setSelectedWatchlist('Favorites');
      });
  }, [open, actionType, api]);

  if (!open) return null;

  // Metadata & Live Pricing: Directly bound to real-time ticks
  const meta = getStockMeta(stockData?.name || (typeof stockId === 'string' ? stockId : ''));
  const sym = meta.symbol;
  const currentTick = (ticks && ticks[sym]) || null;
  const liveQuote = getLiveQuote ? getLiveQuote(stockData?.name || sym, stockData?.price || 0) : null;

  const currentMarketPrice = currentTick?.ltp ?? (liveQuote?.price || stockData?.price || 0);
  const dayChange = currentTick?.change !== undefined ? currentTick.change : (liveQuote?.change ?? (stockData?.change || 0));
  const pChange = currentTick?.p_change !== undefined ? currentTick.p_change : (liveQuote?.p_change ?? (stockData?.p_change || 0));
  const isUp = pChange >= 0;
  const flash = currentTick?.flash || liveQuote?.flash;

  // Valuation & Margin Requirement:
  const numericQty = Math.max(0, parseInt(quantity) || 0);
  const effectivePrice = orderType === 'MARKET' ? currentMarketPrice : (parseFloat(limitPrice) || currentMarketPrice || 0);
  const orderValuation = numericQty * effectivePrice;

  // Available Cash Margin
  const availableBalance = dematFunds?.availableMargin ?? dematFunds?.platformBalance ?? 0;

  // Required Funds / Margin:
  // - BUY Delivery: 100% full cash payment
  // - BUY Intraday: 20% margin (5x leverage)
  // - SELL Delivery: ₹0 cash needed, BUT user MUST have shares in Demat!
  // - SELL Intraday (Short): 20% intraday cash margin required (SEBI intraday rules)
  let requiredFunds = 0;
  let marginRatio = 1.0;

  if (side === 'buy') {
    if (productType === 'delivery') {
      requiredFunds = orderValuation;
      marginRatio = 1.0;
    } else {
      requiredFunds = orderValuation * 0.20; // 20% margin
      marginRatio = 0.20;
    }
  } else if (side === 'sell') {
    if (productType === 'delivery') {
      requiredFunds = 0; // Selling own shares
      marginRatio = 0.0;
    } else {
      requiredFunds = orderValuation * 0.20; // 20% intraday short margin
      marginRatio = 0.20;
    }
  }

  const hasFundDeficit = requiredFunds > availableBalance;
  const fundDeficit = Math.max(0, requiredFunds - availableBalance);

  // Validation rules for SELL
  const hasZeroHoldings = holdingQuantity === 0;
  const exceedsHoldings = numericQty > holdingQuantity;
  const isDeliverySellBlocked = side === 'sell' && productType === 'delivery' && (hasZeroHoldings || exceedsHoldings);
  const isIntradaySellBlocked = side === 'sell' && productType === 'intraday' && hasFundDeficit;
  const isBuyBlocked = side === 'buy' && hasFundDeficit;

  const isActionDisabled =
    actionType === 'add'
      ? submitting || (isCreatingNew && !newWatchlistName.trim())
      : submitting || numericQty <= 0 || isDeliverySellBlocked || isIntradaySellBlocked || isBuyBlocked;

  // Action Button Text
  let actionBtnText = side === 'buy' ? 'Buy' : 'Sell';
  if (submitting) {
    actionBtnText = 'Placing Order...';
  } else if (side === 'sell') {
    if (productType === 'delivery') {
      if (hasZeroHoldings) {
        actionBtnText = 'Cannot Sell (0 Shares in Demat)';
      } else if (exceedsHoldings) {
        actionBtnText = `Exceeds Holdings (Max ${holdingQuantity} Qty)`;
      } else {
        actionBtnText = `Sell ${numericQty} Shares (Delivery CNC)`;
      }
    } else {
      // Intraday Sell
      if (hasFundDeficit) {
        actionBtnText = `Insufficient Margin (Need ₹${fundDeficit.toFixed(2)} more)`;
      } else {
        actionBtnText = `Short Sell ${numericQty} Shares (Intraday MIS)`;
      }
    }
  } else if (side === 'buy') {
    if (hasFundDeficit) {
      actionBtnText = `Insufficient Funds (Need ₹${fundDeficit.toFixed(2)} more)`;
    } else {
      actionBtnText = `Buy ${numericQty} Shares (${productType === 'delivery' ? 'Delivery CNC' : 'Intraday MIS'})`;
    }
  }

  if (!isMarketOpen && !submitting && !hasFundDeficit && !isDeliverySellBlocked && actionType !== 'add') {
    actionBtnText += ' [AMO]';
  }

  const handleAction = async () => {
    if (isActionDisabled) return;
    setSubmitting(true);
    try {
      if (actionType === 'add') {
        const targetName = isCreatingNew
          ? (newWatchlistName.trim() || 'Favorites')
          : (selectedWatchlist || 'Favorites');

        const response = await api.post('/account/add_to_watchlist/', {
          stock_id: stockId,
          name: targetName,
        });
        showToast(response.data?.response || `Added ${meta.name} to "${targetName}" successfully!`, 'success');
        onClose();
        return;
      }

      if (isNaN(stockId) && stockId) {
        // Direct symbol trade for non-DB instruments
        const response = await api.post('/api/broker/order/', {
          symbol: String(stockId).toUpperCase(),
          quantity: numericQty,
          side: side.toUpperCase(),
          price: orderType === 'LIMIT' ? parseFloat(limitPrice) : 0,
          order_type: orderType,
          product_type: productType,
        });
        showToast(response.data?.message || `${side.toUpperCase()} order submitted successfully!`, 'success');
        onClose();
        return;
      } else if (side === 'buy') {
        const payload = {
          stock_id: stockId,
          quantity: numericQty,
          order_price: orderType === 'LIMIT' ? parseFloat(limitPrice) : 0,
          product_type: productType,
        };
        if (client_id) {
          payload.client = true;
          payload.client_id = client_id;
        }
        const response = await api.post('/account/buy_stock/', payload);
        showToast(response.data?.response || `Buy order executed successfully for ${numericQty} shares`, 'success');
      } else if (side === 'sell') {
        const payload = {
          stock_id: stockId,
          quantity: numericQty,
          order_price: orderType === 'LIMIT' ? parseFloat(limitPrice) : 0,
          product_type: productType,
        };
        if (client_id) {
          payload.client = true;
          payload.client_id = client_id;
        }
        const response = await api.post('/account/sell_stock/', payload);
        showToast(response.data?.response || `Sell order executed successfully for ${numericQty} shares`, 'success');
      }
      onClose();
    } catch (error) {
      console.error(error);
      const errText = error.response?.data?.error || error.response?.data?.response || 'Order could not be executed.';
      showToast(errText, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxVerify = async () => {
    setVerifying(true);
    await connectSandbox();
    setVerifying(false);
    showToast('Upstox Demat verified! Trading actions are now unlocked.', 'success');
  };

  return (
    <Overlay onClick={onClose}>
      <DialogCard onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <CardHeader>
          <HeaderLeft>
            <StockLogo name={stockData?.name || meta.symbol} size={40} />
            <HeaderTitles>
              <CompanyName title={meta.name}>{meta.name}</CompanyName>
              <PriceRow>
                <span>{meta.code}</span>
                <LivePrice isUp={isUp} flash={isMarketOpen ? flash : null}>
                  ₹{Number(currentMarketPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </LivePrice>
                <ChangePill isUp={isUp}>
                  {isUp ? <TrendingUpIcon style={{ fontSize: 13 }} /> : <TrendingDownIcon style={{ fontSize: 13 }} />}
                  {pChange > 0 ? '+' : ''}{Number(pChange).toFixed(2)}%
                </ChangePill>
                {!isMarketOpen && (
                  <span style={{ fontSize: 10, background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.35)', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                    CLOSED
                  </span>
                )}
              </PriceRow>
            </HeaderTitles>
          </HeaderLeft>
          <CloseButton onClick={onClose} aria-label="Close dialog">
            <CloseIcon fontSize="small" />
          </CloseButton>
        </CardHeader>

        {/* Watchlist View */}
        {actionType === 'add' ? (
          <Body>
            <InputCol>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <InputLabel style={{ margin: 0 }}>Select Watchlist</InputLabel>
                <span style={{ fontSize: 11, color: '#38bdf8', fontWeight: 600 }}>
                  Manage Watchlists
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4, marginBottom: 8 }}>
                {existingWatchlists.map((w) => {
                  const isInThisWl = w.stock && w.stock.some((s) => s.id === Number(stockId) || s.name === stockData?.name || (meta?.symbol && s.name && s.name.includes(meta.symbol)));
                  const isSelected = !isCreatingNew && selectedWatchlist === w.name;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setSelectedWatchlist(w.name);
                        setIsCreatingNew(false);
                      }}
                      style={{
                        padding: '7px 13px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: isSelected
                          ? '1px solid #10b981'
                          : isInThisWl
                          ? '1px solid rgba(245, 158, 11, 0.45)'
                          : '1px solid rgba(255, 255, 255, 0.12)',
                        background: isSelected
                          ? 'rgba(16, 185, 129, 0.18)'
                          : isInThisWl
                          ? 'rgba(245, 158, 11, 0.1)'
                          : 'rgba(255, 255, 255, 0.03)',
                        color: isSelected
                          ? '#34d399'
                          : isInThisWl
                          ? '#fbbf24'
                          : '#94a3b8',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      📁 {w.name} {isInThisWl ? '(✓ Added)' : `(${w.stock ? w.stock.length : 0})`}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(true)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: isCreatingNew
                      ? '1px solid #38bdf8'
                      : '1px dashed rgba(255, 255, 255, 0.25)',
                    background: isCreatingNew
                      ? 'rgba(56, 189, 248, 0.15)'
                      : 'transparent',
                    color: isCreatingNew ? '#38bdf8' : '#94a3b8',
                    transition: 'all 0.15s ease',
                  }}
                >
                  ➕ Create New Watchlist
                </button>
              </div>

              {isCreatingNew && (
                <div style={{ marginTop: 8 }}>
                  <InputLabel style={{ marginBottom: 4 }}>New Watchlist Name</InputLabel>
                  <StyledInput
                    type="text"
                    placeholder="e.g. Dividend Kings, High Growth, Tech"
                    value={newWatchlistName}
                    onChange={(e) => setNewWatchlistName(e.target.value)}
                    autoFocus
                  />
                </div>
              )}
            </InputCol>

            {(() => {
              const activeWlObj = existingWatchlists.find((w) => w.name === selectedWatchlist);
              const isAlreadyInActiveWl = !isCreatingNew && activeWlObj && activeWlObj.stock && activeWlObj.stock.some((s) => s.id === Number(stockId) || s.name === stockData?.name || (meta?.symbol && s.name && s.name.includes(meta.symbol)));

              return (
                <PrimaryButton
                  side={isAlreadyInActiveWl ? 'sell' : 'buy'}
                  onClick={async () => {
                    if (isActionDisabled) return;
                    setSubmitting(true);
                    try {
                      if (isAlreadyInActiveWl) {
                        const response = await api.post('/account/remove_from_watchlist/', {
                          stock_id: stockId,
                          watchlist_id: activeWlObj?.id,
                        });
                        showToast(response.data?.response || `Removed ${meta.name} from "${selectedWatchlist}"`, 'info');
                        onClose();
                        return;
                      }

                      const targetName = isCreatingNew
                        ? (newWatchlistName.trim() || 'Favorites')
                        : (selectedWatchlist || 'Favorites');

                      const response = await api.post('/account/add_to_watchlist/', {
                        stock_id: stockId,
                        name: targetName,
                      });
                      showToast(response.data?.response || `Added ${meta.name} to "${targetName}" successfully!`, 'success');
                      onClose();
                    } catch (error) {
                      console.error(error);
                      const errText = error.response?.data?.error || error.response?.data?.response || 'Could not update watchlist.';
                      showToast(errText, 'error');
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  disabled={isActionDisabled}
                  style={{ marginTop: 8 }}
                >
                  {submitting
                    ? 'Saving...'
                    : isCreatingNew
                    ? `Create & Add to "${newWatchlistName || 'New Watchlist'}"`
                    : isAlreadyInActiveWl
                    ? `Remove from "${selectedWatchlist}"`
                    : `Add to "${selectedWatchlist || 'Favorites'}"`}
                </PrimaryButton>
              );
            })()}
          </Body>
        ) : !isDematVerified ? (
          /* Demat Gate */
          <Body>
            <VerificationAlert>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: 'rgba(99, 102, 241, 0.15)',
                  border: '2px solid rgba(99, 102, 241, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                  color: '#818cf8',
                }}
              >
                <LockOutlinedIcon style={{ fontSize: 26 }} />
              </div>
              <h3 style={{ color: '#f8fafc', fontSize: 17, margin: '0 0 6px 0', fontWeight: 800 }}>
                Demat Verification Required
              </h3>
              <p style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.5, margin: '0 0 18px 0' }}>
                Unverified users have <strong>view-only access</strong>. Connect your Upstox Demat account to perform live trades.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <ActionSubmitBtn type="button" onClick={handleSandboxVerify} disabled={verifying}>
                  <FlashOnIcon fontSize="small" />
                  {verifying ? 'Verifying...' : 'Verify Now (Instant Sandbox)'}
                </ActionSubmitBtn>
                <CancelBtn type="button" onClick={connectLiveUpstox}>
                  <LaunchIcon fontSize="small" />
                  Connect Live Upstox OAuth
                </CancelBtn>
              </div>
            </VerificationAlert>
          </Body>
        ) : (
          /* Order Execution Mode (Zerodha Kite Style) */
          <>
            {/* BUY / SELL Switcher */}
            <SideTabs>
              <SideTab active={side === 'buy'} side="buy" onClick={() => setSide('buy')}>
                BUY
              </SideTab>
              <SideTab active={side === 'sell'} side="sell" onClick={() => setSide('sell')}>
                SELL
              </SideTab>
            </SideTabs>

            <Body>
              {!isMarketOpen && (
                <AlertCard type="warning" style={{ marginBottom: 12 }}>
                  <AlertTitle type="warning">
                    <span>🔴 Exchange Closed — AMO Active</span>
                  </AlertTitle>
                  <AlertDesc>
                    NSE market is closed (Normal trading hours: 09:15 AM - 03:30 PM IST). Your order will be placed as an <strong>After-Market Order (AMO)</strong> at the official close rate of ₹{Number(currentMarketPrice).toFixed(2)}.
                  </AlertDesc>
                </AlertCard>
              )}

              {/* Product Type (Delivery CNC vs Intraday MIS) */}
              <ProductPillsRow>
                <ProductPill
                  active={productType === 'delivery'}
                  onClick={() => setProductType('delivery')}
                  type="button"
                >
                  Delivery <span className="sub">CNC</span>
                </ProductPill>
                <ProductPill
                  active={productType === 'intraday'}
                  onClick={() => setProductType('intraday')}
                  type="button"
                >
                  Intraday <span className="sub">MIS (5x)</span>
                </ProductPill>
                <ProductPill
                  active={false}
                  type="button"
                  style={{ opacity: 0.5, cursor: 'not-allowed' }}
                  title="Margin Trading Facility (MTF)"
                >
                  MTF <span className="sub">3.2x</span>
                </ProductPill>
              </ProductPillsRow>

              {/* Form Grid: Qty + Price */}
              <FormGrid>
                {/* Quantity */}
                <InputCol>
                  <InputLabel>
                    <span>Qty NSE</span>
                    <HoldingTag
                      hasShares={holdingQuantity > 0}
                      canClick={holdingQuantity > 0 && side === 'sell'}
                      onClick={() => {
                        if (holdingQuantity > 0 && side === 'sell') {
                          setQuantity(String(holdingQuantity));
                        }
                      }}
                      title={side === 'sell' && holdingQuantity > 0 ? "Click to set max holding quantity" : "Shares currently held in Demat"}
                    >
                      Holding: <strong>{holdingQuantity} qty</strong>
                    </HoldingTag>
                  </InputLabel>
                  <StyledInput
                    type="number"
                    min="1"
                    placeholder="1"
                    value={quantity}
                    hasError={isDeliverySellBlocked && !hasZeroHoldings}
                    onChange={(e) => setQuantity(e.target.value)}
                    autoFocus
                  />
                </InputCol>

                {/* Price */}
                <InputCol>
                  <InputLabel>
                    <span>Price</span>
                    <OrderTypeToggle>
                      <TypeBtn
                        type="button"
                        active={orderType === 'MARKET'}
                        onClick={() => setOrderType('MARKET')}
                      >
                        Market
                      </TypeBtn>
                      <TypeBtn
                        type="button"
                        active={orderType === 'LIMIT'}
                        onClick={() => {
                          setOrderType('LIMIT');
                          if (!limitPrice && currentMarketPrice) {
                            setLimitPrice(Number(currentMarketPrice).toFixed(2));
                          }
                        }}
                      >
                        Limit
                      </TypeBtn>
                    </OrderTypeToggle>
                  </InputLabel>

                  {orderType === 'MARKET' ? (
                    <MarketInputBox>
                      <MarketLeft>
                        <span className="at-market">At market</span>
                        <LiveRadar isUp={isUp}>
                          <span className="dot" />
                          <span>LIVE TICK</span>
                        </LiveRadar>
                      </MarketLeft>
                      {currentMarketPrice > 0 && (
                        <MarketBadge isUp={isUp} flash={flash}>
                          <span className="price">
                            ₹{Number(currentMarketPrice).toFixed(2)}
                          </span>
                          <span className="change">
                            {dayChange >= 0 ? '+' : ''}{Number(dayChange).toFixed(2)} ({pChange >= 0 ? '+' : ''}{Number(pChange).toFixed(2)}%)
                          </span>
                        </MarketBadge>
                      )}
                    </MarketInputBox>
                  ) : (
                    <StyledInput
                      type="number"
                      step="0.05"
                      placeholder={currentMarketPrice ? Number(currentMarketPrice).toFixed(2) : '0.00'}
                      value={limitPrice}
                      onChange={(e) => setLimitPrice(e.target.value)}
                    />
                  )}
                </InputCol>
              </FormGrid>

              {/* Dynamic Alerts / Conditions */}
              {side === 'sell' && productType === 'delivery' && hasZeroHoldings && (
                <AlertCard type="error">
                  <AlertTitle type="error">
                    <ErrorOutlineIcon style={{ fontSize: 16 }} />
                    Zero Demat Holdings Available to Sell
                  </AlertTitle>
                  <AlertDesc>
                    You currently hold <strong>0 shares</strong> of {meta.name} in your Demat account. You cannot place a <strong>Delivery (CNC)</strong> sell order without owning shares.
                    <br />
                    Switch to <strong>Intraday (MIS)</strong> above if you wish to place an intraday short-sell position.
                  </AlertDesc>
                </AlertCard>
              )}

              {side === 'sell' && productType === 'delivery' && !hasZeroHoldings && exceedsHoldings && (
                <AlertCard type="warning">
                  <AlertTitle type="warning">
                    <WarningAmberIcon style={{ fontSize: 16 }} />
                    Order Exceeds Available Holdings
                  </AlertTitle>
                  <AlertDesc>
                    You hold <strong>{holdingQuantity} shares</strong> of {meta.name}, but entered <strong>{numericQty} shares</strong>. Please reduce order quantity.
                  </AlertDesc>
                </AlertCard>
              )}

              {side === 'sell' && productType === 'intraday' && (
                hasFundDeficit ? (
                  <AlertCard type="error">
                    <AlertTitle type="error">
                      <ErrorOutlineIcon style={{ fontSize: 16 }} />
                      Insufficient Intraday Short Margin
                    </AlertTitle>
                    <AlertDesc>
                      Intraday short-selling {numericQty} shares requires a minimum margin of <strong>₹{requiredFunds.toFixed(2)}</strong> (20%), but your available Demat cash balance is <strong>₹{availableBalance.toFixed(2)}</strong>.
                    </AlertDesc>
                    <DepositLink to="/profile">
                      <AccountBalanceWalletOutlinedIcon style={{ fontSize: 14 }} />
                      Add ₹{fundDeficit.toFixed(2)} to Upstox Demat Account →
                    </DepositLink>
                  </AlertCard>
                ) : (
                  <AlertCard type="info">
                    <AlertTitle type="info">
                      ⚡ Intraday Short Position Margin OK
                    </AlertTitle>
                    <AlertDesc>
                      Intraday margin of <strong>₹{requiredFunds.toFixed(2)}</strong> (20%) will be blocked from your Demat cash (Balance: ₹{availableBalance.toFixed(2)}). Must square-off by 3:20 PM.
                    </AlertDesc>
                  </AlertCard>
                )
              )}

              {side === 'buy' && hasFundDeficit && (
                <AlertCard type="error">
                  <AlertTitle type="error">
                    <ErrorOutlineIcon style={{ fontSize: 16 }} />
                    Insufficient Demat Cash Balance
                  </AlertTitle>
                  <AlertDesc>
                    This {productType === 'delivery' ? 'Delivery (CNC)' : 'Intraday (MIS)'} buy order requires <strong>₹{requiredFunds.toFixed(2)}</strong> ({productType === 'delivery' ? '100% Cash' : '20% Margin'}), but your available Demat cash is <strong>₹{availableBalance.toFixed(2)}</strong>.
                  </AlertDesc>
                  <DepositLink to="/profile">
                    <AccountBalanceWalletOutlinedIcon style={{ fontSize: 14 }} />
                    Deposit ₹{fundDeficit.toFixed(2)} via Upstox →
                  </DepositLink>
                </AlertCard>
              )}

              {/* Footer Margin & Approx Req */}
              <FooterBox>
                <FooterBalanceRow>
                  <BalanceLabel>
                    Balance:
                    <span className="val">
                      ₹{Number(availableBalance).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </BalanceLabel>
                  <ApproxReq hasFundDeficit={hasFundDeficit}>
                    {side === 'sell' && productType === 'delivery' ? (
                      <>
                        Holding avail.:
                        <span className="val">{holdingQuantity} shares</span>
                      </>
                    ) : (
                      <>
                        {productType === 'intraday' ? 'Margin req. (5x):' : 'Approx req.:'}
                        <span className="val">
                          ₹{Number(requiredFunds).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </>
                    )}
                  </ApproxReq>
                </FooterBalanceRow>

                <PrimaryButton
                  side={side}
                  onClick={handleAction}
                  disabled={isActionDisabled}
                >
                  {actionBtnText}
                </PrimaryButton>
              </FooterBox>
            </Body>
          </>
        )}
      </DialogCard>
    </Overlay>
  );
}
