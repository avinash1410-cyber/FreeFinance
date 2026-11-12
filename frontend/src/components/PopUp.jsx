import React, { useState } from 'react';
import styled, { keyframes } from 'styled-components';
import useAxios from "../utils/useAxios";
import { useToast } from "../context/ToastContext";
import CloseIcon from '@mui/icons-material/Close';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import BookmarkBorderOutlinedIcon from '@mui/icons-material/BookmarkBorderOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import LaunchIcon from '@mui/icons-material/Launch';
import { useDematVerification } from '../context/DematVerificationContext';

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(11, 17, 32, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
`;

const DialogCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  width: 100%;
  max-width: 440px;
  padding: 28px 26px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
  animation: ${fadeIn} 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  position: relative;
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
`;

const TitleCol = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const IconBadge = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ actionType }) =>
    actionType === 'buy'
      ? 'rgba(16, 185, 129, 0.15)'
      : actionType === 'sell'
      ? 'rgba(239, 68, 68, 0.15)'
      : 'rgba(56, 189, 248, 0.15)'};
  color: ${({ actionType }) =>
    actionType === 'buy'
      ? '#10b981'
      : actionType === 'sell'
      ? '#ef4444'
      : '#38bdf8'};
`;

const Title = styled.h3`
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0;
`;

const Subtitle = styled.div`
  font-size: 12px;
  color: #94a3b8;
  margin-top: 2px;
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

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.08);
  }
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
`;

const Label = styled.label`
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const StyledInput = styled.input`
  width: 100%;
  padding: 12px 14px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #f8fafc;
  font-size: 14px;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #38bdf8;
  }

  &:disabled {
    background: #182234;
    color: #64748b;
  }
`;

const TotalBox = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #0f172a;
  padding: 14px 16px;
  border-radius: 10px;
  border: 1px dashed rgba(255, 255, 255, 0.12);
  margin-top: 8px;
  margin-bottom: 22px;
`;

const TotalLabel = styled.span`
  color: #94a3b8;
  font-size: 13px;
  font-weight: 500;
`;

const TotalVal = styled.span`
  font-size: 18px;
  font-weight: 800;
  color: #f8fafc;
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 12px;
`;

const ActionSubmitBtn = styled.button`
  flex: 1;
  padding: 12px 20px;
  border-radius: 10px;
  border: none;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  color: white;
  transition: all 0.2s ease;
  background: ${({ actionType }) =>
    actionType === 'buy'
      ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
      : actionType === 'sell'
      ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
      : 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)'};

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 16px -4px ${({ actionType }) =>
      actionType === 'buy'
        ? 'rgba(16, 185, 129, 0.4)'
        : actionType === 'sell'
        ? 'rgba(239, 68, 68, 0.4)'
        : 'rgba(2, 132, 199, 0.4)'};
  }
`;

const CancelBtn = styled.button`
  padding: 12px 18px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: #94a3b8;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.05);
  }
`;

function PopUp({ open, onClose, actionType, stockId, client_id = null }) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [total, setTotal] = useState('0.00');
  const [submitting, setSubmitting] = useState(false);

  const api = useAxios();
  const { showToast } = useToast();
  const { isDematVerified, connectSandbox, connectLiveUpstox } = useDematVerification();
  const [verifying, setVerifying] = useState(false);

  if (!open) return null;

  const handleSandboxVerify = async () => {
    setVerifying(true);
    await connectSandbox();
    setVerifying(false);
    showToast('Upstox Demat verified! Trading actions are now unlocked.', 'success');
  };

  const handleAction = async () => {
    setSubmitting(true);
    try {
      if (isNaN(stockId) && stockId) {
        // Direct Broker execution for Indices & Non-DB symbols
        const response = await api.post('/api/broker/order/', {
          symbol: String(stockId).toUpperCase(),
          quantity: quantity || 1,
          side: actionType === 'buy' ? 'BUY' : 'SELL',
          price: price || 0,
          order_type: price ? 'LIMIT' : 'MARKET'
        });
        showToast(response.data?.message || `${actionType.toUpperCase()} order submitted successfully for ${stockId}!`, 'success');
        onClose();
        return;
      }

      if (actionType === 'add') {
        const response = await api.post('/account/add_to_watchlist/', {
          stock_id: stockId,
          name: name || 'Favorites',
        });
        showToast(response.data?.response || 'Added to watchlist successfully', 'success');
      } else if (actionType === 'buy') {
        const payload = {
          stock_id: stockId,
          quantity: quantity || 1,
          order_price: price || 0,
        };
        if (client_id) {
          payload.client = true;
          payload.client_id = client_id;
        }
        const response = await api.post('/account/buy_stock/', payload);
        showToast(response.data?.response || `Buy order executed successfully for ${quantity || 1} shares`, 'success');
      } else if (actionType === 'sell') {
        const payload = {
          stock_id: stockId,
          quantity: quantity || 1,
          order_price: price || 0,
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

  const handleQuantityChange = (event) => {
    const newQuantity = event.target.value;
    setQuantity(newQuantity);
    calculateTotal(newQuantity, price);
  };

  const handlePriceChange = (event) => {
    const newPrice = event.target.value;
    setPrice(newPrice);
    calculateTotal(quantity, newPrice);
  };

  const calculateTotal = (q, p) => {
    const numQ = parseFloat(q);
    const numP = parseFloat(p);
    if (!isNaN(numQ) && !isNaN(numP)) {
      setTotal((numQ * numP).toFixed(2));
    } else {
      setTotal('0.00');
    }
  };

  const titleText =
    actionType === 'add'
      ? 'Add to Watchlist'
      : actionType === 'buy'
      ? client_id
        ? `Execute Buy for Client #${client_id}`
        : 'Buy Stock Order'
      : client_id
      ? `Execute Sell for Client #${client_id}`
      : 'Sell Stock Order';

  return (
    <Overlay onClick={onClose}>
      <DialogCard onClick={(e) => e.stopPropagation()}>
        <HeaderRow>
          <TitleCol>
            <IconBadge actionType={actionType}>
              {actionType === 'buy' ? (
                <ShoppingCartOutlinedIcon fontSize="small" />
              ) : actionType === 'sell' ? (
                <SellOutlinedIcon fontSize="small" />
              ) : (
                <BookmarkBorderOutlinedIcon fontSize="small" />
              )}
            </IconBadge>
            <div>
              <Title>{titleText}</Title>
              <Subtitle>
                {client_id ? `Delegated trading portfolio` : 'Spot market immediate settlement'}
              </Subtitle>
            </div>
          </TitleCol>
          <CloseButton onClick={onClose}>
            <CloseIcon fontSize="small" />
          </CloseButton>
        </HeaderRow>

        {actionType === 'add' && (
          <FormGroup>
            <Label>Watchlist / Portfolio Name</Label>
            <StyledInput
              type="text"
              placeholder="e.g. Blue Chips or Long Term"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </FormGroup>
        )}

        {(actionType === 'buy' || actionType === 'sell') && !isDematVerified ? (
          <div style={{ textAlign: 'center', padding: '10px 0 10px 0' }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(99, 102, 241, 0.15)',
              border: '2px solid rgba(99, 102, 241, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#818cf8'
            }}>
              <LockOutlinedIcon style={{ fontSize: 28 }} />
            </div>
            <h3 style={{ color: '#f8fafc', fontSize: 18, margin: '0 0 8px 0', fontWeight: 800 }}>
              Demat Verification Required
            </h3>
            <p style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.5, margin: '0 0 20px 0' }}>
              Unverified users have <strong>view-only access</strong> on <code>http://localhost:3000/</code>. You must verify your Upstox Demat account to perform trades.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <ActionSubmitBtn
                type="button"
                actionType="buy"
                onClick={handleSandboxVerify}
                disabled={verifying}
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' }}
              >
                <FlashOnIcon fontSize="small" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {verifying ? 'Verifying...' : 'Verify Now (Instant Sandbox)'}
              </ActionSubmitBtn>
              <CancelBtn type="button" onClick={connectLiveUpstox}>
                <LaunchIcon fontSize="small" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Connect Live Upstox OAuth
              </CancelBtn>
              <CancelBtn type="button" onClick={onClose}>
                Back to View Page (Home)
              </CancelBtn>
            </div>
          </div>
        ) : (actionType === 'buy' || actionType === 'sell') && isDematVerified ? (
          <>
            <FormGroup>
              <Label>Quantity (Shares)</Label>
              <StyledInput
                type="number"
                placeholder="Number of shares"
                value={quantity}
                onChange={handleQuantityChange}
                min="1"
                autoFocus
              />
            </FormGroup>

            <FormGroup>
              <Label>Target Price (₹ per share)</Label>
              <StyledInput
                type="number"
                placeholder="Limit or market price"
                value={price}
                onChange={handlePriceChange}
                step="0.01"
              />
            </FormGroup>

            <TotalBox>
              <TotalLabel>Estimated Order Valuation:</TotalLabel>
              <TotalVal>₹{Number(total).toLocaleString()}</TotalVal>
            </TotalBox>
          </>
        ) : null}

        {(actionType === 'add' || isDematVerified) && (
          <ButtonRow>
            <CancelBtn type="button" onClick={onClose} disabled={submitting}>
              Cancel
            </CancelBtn>
            <ActionSubmitBtn
              type="button"
              actionType={actionType}
              onClick={handleAction}
              disabled={submitting}
            >
              {submitting
                ? 'Processing...'
                : actionType === 'add'
                ? 'Save to Watchlist'
                : actionType === 'buy'
                ? 'Confirm Buy Order'
                : 'Confirm Sell Order'}
            </ActionSubmitBtn>
          </ButtonRow>
        )}
      </DialogCard>
    </Overlay>
  );
}

export default PopUp;
