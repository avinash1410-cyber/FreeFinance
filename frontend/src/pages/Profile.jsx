import React, { useState, useEffect, useContext } from 'react';
import styled from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Announcement from '../components/Announcement';
import AuthContext from '../context/AuthContext';
import { useDematVerification } from '../context/DematVerificationContext';
import { useToast } from '../context/ToastContext';
import axios from 'axios';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import VerifiedIcon from '@mui/icons-material/Verified';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import RefreshIcon from '@mui/icons-material/Refresh';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import SecurityIcon from '@mui/icons-material/Security';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import LinkIcon from '@mui/icons-material/Link';

const PageContainer = styled.div`
  min-height: 100vh;
  background: #090d16;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
`;

const Content = styled.div`
  max-width: 1100px;
  margin: 32px auto;
  padding: 0 24px 60px;
`;

const HeaderCard = styled.div`
  background: linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.9) 100%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
`;

const Avatar = styled.div`
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981 0%, #0284c7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 28px;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
`;

const Name = styled.h1`
  font-size: 24px;
  font-weight: 700;
  margin: 0 0 4px;
  color: #ffffff;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Subtitle = styled.div`
  font-size: 13px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Badge = styled.span`
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #10b981;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 24px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const Card = styled.div`
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 24px;
  backdrop-filter: blur(10px);
`;

const CardTitle = styled.h2`
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
  margin: 0 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const FundsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
  margin-top: 14px;
`;

const FundBox = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 14px;

  .label {
    font-size: 12px;
    color: #94a3b8;
    margin-bottom: 6px;
  }

  .value {
    font-size: 18px;
    font-weight: 700;
    color: ${({ highlight }) => (highlight ? '#10b981' : '#ffffff')};
  }
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }

  .label {
    color: #94a3b8;
  }

  .val {
    color: #f1f5f9;
    font-weight: 600;
  }
`;

const DepositGuideBox = styled.div`
  margin-top: 18px;
  background: rgba(56, 189, 248, 0.08);
  border: 1px dashed rgba(56, 189, 248, 0.3);
  border-radius: 10px;
  padding: 14px 16px;
  font-size: 12px;
  color: #cbd5e1;

  h4 {
    margin: 0 0 8px;
    color: #38bdf8;
    font-size: 13px;
    font-weight: 700;
  }

  ol {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  a {
    color: #38bdf8;
    text-decoration: underline;
  }
`;

const ActionButton = styled.button`
  background: ${({ primary }) => (primary ? '#10b981' : 'rgba(255, 255, 255, 0.08)')};
  color: ${({ primary }) => (primary ? '#000000' : '#ffffff')};
  border: 1px solid ${({ primary }) => (primary ? '#10b981' : 'rgba(255, 255, 255, 0.15)')};
  font-weight: 600;
  font-size: 13px;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;

  &:hover {
    background: ${({ primary }) => (primary ? '#059669' : 'rgba(255, 255, 255, 0.15)')};
  }
`;

const Profile = () => {
  const { user, logoutUser } = useContext(AuthContext);
  const { isDematVerified, dematAccount } = useDematVerification();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fundsData, setFundsData] = useState(null);
  const [loadingFunds, setLoadingFunds] = useState(false);

  const fetchFunds = async () => {
    setLoadingFunds(true);
    try {
      const token = localStorage.getItem('authTokens')
        ? JSON.parse(localStorage.getItem('authTokens')).access
        : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get('/api/broker/funds/', { headers });
      setFundsData(res.data);
    } catch (e) {
      console.error('Error fetching broker funds:', e);
    } finally {
      setLoadingFunds(false);
    }
  };

  useEffect(() => {
    fetchFunds();
  }, []);

  const equityFunds = fundsData?.funds?.equity || {};
  const commodityFunds = fundsData?.funds?.commodity || {};
  const availableMargin = equityFunds.available_margin != null ? Number(equityFunds.available_margin) : 0;
  const usedMargin = equityFunds.used_margin != null ? Number(equityFunds.used_margin) : 0;
  const payinAmount = equityFunds.payin_amount != null ? Number(equityFunds.payin_amount) : 0;
  const platformBalance = fundsData?.platform_balance != null ? Number(fundsData.platform_balance) : 0;

  const displayName = fundsData?.account_holder || dematAccount?.accountHolder || user?.username || 'Trader';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <PageContainer>
      <Announcement />
      <Navbar />

      <Content>
        <HeaderCard>
          <UserInfo>
            <Avatar>{initial}</Avatar>
            <div>
              <Name>
                {displayName}
                <Badge>
                  <VerifiedIcon style={{ fontSize: 13 }} />
                  Demat Verified
                </Badge>
              </Name>
              <Subtitle>
                <span>Username: <strong>{user?.username || 'Trader'}</strong></span>
                <span>•</span>
                <span>Broker: <strong>{fundsData?.broker || dematAccount?.broker || 'UPSTOX'}</strong></span>
                <span>•</span>
                <span>UCC: <strong>{fundsData?.ucc || dematAccount?.ucc || 'Not Linked'}</strong></span>
              </Subtitle>
            </div>
          </UserInfo>

          <div style={{ display: 'flex', gap: 10 }}>
            <ActionButton onClick={fetchFunds} disabled={loadingFunds}>
              <RefreshIcon style={{ fontSize: 16 }} />
              {loadingFunds ? 'Refreshing...' : 'Refresh Funds'}
            </ActionButton>
            <ActionButton onClick={logoutUser}>
              <ExitToAppIcon style={{ fontSize: 16 }} />
              Sign Out
            </ActionButton>
          </div>
        </HeaderCard>

        <Grid>
          {/* Column 1: Live Upstox Demat Funds */}
          <Card>
            <CardTitle>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AccountBalanceWalletIcon style={{ color: '#10b981', fontSize: 20 }} />
                Upstox Demat Account Funds & Margin
              </span>
              <span style={{ fontSize: 11, color: '#38bdf8', fontWeight: 500 }}>
                Live API Synced
              </span>
            </CardTitle>

            <FundsGrid>
              <FundBox highlight>
                <div className="label">Available Margin (Equity Cash)</div>
                <div className="value">₹{availableMargin.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              </FundBox>
              <FundBox>
                <div className="label">Used Margin (Committed)</div>
                <div className="value">₹{usedMargin.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              </FundBox>
              <FundBox>
                <div className="label">Pay-in Amount</div>
                <div className="value">₹{payinAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              </FundBox>
              <FundBox>
                <div className="label">Commodity Margin</div>
                <div className="value">₹{Number(commodityFunds.available_margin || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              </FundBox>
            </FundsGrid>

            <div style={{ marginTop: 20 }}>
              <InfoRow>
                <span className="label">Trading Account Type</span>
                <span className="val">Equity & F&O Demat</span>
              </InfoRow>
              <InfoRow>
                <span className="label">Order Gateway</span>
                <span className="val">Upstox Ultra-Low Latency Live API</span>
              </InfoRow>
              <InfoRow>
                <span className="label">Trading Mode</span>
                <span className="val" style={{ color: '#10b981' }}>Live Real-Money Trading Active</span>
              </InfoRow>
            </div>

            <DepositGuideBox>
              <h4>💡 How to Add Money to your Upstox Demat Account:</h4>
              <ol>
                <li>Open the official <strong>Upstox App</strong> on your phone (or visit <a href="https://pro.upstox.com/" target="_blank" rel="noreferrer">pro.upstox.com</a>).</li>
                <li>Go to <strong>Account</strong> &gt; <strong>Funds</strong> &gt; <strong>Add Funds</strong>.</li>
                <li>Deposit your desired amount using <strong>instant UPI (GPay, PhonePe, Paytm)</strong> or NetBanking.</li>
                <li>Switch back to this tab—FreeFinance automatically detects your deposit and updates your live cash margin instantly!</li>
              </ol>
            </DepositGuideBox>
          </Card>

          {/* Column 2: FreeFinance Platform & Quick Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Card>
              <CardTitle>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <SecurityIcon style={{ color: '#38bdf8', fontSize: 20 }} />
                  FreeFinance Wallet & Platform
                </span>
              </CardTitle>

              <InfoRow>
                <span className="label">Platform Wallet Balance</span>
                <span className="val" style={{ color: '#38bdf8', fontSize: 16 }}>
                  ₹{platformBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </InfoRow>
              <InfoRow>
                <span className="label">Account Status</span>
                <span className="val" style={{ color: '#10b981' }}>Pro Trader Unlocked</span>
              </InfoRow>
              <InfoRow>
                <span className="label">Discovery Fee</span>
                <span className="val">0% Zero Commission</span>
              </InfoRow>
            </Card>

            <Card>
              <CardTitle>Quick Links & Navigation</CardTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <ActionButton onClick={() => navigate('/portfolio')}>
                  <ShowChartIcon style={{ fontSize: 16, color: '#38bdf8' }} />
                  View Portfolio & Demat Holdings
                </ActionButton>
                <ActionButton onClick={() => navigate('/my_stocks')}>
                  <TrendingUpIcon style={{ fontSize: 16, color: '#10b981' }} />
                  My Active Investments
                </ActionButton>
                <ActionButton onClick={() => navigate('/traders')}>
                  <LinkIcon style={{ fontSize: 16, color: '#a855f7' }} />
                  Allocate Capital to Top Traders
                </ActionButton>
              </div>
            </Card>
          </div>
        </Grid>
      </Content>
    </PageContainer>
  );
};

export default Profile;
