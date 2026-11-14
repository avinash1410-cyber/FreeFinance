import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { CircularProgress } from '@mui/material';
import styled from 'styled-components';
import useAxios from '../utils/useAxios';
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import PieChartOutlineOutlinedIcon from '@mui/icons-material/PieChartOutlineOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

const ContentWrapper = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

const BackNav = styled.div`
  margin-bottom: 24px;
`;

const BackBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #94a3b8;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s ease;

  &:hover {
    color: #38bdf8;
    transform: translateX(-3px);
  }
`;

const ClientHeroCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 32px;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.5);
  margin-bottom: 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
`;

const ProfileLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const Avatar = styled.div`
  width: 68px;
  height: 68px;
  border-radius: 18px;
  background: linear-gradient(135deg, #0284c7 0%, #10b981 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 800;
  box-shadow: 0 10px 20px -5px rgba(2, 132, 199, 0.4);
`;

const ClientName = styled.h1`
  font-size: 28px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

const MandateBadge = styled.span`
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.3);
  font-size: 12px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const MetaList = styled.div`
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
  font-size: 13px;
  color: #94a3b8;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
`;

const ActionRight = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
`;

const TradeButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  padding: 13px 24px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 8px 20px -4px rgba(16, 185, 129, 0.4);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 24px -4px rgba(16, 185, 129, 0.5);
  }
`;

const ScorecardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 18px;
  margin-bottom: 28px;
`;

const MetricCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 22px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);

  .label {
    font-size: 12px;
    font-weight: 600;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .value {
    font-size: 26px;
    font-weight: 800;
    color: #f8fafc;
  }

  .sub {
    font-size: 13px;
    color: #64748b;
    margin-top: 6px;
  }
`;

const SectionCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 15px 30px -10px rgba(0, 0, 0, 0.4);
  margin-bottom: 28px;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
`;

const SectionHeading = styled.h2`
  font-size: 20px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const AllocationBarWrapper = styled.div`
  margin-bottom: 24px;
`;

const ProgressBar = styled.div`
  height: 12px;
  border-radius: 999px;
  display: flex;
  overflow: hidden;
  background: #0f172a;
  margin-bottom: 14px;
`;

const ProgressSegment = styled.div`
  background: ${({ color }) => color};
  width: ${({ pct }) => pct}%;
  height: 100%;
`;

const AllocationLegend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #94a3b8;

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${({ color }) => color};
  }

  strong {
    color: #f8fafc;
  }
`;

const PositionsTable = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PositionRow = styled.div`
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(56, 189, 248, 0.3);
  }
`;

const PosStock = styled.div`
  min-width: 180px;

  .name {
    font-size: 15px;
    font-weight: 700;
    color: #f8fafc;
    text-decoration: none;
    display: block;

    &:hover {
      color: #38bdf8;
    }
  }

  .sub {
    font-size: 12px;
    color: #64748b;
  }
`;

const PosStat = styled.div`
  text-align: right;

  .label {
    font-size: 11px;
    color: #64748b;
    text-transform: uppercase;
  }

  .val {
    font-size: 14px;
    font-weight: 700;
    color: #f8fafc;
  }

  .gain {
    color: #10b981;
    font-weight: 700;
  }

  .loss {
    color: #ef4444;
    font-weight: 700;
  }
`;

const OrdersHistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const OrderHistoryItem = styled.div`
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
`;

const OrderTag = styled.span`
  background: ${({ isSell }) => (isSell ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)')};
  color: ${({ isSell }) => (isSell ? '#ef4444' : '#10b981')};
  border: 1px solid ${({ isSell }) => (isSell ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)')};
  padding: 3px 8px;
  border-radius: 6px;
  font-weight: 700;
  font-size: 11px;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #64748b;

  p {
    margin: 8px 0 18px;
    font-size: 14px;
  }
`;

const PALETTE = ['#10b981', '#38bdf8', '#a78bfa', '#f59e0b', '#ec4899', '#06b6d4'];

const ClientProfile = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const api = useAxios();

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        const response = await api.get(`/trader/client/${id}/`);
        if (!isMounted) return;
        if (response.data && response.data.response) {
          setData(response.data.response);
        }
      } catch (err) {
        if (isMounted) {
          console.error(err);
          setError(err);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const cust = data?.cust;
  const username = cust?.user?.username || `Client #${id}`;
  const initials = username.slice(0, 2).toUpperCase();

  const invested = parseFloat(data?.invested) || 100000;
  const currentValuation = parseFloat(data?.current_valuation) || invested;
  const profitLoss = parseFloat(data?.profit_loss) || (currentValuation - invested);
  const profitLossPct = parseFloat(data?.profit_loss_pct) || ((profitLoss / invested) * 100).toFixed(1);
  const winRate = data?.win_rate !== undefined ? data.win_rate : 85;
  const cashBalance = parseFloat(data?.available_cash !== undefined ? data.available_cash : (data?.cash_balance !== undefined ? data.cash_balance : cust?.balance)) || 0;
  const orders = data?.orders || [];

  // Group active orders by stock to show current holdings
  const holdingsMap = {};
  orders.forEach((o) => {
    const sId = o.stock?.id || o.stock;
    const sName = o.stock?.name || 'Stock Position';
    const curPrice = o.current_price || o.stock?.price || o.orderPrice || 100;
    const buyPrice = o.buy_price || o.orderPrice || curPrice;
    const qty = o.quantity || 1;

    if (!holdingsMap[sId]) {
      holdingsMap[sId] = {
        id: sId,
        name: sName,
        quantity: 0,
        totalCost: 0,
        curPrice: curPrice,
      };
    }
    holdingsMap[sId].quantity += qty;
    holdingsMap[sId].totalCost += buyPrice * qty;
  });

  const holdingsList = Object.values(holdingsMap).map((h) => {
    const curVal = h.quantity * h.curPrice;
    const pnl = curVal - h.totalCost;
    const pnlPct = h.totalCost > 0 ? ((pnl / h.totalCost) * 100).toFixed(1) : '0.0';
    return {
      ...h,
      avgPrice: (h.totalCost / h.quantity).toFixed(0),
      currentValue: curVal,
      pnl,
      pnlPct,
    };
  });

  const totalPositionsVal = holdingsList.reduce((acc, h) => acc + h.currentValue, 0);

  return (
    <Page>
      <Announcement />
      <Navbar />

      <ContentWrapper>
        <BackNav>
          <BackBtn to="/Earn">
            <ArrowBackIcon fontSize="small" />
            Back to Trader Operations Desk
          </BackBtn>
        </BackNav>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <CircularProgress style={{ color: '#0284c7' }} />
          </div>
        ) : error || !cust ? (
          <SectionCard>
            <p style={{ color: '#ef4444' }}>Could not load investor details or permission denied.</p>
          </SectionCard>
        ) : (
          <>
            <ClientHeroCard>
              <ProfileLeft>
                <Avatar>{initials}</Avatar>
                <div>
                  <ClientName>
                    {username}
                    <MandateBadge>Delegated Growth Mandate</MandateBadge>
                  </ClientName>
                  <MetaList>
                    <span>
                      <AccountCircleOutlinedIcon style={{ fontSize: 16 }} />
                      Account #{cust.id}
                    </span>
                    <span>
                      <PhoneOutlinedIcon style={{ fontSize: 16 }} />
                      {cust.phone || 'Phone Verified'}
                    </span>
                    <span>
                      <LocationOnOutlinedIcon style={{ fontSize: 16 }} />
                      {cust.add || 'India'}
                    </span>
                  </MetaList>
                </div>
              </ProfileLeft>

              <ActionRight>
                <TradeButton onClick={() => navigate(`/trader/client/${cust.id}/stocks`)}>
                  <TrendingUpIcon fontSize="small" />
                  Execute New Trade for {username}
                </TradeButton>
              </ActionRight>
            </ClientHeroCard>

            <ScorecardGrid>
              <MetricCard>
                <div className="label">
                  <MonetizationOnOutlinedIcon fontSize="small" style={{ color: '#94a3b8' }} />
                  Entrusted Capital
                </div>
                <div className="value">₹{invested.toLocaleString()}</div>
                <div className="sub">Initial capital allocated to desk</div>
              </MetricCard>

              <MetricCard>
                <div className="label">
                  <QueryStatsOutlinedIcon fontSize="small" style={{ color: '#38bdf8' }} />
                  Current Portfolio Value
                </div>
                <div className="value" style={{ color: '#38bdf8' }}>
                  ₹{currentValuation.toLocaleString()}
                </div>
                <div className="sub">Holdings (₹{totalPositionsVal.toLocaleString()}) + Cash (₹{cashBalance.toLocaleString()})</div>
              </MetricCard>

              <MetricCard>
                <div className="label">
                  <TrendingUpIcon fontSize="small" style={{ color: profitLoss >= 0 ? '#10b981' : '#ef4444' }} />
                  Trader Profit Generated
                </div>
                <div className="value" style={{ color: profitLoss >= 0 ? '#10b981' : '#ef4444' }}>
                  {profitLoss >= 0 ? `+₹${profitLoss.toLocaleString()}` : `-₹${Math.abs(profitLoss).toLocaleString()}`}
                  <span style={{ fontSize: '18px', marginLeft: '6px' }}>
                    ({profitLoss >= 0 ? `+${profitLossPct}%` : `${profitLossPct}%`})
                  </span>
                </div>
                <div className="sub">Net alpha generated for client till now</div>
              </MetricCard>

              <MetricCard>
                <div className="label">
                  <CheckCircleOutlineIcon fontSize="small" style={{ color: '#10b981' }} />
                  Execution Win Rate
                </div>
                <div className="value">{winRate}%</div>
                <div className="sub">{orders.length} total trade orders executed</div>
              </MetricCard>
            </ScorecardGrid>

            {holdingsList.length > 0 && (
              <SectionCard>
                <SectionHeader>
                  <SectionHeading>
                    <PieChartOutlineOutlinedIcon style={{ color: '#38bdf8' }} />
                    Asset Allocation & Exposure
                  </SectionHeading>
                </SectionHeader>

                <AllocationBarWrapper>
                  <ProgressBar>
                    {holdingsList.map((h, i) => {
                      const pct = totalPositionsVal > 0 ? (h.currentValue / totalPositionsVal) * 100 : 0;
                      return <ProgressSegment key={h.id} color={PALETTE[i % PALETTE.length]} pct={pct} />;
                    })}
                  </ProgressBar>

                  <AllocationLegend>
                    {holdingsList.map((h, i) => {
                      const pct = totalPositionsVal > 0 ? ((h.currentValue / totalPositionsVal) * 100).toFixed(1) : 0;
                      return (
                        <LegendItem key={h.id} color={PALETTE[i % PALETTE.length]}>
                          <div className="dot" />
                          <span>{h.name}: <strong>{pct}%</strong></span>
                        </LegendItem>
                      );
                    })}
                    <LegendItem color="#64748b">
                      <div className="dot" />
                      <span>Liquid Cash: <strong>₹{cashBalance.toLocaleString()}</strong></span>
                    </LegendItem>
                  </AllocationLegend>
                </AllocationBarWrapper>
              </SectionCard>
            )}

            <SectionCard>
              <SectionHeader>
                <SectionHeading>
                  <ReceiptLongOutlinedIcon style={{ color: '#10b981' }} />
                  Active Client Holdings ({holdingsList.length})
                </SectionHeading>
                <TradeButton
                  onClick={() => navigate(`/trader/client/${cust.id}/stocks`)}
                  style={{ padding: '8px 16px', fontSize: '13px' }}
                >
                  <TrendingUpIcon fontSize="small" />
                  Trade Stocks
                </TradeButton>
              </SectionHeader>

              {holdingsList.length > 0 ? (
                <PositionsTable>
                  {holdingsList.map((h) => (
                    <PositionRow key={h.id}>
                      <PosStock>
                        <Link to={`/stock/${h.id}`} className="name">
                          {h.name}
                        </Link>
                        <div className="sub">{h.quantity} shares held</div>
                      </PosStock>

                      <PosStat>
                        <div className="label">Avg Buy Price</div>
                        <div className="val">₹{h.avgPrice}</div>
                      </PosStat>

                      <PosStat>
                        <div className="label">Market Price</div>
                        <div className="val">₹{h.curPrice}</div>
                      </PosStat>

                      <PosStat>
                        <div className="label">Position Valuation</div>
                        <div className="val">₹{h.currentValue.toLocaleString()}</div>
                      </PosStat>

                      <PosStat>
                        <div className="label">Return Till Now</div>
                        <div className={h.pnl >= 0 ? "gain" : "loss"}>
                          {h.pnl >= 0 ? `+₹${h.pnl.toLocaleString()}` : `-₹${Math.abs(h.pnl).toLocaleString()}`}
                          {" "}({h.pnl >= 0 ? `+${h.pnlPct}%` : `${h.pnlPct}%`})
                        </div>
                      </PosStat>
                    </PositionRow>
                  ))}
                </PositionsTable>
              ) : (
                <EmptyState>
                  <MonetizationOnOutlinedIcon style={{ fontSize: 44, color: '#475569' }} />
                  <p>
                    No stock positions currently held for {username}.
                    Use their available cash balance (₹{cashBalance.toLocaleString()}) to build a portfolio.
                  </p>
                  <TradeButton onClick={() => navigate(`/trader/client/${cust.id}/stocks`)}>
                    Execute First Trade
                  </TradeButton>
                </EmptyState>
              )}
            </SectionCard>

            <SectionCard>
              <SectionHeader>
                <SectionHeading>
                  <QueryStatsOutlinedIcon style={{ color: '#38bdf8' }} />
                  Trader Execution Log ({orders.length} Trades)
                </SectionHeading>
              </SectionHeader>

              {orders.length > 0 ? (
                <OrdersHistoryList>
                  {orders.map((o, idx) => {
                    const stName = o.stock?.name || 'Stock Asset';
                    const isSell = o.sell;
                    const dateStr = o.orderDate ? new Date(o.orderDate).toLocaleDateString() : 'Recent';
                    const price = o.buy_price || o.orderPrice || o.current_price || 100;
                    const qty = o.quantity || 1;
                    const totalVal = price * qty;

                    return (
                      <OrderHistoryItem key={o.id || idx}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <OrderTag isSell={isSell}>{isSell ? 'SELL' : 'BUY'}</OrderTag>
                          <div>
                            <strong style={{ color: '#f8fafc' }}>{stName}</strong>
                            <div style={{ color: '#64748b', fontSize: '11px' }}>Executed on {dateStr}</div>
                          </div>
                        </div>

                        <div>
                          <span style={{ color: '#94a3b8' }}>{qty} shares @ ₹{price}</span>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, color: '#f8fafc' }}>₹{totalVal.toLocaleString()}</div>
                          <div style={{ color: '#10b981', fontSize: '11px', fontWeight: 600 }}>COMPLETED</div>
                        </div>
                      </OrderHistoryItem>
                    );
                  })}
                </OrdersHistoryList>
              ) : (
                <EmptyState>
                  <p>No trade orders recorded yet.</p>
                </EmptyState>
              )}
            </SectionCard>
          </>
        )}
      </ContentWrapper>
      <Footer />
    </Page>
  );
};

export default ClientProfile;
