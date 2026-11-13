import React, { useState, useEffect, useContext, useMemo } from 'react';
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
  gap: 18px;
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

const StyledInput = styled.input`
  width: 100%;
  padding: 11px 13px;
  background: #0b1120;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  color: #f8fafc;
  font-size: 14px;
  font-weight: 600;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #38bdf8;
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

const FooterBox = styled.div`
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 14px;
  margin-top: 4px;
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
    color: #f1f5f9;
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
  font-size: 15px;
  cursor: pointer;
  color: white;
  transition: all 0.2s ease;
  letter-spacing: 0.5px;
  background: ${({ side }) =>
    side === 'buy'
      ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
      : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'};

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 16px -4px ${({ side }) =>
      side === 'buy' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'};
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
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
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const api = useAxios();
  const { showToast } = useToast();
  const { getLiveQuote, ticks } = useContext(LiveMarketContext) || {};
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

  // Valuation Calculation:
  // When Market, price is current live market price (updates in real-time with tick feed)
  // When Limit, price is custom user entered limit price
  const effectivePrice = orderType === 'MARKET' ? currentMarketPrice : (parseFloat(limitPrice) || 0);
  const numericQty = parseFloat(quantity) || 0;
  const estimatedTotal = (numericQty * effectivePrice).toFixed(2);

  // Available Cash Margin
  const availableBalance = dematFunds?.availableMargin ?? dematFunds?.platformBalance ?? 0;

  const handleAction = async () => {
    setSubmitting(true);
    try {
      if (isNaN(stockId) && stockId) {
        // Direct symbol trade for non-DB instruments
        const response = await api.post('/api/broker/order/', {
          symbol: String(stockId).toUpperCase(),
          quantity: parseInt(quantity) || 1,
          side: side.toUpperCase(),
          price: orderType === 'LIMIT' ? parseFloat(limitPrice) : 0,
          order_type: orderType,
        });
        showToast(response.data?.message || `${side.toUpperCase()} order submitted successfully!`, 'success');
        onClose();
        return;
      }

      if (actionType === 'add') {
        const response = await api.post('/account/add_to_watchlist/', {
          stock_id: stockId,
          name: watchlistName || 'Favorites',
        });
        showToast(response.data?.response || 'Added to watchlist successfully', 'success');
      } else if (side === 'buy') {
        const payload = {
          stock_id: stockId,
          quantity: parseInt(quantity) || 1,
          order_price: orderType === 'LIMIT' ? parseFloat(limitPrice) : 0,
        };
        if (client_id) {
          payload.client = true;
          payload.client_id = client_id;
        }
        const response = await api.post('/account/buy_stock/', payload);
        showToast(response.data?.response || `Buy order executed successfully for ${quantity || 1} shares`, 'success');
      } else if (side === 'sell') {
        const payload = {
          stock_id: stockId,
          quantity: parseInt(quantity) || 1,
          order_price: orderType === 'LIMIT' ? parseFloat(limitPrice) : 0,
        };
        if (client_id) {
          payload.client = true;
          payload.client_id = client_id;
        }
        const response = await api.post('/account/sell_stock/', payload);
        showToast(response.data?.response || `Sell order executed successfully for ${quantity || 1} shares`, 'success');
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
                <LivePrice isUp={isUp} flash={flash}>
                  ₹{Number(currentMarketPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </LivePrice>
                <ChangePill isUp={isUp}>
                  {isUp ? <TrendingUpIcon style={{ fontSize: 13 }} /> : <TrendingDownIcon style={{ fontSize: 13 }} />}
                  {pChange > 0 ? '+' : ''}{Number(pChange).toFixed(2)}%
                </ChangePill>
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
              <InputLabel>Watchlist / Portfolio Name</InputLabel>
              <StyledInput
                type="text"
                placeholder="e.g. Blue Chips or Long Term"
                value={watchlistName}
                onChange={(e) => setWatchlistName(e.target.value)}
                autoFocus
              />
            </InputCol>
            <PrimaryButton side="buy" onClick={handleAction} disabled={submitting}>
              {submitting ? 'Saving...' : 'Save to Watchlist'}
            </PrimaryButton>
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
                  Intraday <span className="sub">MIS</span>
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
                  <InputLabel>Qty NSE</InputLabel>
                  <StyledInput
                    type="number"
                    min="1"
                    placeholder="1"
                    value={quantity}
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
                  <ApproxReq>
                    Approx req.:
                    <span className="val">
                      ₹{Number(estimatedTotal).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </ApproxReq>
                </FooterBalanceRow>

                <PrimaryButton side={side} onClick={handleAction} disabled={submitting}>
                  {submitting
                    ? 'Placing Order...'
                    : side === 'buy'
                    ? 'Buy'
                    : 'Sell'}
                </PrimaryButton>
              </FooterBox>
            </Body>
          </>
        )}
      </DialogCard>
    </Overlay>
  );
}
