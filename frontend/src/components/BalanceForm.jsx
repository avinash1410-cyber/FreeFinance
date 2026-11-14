import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import useAxios from "../utils/useAxios";
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';

const BalanceCard = styled.div`
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 18px;
  padding: 28px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
  margin-bottom: 30px;
`;

const BalanceHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
`;

const BalanceLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #94a3b8;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const BalanceAmount = styled.div`
  color: #ffffff;
  font-size: 38px;
  font-weight: 800;
  letter-spacing: -1px;
  margin-bottom: 24px;
`;

const FormRow = styled.form`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
`;

const AmountInput = styled.input`
  flex: 1;
  min-width: 180px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  padding: 12px 16px;
  color: #f8fafc;
  font-size: 15px;

  &:focus {
    outline: none;
    border-color: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
  }

  &::placeholder {
    color: #64748b;
  }
`;

const DepositBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    transform: translateY(-1px);
  }
`;

const WithdrawBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(239, 68, 68, 0.25);
    transform: translateY(-1px);
  }
`;

const BalanceForm = () => {
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const api = useAxios();

  const fetchBalance = useCallback(async () => {
    try {
      const response = await api.get("/account/");
      if (response.data && response.data.balance !== undefined) {
        setBalance(response.data.balance);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  }, [api]);

  useEffect(() => {
    let isMounted = true;
    const loadBal = async () => {
      try {
        const response = await api.get("/account/");
        if (isMounted && response.data && response.data.balance !== undefined) {
          setBalance(response.data.balance);
        }
      } catch (error) {
        if (isMounted) console.error('Error fetching balance:', error);
      }
    };
    loadBal();

    const handleBalanceEvent = () => loadBal();
    window.addEventListener('balance-updated', handleBalanceEvent);

    return () => {
      isMounted = false;
      window.removeEventListener('balance-updated', handleBalanceEvent);
    };
  }, [api]);

  const handleDeposit = async (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return;
    setLoading(true);
    try {
      await api.post("/account/addBalance/", { amount: val });
      setAmount('');
      fetchBalance();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return;
    setLoading(true);
    try {
      await api.post("/account/withdrawBalance/", { amount: val });
      setAmount('');
      fetchBalance();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BalanceCard>
      <BalanceHeader>
        <BalanceLabel>
          <AccountBalanceWalletIcon style={{ fontSize: 18, color: '#10b981' }} />
          Available Wallet Liquidity
        </BalanceLabel>
      </BalanceHeader>

      <BalanceAmount>₹{Number(balance).toLocaleString()}</BalanceAmount>

      <FormRow>
        <AmountInput
          type="number"
          placeholder="Enter amount (₹)..."
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <DepositBtn type="button" onClick={handleDeposit} disabled={loading}>
          <AddCircleOutlineIcon style={{ fontSize: 18 }} />
          Deposit Funds
        </DepositBtn>
        <WithdrawBtn type="button" onClick={handleWithdraw} disabled={loading}>
          <RemoveCircleOutlineIcon style={{ fontSize: 18 }} />
          Withdraw
        </WithdrawBtn>
      </FormRow>
    </BalanceCard>
  );
};

export default BalanceForm;
