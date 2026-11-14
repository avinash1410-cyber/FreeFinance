import React, { useState, useEffect, useCallback, useContext } from 'react';
import useAxios from '../utils/useAxios';
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import BalanceForm from '../components/BalanceForm';
import DematBrokerSection from '../components/DematBrokerSection';
import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import VerifiedIcon from '@mui/icons-material/Verified';
import PersonRemoveOutlinedIcon from '@mui/icons-material/PersonRemoveOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';

const PageContainer = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

export const Second = styled.div`
  flex: 1;
  display: block;
  text-align: right;
`;

export const ButtonContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
`;

const ContentWrapper = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

const PageHeader = styled.div`
  margin-bottom: 30px;
`;

const Heading = styled.h1`
  font-size: 32px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
`;

const Subheading = styled.p`
  color: #64748b;
  font-size: 15px;
  margin: 0;
`;

const SectionTitle = styled.h2`
  font-size: 22px;
  font-weight: 800;
  color: #f8fafc;
  margin: 40px 0 20px 0;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const TradersGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
`;

const TraderCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const TraderHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
`;

const Avatar = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: white;
  font-size: 16px;
`;

const TraderInfo = styled.div``;

const TraderName = styled(Link)`
  color: #f8fafc;
  font-size: 17px;
  font-weight: 700;
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 6px;

  &:hover {
    color: #38bdf8;
    text-decoration: none;
  }
`;

const ReleaseBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-top: 14px;

  &:hover {
    background: rgba(239, 68, 68, 0.22);
  }
`;

const EscrowGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
  margin: 14px 0;
`;

const EscrowItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const EscrowLabel = styled.span`
  font-size: 11px;
  text-transform: uppercase;
  color: #94a3b8;
  font-weight: 700;
  letter-spacing: 0.3px;
`;

const EscrowVal = styled.span`
  font-size: 14px;
  font-weight: 800;
  color: ${props => props.color || '#f8fafc'};
`;

const FeeTag = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.25);
  color: #38bdf8;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  margin-top: 6px;
  align-self: flex-start;
`;

const OrdersTable = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  overflow-x: auto;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  text-align: left;
`;

const Th = styled.th`
  background: rgba(15, 23, 42, 0.6);
  color: #94a3b8;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;

const Td = styled.td`
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  color: #f8fafc;
  font-size: 14px;
`;

const EmptyState = styled.div`
  background: #1e293b;
  border: 1px dashed rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 40px;
  text-align: center;
  color: #64748b;
`;

const EmptyAction = styled(Link)`
  display: inline-block;
  margin-top: 14px;
  color: #10b981;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;

  &:hover {
    color: #34d399;
    text-decoration: underline;
  }
`;

const Portfolio = () => {
  const api = useAxios();
  const [orders, setOrders] = useState([]);
  const [traders, setTraders] = useState([]);
  const { user } = useContext(AuthContext);
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const fetchData = useCallback(async () => {
    try {
      const [orderRes, tradersRes] = await Promise.all([
        api.get("/account/my_stocks/"),
        api.get("/account/hires_list/")
      ]);
      if (Array.isArray(orderRes.data)) setOrders(orderRes.data);
      if (Array.isArray(tradersRes.data)) setTraders(tradersRes.data);
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
    }
  }, [api]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, fetchData]);

  const handleRemoveTrader = async (traderId) => {
    if (!window.confirm("Are you sure you want to release and settle with this trader? Any active open positions will be closed at current market price, performance fees will be settled automatically, and remaining principal + net profits will return directly to your wallet.")) {
      return;
    }
    try {
      const response = await api.get(`/account/remove_trader/${traderId}/`);
      if (response.data && response.data.response) {
        showToast(response.data.response, 'success');
      }
      fetchData();
      // Reload balance form
      window.dispatchEvent(new Event('balance-updated'));
    } catch (error) {
      console.error('Error removing trader:', error);
      showToast('Could not complete settlement and trader release.', 'error');
    }
  };

  return (
    <PageContainer>
      <Announcement />
      <Navbar />

      <ContentWrapper>
        <PageHeader>
          <Heading>Financial Portfolio & Wallet</Heading>
          <Subheading>
            Manage liquid balance deposits, review hired trading managers, and inspect portfolio positions
          </Subheading>
        </PageHeader>

        {/* Balance Management Card */}
        <BalanceForm />

        {/* Demat Broker Account Sync */}
        <DematBrokerSection />

        {/* Hired Traders Section */}
        <SectionTitle>
          <PeopleAltOutlinedIcon style={{ color: '#0284c7' }} />
          Hired Portfolio Traders & Segregated Escrow ({traders.length})
        </SectionTitle>

        {traders.length > 0 ? (
          <TradersGrid>
            {traders.map((trader) => {
              const username = trader.cust?.user?.username || 'Trader';
              const initials = username.slice(0, 2).toUpperCase();
              const rel = trader.relationship || {};
              const allocated = Number(rel.allocated_capital || 0);
              const cash = Number(rel.available_cash || 0);
              const valuation = Number(rel.current_valuation || allocated);
              const pnl = Number(rel.profit_loss || 0);
              const pnlPct = Number(rel.profit_loss_pct || 0);
              const feePct = Number(rel.performance_fee_pct || 15);
              const isProfit = pnl >= 0;

              return (
                <TraderCard key={trader.id}>
                  <div>
                    <TraderHeader>
                      <Avatar>{initials}</Avatar>
                      <TraderInfo>
                        <TraderName to={`/trader/${trader.id}`}>
                          {username}
                          <VerifiedIcon style={{ color: '#38bdf8', fontSize: 16 }} />
                        </TraderName>
                        <span style={{ fontSize: 13, color: '#64748b' }}>
                          Trade-Only Delegated Manager
                        </span>
                      </TraderInfo>
                    </TraderHeader>

                    <EscrowGrid>
                      <EscrowItem>
                        <EscrowLabel>Locked Principal</EscrowLabel>
                        <EscrowVal>₹{allocated.toLocaleString()}</EscrowVal>
                      </EscrowItem>
                      <EscrowItem>
                        <EscrowLabel>Escrow Cash Pool</EscrowLabel>
                        <EscrowVal color="#38bdf8">₹{cash.toLocaleString()}</EscrowVal>
                      </EscrowItem>
                      <EscrowItem>
                        <EscrowLabel>Live Portfolio Value</EscrowLabel>
                        <EscrowVal>₹{valuation.toLocaleString()}</EscrowVal>
                      </EscrowItem>
                      <EscrowItem>
                        <EscrowLabel>Net PnL</EscrowLabel>
                        <EscrowVal color={isProfit ? '#10b981' : '#ef4444'}>
                          {isProfit ? '+' : ''}₹{pnl.toLocaleString()} ({isProfit ? '+' : ''}{pnlPct}%)
                        </EscrowVal>
                      </EscrowItem>
                    </EscrowGrid>

                    <FeeTag>
                      🔒 Non-Custodial • {feePct}% Performance Fee Split
                    </FeeTag>
                  </div>

                  <ReleaseBtn onClick={() => handleRemoveTrader(trader.id)}>
                    <PersonRemoveOutlinedIcon style={{ fontSize: 16 }} />
                    Release & Settle Funds
                  </ReleaseBtn>
                </TraderCard>
              );
            })}
          </TradersGrid>
        ) : (
          <EmptyState>
            <p>You have not hired any delegated portfolio traders yet.</p>
            <EmptyAction to="/traders">Explore and Hire Top Traders →</EmptyAction>
          </EmptyState>
        )}

        {/* Orders / Positions Section */}
        <SectionTitle>
          <TrendingUpIcon style={{ color: '#10b981' }} />
          Executed Holdings & Positions ({orders.length})
        </SectionTitle>

        {orders.length > 0 ? (
          <OrdersTable>
            <Table>
              <thead>
                <tr>
                  <Th>Stock</Th>
                  <Th>Side</Th>
                  <Th>Quantity</Th>
                  <Th>Execution Price</Th>
                  <Th>Total Value</Th>
                  <Th>Delegated By</Th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <Td style={{ fontWeight: 700 }}>{o.stock?.name || 'Stock'}</Td>
                    <Td style={{ color: o.sell ? '#ef4444' : '#10b981', fontWeight: 700 }}>
                      {o.sell ? 'SELL' : 'BUY'}
                    </Td>
                    <Td>{o.quantity}</Td>
                    <Td>₹{o.orderPrice}</Td>
                    <Td style={{ fontWeight: 700 }}>₹{o.amount}</Td>
                    <Td style={{ color: '#94a3b8' }}>
                      {o.buy?.cust?.user?.username ? `@${o.buy.cust.user.username}` : 'Direct Trade'}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </OrdersTable>
        ) : (
          <EmptyState>
            <p>No stock holdings or executed trade orders recorded yet.</p>
            <EmptyAction to="/stocks">Browse Market Stocks & Execute First Trade →</EmptyAction>
          </EmptyState>
        )}
      </ContentWrapper>

      <Footer />
    </PageContainer>
  );
};

export default Portfolio;
