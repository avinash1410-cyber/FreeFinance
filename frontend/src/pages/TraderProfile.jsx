import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { CircularProgress } from "@mui/material";
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import styled from 'styled-components';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useAxios from '../utils/useAxios';
import VerifiedIcon from '@mui/icons-material/Verified';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SecurityIcon from '@mui/icons-material/Security';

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

const ProfileHero = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
  margin-bottom: 30px;

  @media (max-width: 768px) {
    flex-direction: column;
    text-align: center;
  }
`;

const LeftInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const LargeAvatar = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 20px;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: white;
  font-size: 28px;
  box-shadow: 0 8px 20px rgba(99, 102, 241, 0.35);
`;

const TraderName = styled.h1`
  font-size: 28px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 6px 0;
  display: flex;
  align-items: center;
  gap: 8px;

  @media (max-width: 768px) {
    justify-content: center;
  }
`;

const TraderMeta = styled.div`
  color: #94a3b8;
  font-size: 14px;
`;

const HireBtn = styled.button`
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  color: white;
  border: none;
  padding: 14px 28px;
  border-radius: 12px;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  box-shadow: 0 8px 18px -4px rgba(2, 132, 199, 0.4);
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    background: linear-gradient(135deg, #0369a1 0%, #075985 100%);
    transform: translateY(-1px);
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 30px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const Card = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 28px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
  margin-bottom: 24px;
`;

const CardTitle = styled.h2`
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0 0 20px 0;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const StatBox = styled.div`
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 16px;
`;

const StatLabel = styled.div`
  font-size: 11px;
  text-transform: uppercase;
  color: #64748b;
  font-weight: 700;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
`;

const StatValue = styled.div`
  font-size: 20px;
  font-weight: 800;
  color: ${(props) => props.color || '#f8fafc'};
`;

const InvestForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const AmountInput = styled.input`
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 12px 16px;
  color: #f8fafc;
  font-size: 15px;

  &:focus {
    outline: none;
    border-color: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
  }
`;

const InvestSubmitBtn = styled.button`
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  padding: 12px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
  }
`;

function TraderProfile() {
  const { id } = useParams();
  const [trader, setTrader] = useState(null);
  const [loading, setLoading] = useState(true);
  const [investAmount, setInvestAmount] = useState('');
  const [allocating, setAllocating] = useState(false);

  const { user } = useContext(AuthContext);
  const { showToast } = useToast();
  const api = useAxios();
  const navigate = useNavigate();

  useEffect(() => {
    axios
      .get(`/trader/profile/${id}/`)
      .then((res) => {
        setTrader(res.data);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  const handleHire = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.get(`/account/hire_trader/${id}/`);
      if (res.data && res.data.response) {
        showToast(res.data.response, 'success');
      }
      navigate('/portfolio');
    } catch (err) {
      console.error(err);
      showToast('Could not complete hiring request.', 'error');
    }
  };

  const handleInvestFunds = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    const val = parseFloat(investAmount);
    if (!val || val <= 0) return;
    setAllocating(true);
    try {
      const res = await api.post("/relationship/invest/", {
        trader_id: id,
        amount: val
      });
      showToast(res.data.response || 'Allocation successful', 'success');
      setInvestAmount('');
      navigate('/portfolio');
    } catch (err) {
      console.error(err);
      showToast('You must hire this trader first before allocating capital.', 'warning');
    } finally {
      setAllocating(false);
    }
  };

  const username = trader?.cust?.user?.username || 'Trader';
  const initials = username.slice(0, 2).toUpperCase();
  const balance = trader?.cust?.balance || 50000;
  const clientCount = trader?.clients ? trader.clients.length : 0;

  return (
    <Page>
      <Announcement />
      <Navbar />

      <Content>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
            <CircularProgress style={{ color: '#0284c7' }} />
          </div>
        ) : trader ? (
          <>
            <ProfileHero>
              <LeftInfo>
                <LargeAvatar>{initials}</LargeAvatar>
                <div>
                  <TraderName>
                    {username}
                    <VerifiedIcon style={{ color: '#38bdf8', fontSize: 24 }} />
                  </TraderName>
                  <TraderMeta>
                    Professional Portfolio Manager • {trader.cust?.add || 'Global Markets'}
                  </TraderMeta>
                </div>
              </LeftInfo>

              <HireBtn onClick={handleHire}>Hire This Trader</HireBtn>
            </ProfileHero>

            <Grid>
              <div>
                <Card>
                  <CardTitle>
                    <TrendingUpIcon style={{ color: '#10b981' }} />
                    Track Record & Key Metrics
                  </CardTitle>

                  <StatsRow>
                    <StatBox>
                      <StatLabel>Active Investors</StatLabel>
                      <StatValue>{clientCount}</StatValue>
                    </StatBox>
                    <StatBox>
                      <StatLabel>Total Managed Capital</StatLabel>
                      <StatValue color="#10b981">₹{Number(balance).toLocaleString()}</StatValue>
                    </StatBox>
                    <StatBox>
                      <StatLabel>Historical Win Rate</StatLabel>
                      <StatValue color="#38bdf8">78.4%</StatValue>
                    </StatBox>
                  </StatsRow>
                </Card>

                <Card>
                  <CardTitle>Strategy Overview</CardTitle>
                  <p style={{ color: '#94a3b8', lineHeight: 1.7, margin: 0 }}>
                    Focuses on high-conviction momentum swings, algorithmic technical breakouts,
                    and liquid large-cap tech & financial equities. Risk parameters are monitored
                    systematically with automated stop-loss thresholds.
                  </p>
                </Card>
              </div>

              <div>
                <Card>
                  <CardTitle>
                    <MonetizationOnOutlinedIcon style={{ color: '#10b981' }} />
                    Allocate Escrow Capital
                  </CardTitle>
                  <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>
                    Lock funds into a segregated escrow pool for this trader. Trader is granted trade-only execution rights with zero withdrawal permissions.
                  </p>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.25)', color: '#38bdf8', padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 700, marginBottom: 14 }}>
                    Fee Model: {trader.performance_fee_pct || 15}% Performance Fee on Net Profits Only (0 fee on loss)
                  </div>

                  <InvestForm onSubmit={handleInvestFunds}>
                    <AmountInput
                      type="number"
                      placeholder="Investment amount (₹)..."
                      value={investAmount}
                      onChange={(e) => setInvestAmount(e.target.value)}
                    />
                    <InvestSubmitBtn type="submit" disabled={allocating}>
                      {allocating ? 'Processing...' : 'Lock Capital in Escrow'}
                    </InvestSubmitBtn>
                  </InvestForm>
                </Card>

                <Card>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#38bdf8', fontWeight: 600, fontSize: 14 }}>
                    <SecurityIcon />
                    Non-Custodial Account Protection
                  </div>
                  <p style={{ color: '#64748b', fontSize: 13, marginTop: 8, margin: '8px 0 0 0' }}>
                    Capital never enters the trader's personal wallet. You can trigger an instant 1-click Release & Settle at any moment to return funds and profits directly to your wallet.
                  </p>
                </Card>
              </div>
            </Grid>
          </>
        ) : (
          <p style={{ color: '#64748b', textAlign: 'center', padding: '60px 0' }}>
            Trader profile not found.
          </p>
        )}
      </Content>

      <Footer />
    </Page>
  );
}

export default TraderProfile;
