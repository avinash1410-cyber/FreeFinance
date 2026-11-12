import React, { useState, useEffect, useContext } from 'react';
import useAxios from '../utils/useAxios';
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import styled from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { CircularProgress } from '@mui/material';

const PageContainer = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

const Content = styled.div`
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

const WatchlistsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 24px;
`;

const WatchlistCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 24px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const WatchlistHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;

const ListName = styled.h2`
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const StockCount = styled.span`
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 12px;
`;

const StockList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const StockRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 10px;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(16, 185, 129, 0.3);
    background: rgba(30, 41, 59, 0.8);
  }
`;

const StockTitle = styled(Link)`
  color: #f8fafc;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;

  &:hover {
    color: #10b981;
    text-decoration: none;
  }
`;

const StockCap = styled.div`
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
`;

const StockPrice = styled.div`
  font-weight: 800;
  color: #ffffff;
  font-size: 15px;
  text-align: right;
`;

const EmptyState = styled.div`
  background: #1e293b;
  border: 1px dashed rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 60px 24px;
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

export default function Watchlist() {
  const api = useAxios();
  const [watchlists, setWatchlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const res = await api.get("/account/my_watchlist/");
        if (Array.isArray(res.data)) {
          setWatchlists(res.data);
        }
      } catch (error) {
        console.error('Failed to load watchlists:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [api, user, navigate]);

  return (
    <PageContainer>
      <Announcement />
      <Navbar />

      <Content>
        <PageHeader>
          <Heading>My Watchlists</Heading>
          <Subheading>
            Track price fluctuations, benchmark returns, and jump on trading opportunities
          </Subheading>
        </PageHeader>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <CircularProgress style={{ color: '#10b981' }} />
          </div>
        ) : watchlists.length > 0 ? (
          <WatchlistsGrid>
            {watchlists.map((item) => (
              <WatchlistCard key={item.id}>
                <WatchlistHeader>
                  <ListName>
                    <BookmarkIcon style={{ color: '#f59e0b', fontSize: 20 }} />
                    {item.name || 'Default Watchlist'}
                  </ListName>
                  <StockCount>{item.stock ? item.stock.length : 0} Stocks</StockCount>
                </WatchlistHeader>

                <StockList>
                  {item.stock && item.stock.length > 0 ? (
                    item.stock.map((stock) => (
                      <StockRow key={stock.id}>
                        <div>
                          <StockTitle to={`/stock/${stock.id}`}>{stock.name}</StockTitle>
                          <StockCap>Cap: {stock.market_cap || 'Mid/Large'}</StockCap>
                        </div>
                        <div>
                          <StockPrice>₹{stock.price}</StockPrice>
                          <div style={{ color: '#10b981', fontSize: 11, fontWeight: 700, textAlign: 'right' }}>
                            +1.4%
                          </div>
                        </div>
                      </StockRow>
                    ))
                  ) : (
                    <p style={{ color: '#64748b', fontSize: 13, textAlign: 'center', margin: '20px 0' }}>
                      No stocks pinned in this watchlist yet.
                    </p>
                  )}
                </StockList>
              </WatchlistCard>
            ))}
          </WatchlistsGrid>
        ) : (
          <EmptyState>
            <p>You haven't created any custom watchlists yet.</p>
            <EmptyAction to="/stocks">Browse Stocks and Click Add to Watchlist →</EmptyAction>
          </EmptyState>
        )}
      </Content>

      <Footer />
    </PageContainer>
  );
}
