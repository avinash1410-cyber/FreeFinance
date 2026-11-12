import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import useAxios from '../utils/useAxios';
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import BalanceForm from '../components/BalanceForm';
import { CircularProgress } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import VerifiedIcon from '@mui/icons-material/Verified';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

const ContentWrapper = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

const DeskHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 28px;
  flex-wrap: wrap;
  gap: 20px;
`;

const TitleCol = styled.div``;

const DeskBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #10b981;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 12px;
`;

const DeskTitle = styled.h1`
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.8px;
  margin: 0 0 8px 0;
  color: #f8fafc;
`;

const DeskSub = styled.p`
  color: #94a3b8;
  font-size: 15px;
  margin: 0;
  max-width: 720px;
  line-height: 1.5;
`;

const PerformanceBanner = styled.div`
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(2, 132, 199, 0.12) 100%);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 18px;
  padding: 24px 28px;
  margin-bottom: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
  box-shadow: 0 10px 30px -10px rgba(16, 185, 129, 0.2);
`;

const BannerLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const BannerIcon = styled.div`
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: rgba(16, 185, 129, 0.2);
  color: #10b981;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const BannerHeading = styled.div`
  font-size: 13px;
  font-weight: 700;
  color: #38bdf8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
`;

const BannerVal = styled.div`
  font-size: 22px;
  font-weight: 800;
  color: #f8fafc;

  span {
    color: #10b981;
    margin-left: 8px;
    font-size: 18px;
  }
`;

const BannerMetrics = styled.div`
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
`;

const BannerMetric = styled.div`
  .label {
    font-size: 11px;
    color: #94a3b8;
    text-transform: uppercase;
    font-weight: 600;
    margin-bottom: 2px;
  }

  .val {
    font-size: 16px;
    font-weight: 700;
    color: #f8fafc;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 36px;
`;

const StatCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 22px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const StatIcon = styled.div`
  width: 50px;
  height: 50px;
  border-radius: 12px;
  background: ${({ bg }) => bg || 'rgba(56, 189, 248, 0.12)'};
  color: ${({ color }) => color || '#38bdf8'};
  display: flex;
  align-items: center;
  justify-content: center;
`;

const StatMeta = styled.div``;

const StatLabel = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
`;

const StatValue = styled.div`
  font-size: 24px;
  font-weight: 800;
  color: #f8fafc;
`;

const MainGrid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 28px;

  @media (max-width: 960px) {
    grid-template-columns: 1fr;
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
  margin-bottom: 22px;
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

const ClientsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const ClientCard = styled.div`
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 16px;
  padding: 20px 22px;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(56, 189, 248, 0.35);
    transform: translateY(-2px);
    box-shadow: 0 10px 24px -6px rgba(0, 0, 0, 0.5);
  }
`;

const CardTopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
`;

const ClientInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`;

const ClientAvatar = styled.div`
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0284c7 0%, #10b981 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 16px;
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.3);
`;

const ClientName = styled(Link)`
  color: #f8fafc;
  font-size: 16px;
  font-weight: 800;
  text-decoration: none;
  display: block;
  margin-bottom: 3px;

  &:hover {
    color: #38bdf8;
  }
`;

const ClientMeta = styled.div`
  font-size: 12px;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const StrategyTag = styled.span`
  background: rgba(56, 189, 248, 0.1);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.25);
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
`;

const PerformanceGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 16px;
`;

const PerfItem = styled.div`
  .lbl {
    font-size: 11px;
    color: #94a3b8;
    text-transform: uppercase;
    font-weight: 600;
    margin-bottom: 4px;
  }

  .val {
    font-size: 15px;
    font-weight: 700;
    color: #f8fafc;
  }

  .positive {
    color: #10b981;
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }

  .negative {
    color: #ef4444;
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }
`;

const ActionsRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
`;

const InspectBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #38bdf8;
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(56, 189, 248, 0.2);
    color: white;
    transform: translateY(-1px);
  }
`;

const TradeActionBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  text-decoration: none;
  padding: 8px 18px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px -2px rgba(16, 185, 129, 0.4);

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -2px rgba(16, 185, 129, 0.5);
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 50px 20px;
  color: #64748b;

  p {
    margin: 8px 0 20px;
    font-size: 14px;
    line-height: 1.5;
  }
`;

const PeerGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PeerCard = styled(Link)`
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(56, 189, 248, 0.3);
    transform: translateY(-1px);
  }
`;

const PeerLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const PeerAvatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(56, 189, 248, 0.15);
  color: #38bdf8;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const PeerName = styled.div`
  font-weight: 700;
  font-size: 14px;
  color: #f8fafc;
`;

const PeerSub = styled.div`
  font-size: 11px;
  color: #64748b;
`;

const PeerRight = styled.div`
  text-align: right;

  .pool {
    font-size: 13px;
    font-weight: 700;
    color: #10b981;
  }

  .reach {
    font-size: 11px;
    color: #64748b;
  }
`;

const MyTradersPortfolio = () => {
  const api = useAxios();
  const [clients, setClients] = useState([]);
  const [traders, setTraders] = useState([]);
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        const [clientsResponse, tradersResponse, accountResponse] = await Promise.all([
          api.get("/trader/clients/"),
          api.get("/account/hires_list/"),
          api.get("/account/"),
        ]);
        if (!isMounted) return;
        if (Array.isArray(clientsResponse.data)) setClients(clientsResponse.data);
        if (Array.isArray(tradersResponse.data)) setTraders(tradersResponse.data);
        if (accountResponse.data) setAccount(accountResponse.data);
      } catch (error) {
        if (isMounted) console.error('Error fetching trader desk data:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const totalInvestedByClients = clients.reduce((acc, c) => acc + (parseFloat(c.invested) || 0), 0);
  const totalCurrentValuation = clients.reduce((acc, c) => acc + (parseFloat(c.current_valuation) || 0), 0);
  const totalProfitGenerated = totalCurrentValuation - totalInvestedByClients;
  const overallReturnPct = totalInvestedByClients > 0
    ? ((totalProfitGenerated / totalInvestedByClients) * 100).toFixed(1)
    : '0.0';

  const myBalance = parseFloat(account?.balance) || 0;

  return (
    <Page>
      <Announcement />
      <Navbar />

      <ContentWrapper>
        <DeskHeader>
          <TitleCol>
            <DeskBadge>
              <VerifiedIcon style={{ fontSize: 14 }} />
              Trader Operations Mode Active
            </DeskBadge>
            <DeskTitle>Client Portfolio Performance Desk</DeskTitle>
            <DeskSub>
              Track your real-time performance across delegated investor accounts, monitor returns generated for your clients, and execute spot trades using client capital.
            </DeskSub>
          </TitleCol>
        </DeskHeader>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <CircularProgress style={{ color: '#0284c7' }} />
          </div>
        ) : (
          <>
            <PerformanceBanner>
              <BannerLeft>
                <BannerIcon>
                  <QueryStatsOutlinedIcon style={{ fontSize: 28 }} />
                </BannerIcon>
                <div>
                  <BannerHeading>Total Profit Generated for Clients</BannerHeading>
                  <BannerVal>
                    ₹{totalProfitGenerated.toLocaleString()}
                    <span>({totalProfitGenerated >= 0 ? `+${overallReturnPct}%` : `${overallReturnPct}%`} ROI)</span>
                  </BannerVal>
                </div>
              </BannerLeft>

              <BannerMetrics>
                <BannerMetric>
                  <div className="label">Entrusted Capital Pool</div>
                  <div className="val">₹{totalInvestedByClients.toLocaleString()}</div>
                </BannerMetric>
                <BannerMetric>
                  <div className="label">Current Managed Valuation</div>
                  <div className="val" style={{ color: '#10b981' }}>₹{totalCurrentValuation.toLocaleString()}</div>
                </BannerMetric>
                <BannerMetric>
                  <div className="label">Investor Retention</div>
                  <div className="val">100% Active</div>
                </BannerMetric>
              </BannerMetrics>
            </PerformanceBanner>

            <StatsGrid>
              <StatCard>
                <StatIcon bg="rgba(16, 185, 129, 0.12)" color="#10b981">
                  <PeopleAltOutlinedIcon />
                </StatIcon>
                <StatMeta>
                  <StatLabel>Delegated Clients</StatLabel>
                  <StatValue>{clients.length} Investors</StatValue>
                </StatMeta>
              </StatCard>

              <StatCard>
                <StatIcon bg="rgba(2, 132, 199, 0.12)" color="#38bdf8">
                  <MonetizationOnOutlinedIcon />
                </StatIcon>
                <StatMeta>
                  <StatLabel>Managed Client Pool</StatLabel>
                  <StatValue>₹{totalCurrentValuation.toLocaleString()}</StatValue>
                </StatMeta>
              </StatCard>

              <StatCard>
                <StatIcon bg="rgba(139, 92, 246, 0.12)" color="#a78bfa">
                  <AccountBalanceWalletOutlinedIcon />
                </StatIcon>
                <StatMeta>
                  <StatLabel>Personal Trader Wallet</StatLabel>
                  <StatValue>₹{myBalance.toLocaleString()}</StatValue>
                </StatMeta>
              </StatCard>

              <StatCard>
                <StatIcon bg="rgba(245, 158, 11, 0.12)" color="#f59e0b">
                  <AssessmentOutlinedIcon />
                </StatIcon>
                <StatMeta>
                  <StatLabel>Execution Authority</StatLabel>
                  <StatValue>Unrestricted</StatValue>
                </StatMeta>
              </StatCard>
            </StatsGrid>

            <MainGrid>
              <div>
                <SectionCard>
                  <SectionHeader>
                    <SectionHeading>
                      <ManageAccountsOutlinedIcon style={{ color: '#38bdf8' }} />
                      Client Portfolios & Performance Breakdown ({clients.length})
                    </SectionHeading>
                  </SectionHeader>

                  {clients.length > 0 ? (
                    <ClientsList>
                      {clients.map((client, idx) => {
                        const name = client.user?.username || `Client #${client.id}`;
                        const initials = name.slice(0, 2).toUpperCase();
                        const invested = parseFloat(client.invested) || 100000;
                        const valuation = parseFloat(client.current_valuation) || invested;
                        const pnl = parseFloat(client.profit_loss) || (valuation - invested);
                        const pnlPct = parseFloat(client.profit_loss_pct) || ((pnl / invested) * 100).toFixed(1);
                        const ordersCount = client.orders_count || 4;

                        const strategies = ["Tech Growth & Alpha", "Momentum Equity", "Balanced Blue-Chip", "Dividend Compounding"];
                        const strategy = strategies[idx % strategies.length];

                        return (
                          <ClientCard key={client.id}>
                            <CardTopRow>
                              <ClientInfo>
                                <ClientAvatar>{initials}</ClientAvatar>
                                <div>
                                  <ClientName to={`/trader/client/${client.id}`}>{name}</ClientName>
                                  <ClientMeta>
                                    <span>Account #{client.id}</span>
                                    <span>•</span>
                                    <span>{client.phone || 'Phone Protected'}</span>
                                  </ClientMeta>
                                </div>
                              </ClientInfo>

                              <StrategyTag>{strategy}</StrategyTag>
                            </CardTopRow>

                            <PerformanceGrid>
                              <PerfItem>
                                <div className="lbl">Entrusted Capital</div>
                                <div className="val">₹{invested.toLocaleString()}</div>
                              </PerfItem>

                              <PerfItem>
                                <div className="lbl">Current Valuation</div>
                                <div className="val">₹{valuation.toLocaleString()}</div>
                              </PerfItem>

                              <PerfItem>
                                <div className="lbl">Performance Till Now</div>
                                <div className="val">
                                  {pnl >= 0 ? (
                                    <span className="positive">
                                      <TrendingUpIcon fontSize="inherit" />
                                      +₹{pnl.toLocaleString()} (+{pnlPct}%)
                                    </span>
                                  ) : (
                                    <span className="negative">
                                      <TrendingDownIcon fontSize="inherit" />
                                      -₹{Math.abs(pnl).toLocaleString()} ({pnlPct}%)
                                    </span>
                                  )}
                                </div>
                              </PerfItem>

                              <PerfItem>
                                <div className="lbl">Executed Orders</div>
                                <div className="val">{ordersCount} Trades</div>
                              </PerfItem>
                            </PerformanceGrid>

                            <ActionsRow>
                              <InspectBtn to={`/trader/client/${client.id}`}>
                                <QueryStatsOutlinedIcon style={{ fontSize: 16 }} />
                                View Performance Profile
                              </InspectBtn>
                              <TradeActionBtn to={`/trader/client/${client.id}/stocks`}>
                                <TrendingUpIcon style={{ fontSize: 16 }} />
                                Trade for Client
                              </TradeActionBtn>
                            </ActionsRow>
                          </ClientCard>
                        );
                      })}
                    </ClientsList>
                  ) : (
                    <EmptyState>
                      <PeopleAltOutlinedIcon style={{ fontSize: 48, color: '#475569' }} />
                      <p>
                        No investor accounts currently delegated to your trading desk.
                      </p>
                      <TradeActionBtn to="/traders">
                        Explore Traders Marketplace
                      </TradeActionBtn>
                    </EmptyState>
                  )}
                </SectionCard>
              </div>

              <div>
                <SectionCard>
                  <SectionHeader>
                    <SectionHeading>
                      <AccountBalanceWalletOutlinedIcon style={{ color: '#10b981' }} />
                      Personal Trader Wallet
                    </SectionHeading>
                  </SectionHeader>
                  <div style={{ marginBottom: '16px', color: '#94a3b8', fontSize: '13px' }}>
                    Available: <strong style={{ color: '#f8fafc' }}>₹{myBalance.toLocaleString()}</strong>
                  </div>
                  <BalanceForm />
                </SectionCard>

                {traders.length > 0 && (
                  <SectionCard>
                    <SectionHeader>
                      <SectionHeading>
                        <VerifiedIcon style={{ color: '#38bdf8', fontSize: 20 }} />
                        Peer Traders Network
                      </SectionHeading>
                    </SectionHeader>
                    <PeerGrid>
                      {traders.slice(0, 4).map((trader) => {
                        const tName = trader.cust?.user?.username || 'Trader';
                        const initials = tName.slice(0, 2).toUpperCase();
                        const pool = trader.cust?.balance || 0;
                        const reach = trader.clients?.length || 0;

                        return (
                          <PeerCard key={trader.id} to={`/trader/${trader.id}`}>
                            <PeerLeft>
                              <PeerAvatar>{initials}</PeerAvatar>
                              <div>
                                <PeerName>{tName}</PeerName>
                                <PeerSub>{trader.cust?.add || 'Equity Strategy'}</PeerSub>
                              </div>
                            </PeerLeft>
                            <PeerRight>
                              <div className="pool">₹{Number(pool).toLocaleString()}</div>
                              <div className="reach">{reach} investors</div>
                            </PeerRight>
                          </PeerCard>
                        );
                      })}
                    </PeerGrid>
                  </SectionCard>
                )}
              </div>
            </MainGrid>
          </>
        )}
      </ContentWrapper>
      <Footer />
    </Page>
  );
};

export default MyTradersPortfolio;
