import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CircularProgress } from '@mui/material';
import styled, { keyframes, css } from 'styled-components';
import PopUp from './PopUp';
import AuthContext from '../context/AuthContext';
import { LiveMarketContext } from '../context/LiveMarketContext';
import useApiRequest from './useApiRequest';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import StockLogo, { getStockMeta } from './StockLogo';

const SectionContainer = styled.div`
  max-width: 1280px;
  margin: 40px auto;
  padding: 0 24px;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 24px;
`;

const TitleCol = styled.div``;

const SectionTitle = styled.h2`
  color: #f8fafc;
  font-size: 26px;
  font-weight: 800;
  margin: 0 0 6px 0;
  letter-spacing: -0.5px;
`;

const SectionSub = styled.p`
  color: #64748b;
  font-size: 14px;
  margin: 0;
`;

const ViewAllLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #10b981;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    color: #34d399;
    transform: translateX(3px);
    text-decoration: none;
  }
`;

const StocksGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
`;

const StockCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(16, 185, 129, 0.35);
    transform: translateY(-3px);
    box-shadow: 0 15px 30px -5px rgba(0, 0, 0, 0.5);
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
`;

const AvatarSymbol = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: white;
  font-size: 15px;
`;

const CapBadge = styled.span`
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
`;

const StockDetails = styled.div`
  margin-bottom: 20px;
`;

const StockName = styled(Link)`
  color: #f8fafc;
  font-size: 17px;
  font-weight: 700;
  text-decoration: none;
  display: block;
  margin-bottom: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &:hover {
    color: #10b981;
    text-decoration: none;
  }
`;

const PriceRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
`;

const flashGreen = keyframes`
  0% { color: #34d399; transform: scale(1.04); }
  100% { color: #ffffff; transform: scale(1); }
`;

const flashRed = keyframes`
  0% { color: #f87171; transform: scale(1.04); }
  100% { color: #ffffff; transform: scale(1); }
`;

const Price = styled.span`
  color: #ffffff;
  font-size: 22px;
  font-weight: 800;
  display: inline-block;
  transition: all 0.2s ease;
  animation: ${({ flash }) =>
    flash === 'up'
      ? css`${flashGreen} 0.6s ease-out`
      : flash === 'down'
      ? css`${flashRed} 0.6s ease-out`
      : 'none'};
`;

const TrendBadge = styled.span`
  color: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 2px;
`;

const ActionRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 8px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
`;

const BuyBtn = styled.button`
  background: #10b981;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #059669;
  }
`;

const SellBtn = styled.button`
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
  padding: 8px 12px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(239, 68, 68, 0.25);
  }
`;

const WatchlistIconBtn = styled.button`
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;

  &:hover {
    color: #f59e0b;
    border-color: #f59e0b;
    background: rgba(245, 158, 11, 0.1);
  }
`;

const HomeStocks = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [selectedStockObj, setSelectedStockObj] = useState(null);
  const [actionType, setActionType] = useState(null);

  const { hitRequest } = useApiRequest();
  const { user } = useContext(AuthContext);
  const { getLiveQuote } = useContext(LiveMarketContext) || {};
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const data = await hitRequest('/stock/');
        if (Array.isArray(data)) {
          setStocks(data);
        }
      } catch (err) {
        console.error('Failed to load stocks:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStocks();
  }, [hitRequest]);

  const handleOpenPopup = (stockId, type) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const found = stocks.find((s) => s.id === stockId);
    setSelectedStock(stockId);
    setSelectedStockObj(found || null);
    setActionType(type);
    setOpenPopup(true);
  };

  const getTicker = (name) => {
    const match = name.match(/\(([^)]+)\)/);
    if (match) return match[1];
    return name.slice(0, 4).toUpperCase();
  };

  const displayedStocks = stocks.slice(0, 4);

  return (
    <SectionContainer>
      <SectionHeader>
        <TitleCol>
          <SectionTitle>Trending Stocks</SectionTitle>
          <SectionSub>High-liquidity instruments available for direct trading or trader delegation</SectionSub>
        </TitleCol>
        <ViewAllLink to="/stocks">
          View All Stocks
          <ArrowForwardIcon style={{ fontSize: 16 }} />
        </ViewAllLink>
      </SectionHeader>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <CircularProgress style={{ color: '#10b981' }} />
        </div>
      ) : displayedStocks.length > 0 ? (
        <StocksGrid>
          {displayedStocks.map((stock) => {
            const live = getLiveQuote ? getLiveQuote(stock.name, stock.price) : null;
            const currentPrice = live?.price ? live.price : stock.price;
            const pChange = live?.p_change !== undefined ? live.p_change : (stock.p_change || 0);
            const isUp = pChange >= 0;
            const meta = getStockMeta(stock.name);

            return (
              <StockCard key={stock.id}>
                <div>
                  <CardTop>
                    <StockLogo name={stock.name} size={40} />
                    <CapBadge>{meta.code}</CapBadge>
                  </CardTop>

                  <StockDetails>
                    <StockName to={`/stock/${stock.id}`}>{meta.name}</StockName>
                    <PriceRow>
                      <Price flash={live?.flash}>
                        ₹{Number(currentPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Price>
                      <TrendBadge isUp={isUp}>
                        {isUp ? <TrendingUpIcon style={{ fontSize: 16 }} /> : <TrendingDownIcon style={{ fontSize: 16 }} />}
                        {isUp ? '+' : ''}{Number(pChange).toFixed(2)}%
                      </TrendBadge>
                    </PriceRow>
                  </StockDetails>
                </div>

                <ActionRow>
                  <BuyBtn onClick={() => handleOpenPopup(stock.id, 'buy')}>BUY</BuyBtn>
                  <SellBtn onClick={() => handleOpenPopup(stock.id, 'sell')}>SELL</SellBtn>
                  <WatchlistIconBtn
                    title="Add to Watchlist"
                    onClick={() => handleOpenPopup(stock.id, 'add')}
                  >
                    <BookmarkAddOutlinedIcon style={{ fontSize: 18 }} />
                  </WatchlistIconBtn>
                </ActionRow>
              </StockCard>
            );
          })}
        </StocksGrid>
      ) : (
        <p style={{ color: '#64748b' }}>No stocks currently listed in market.</p>
      )}

      <PopUp
        open={openPopup}
        onClose={() => setOpenPopup(false)}
        actionType={actionType}
        stockId={selectedStock}
        stock={selectedStockObj}
      />
    </SectionContainer>
  );
};

export default HomeStocks;
