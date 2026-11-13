import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CircularProgress } from '@mui/material';
import styled, { keyframes, css } from 'styled-components';
import PopUp from './PopUp';
import useApiRequest from './useApiRequest';
import AuthContext from '../context/AuthContext';
import { LiveMarketContext } from '../context/LiveMarketContext';
import SearchIcon from '@mui/icons-material/Search';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import BoltIcon from '@mui/icons-material/Bolt';
import FilterListIcon from '@mui/icons-material/FilterList';
import StockLogo, { getStockMeta } from './StockLogo';

export const parseMarketCap = (capStr) => {
  if (!capStr) return 0;
  const str = String(capStr).toUpperCase().trim();
  const num = parseFloat(str);
  if (isNaN(num)) return 0;
  if (str.endsWith('T')) return num * 1e12;
  if (str.endsWith('B')) return num * 1e9;
  if (str.endsWith('M')) return num * 1e6;
  if (str.endsWith('K')) return num * 1e3;
  return num;
};

const Container = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

export const Flex = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
`;

export const Centered = styled.div`
  text-align: center;
`;

const PageHeader = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 28px;
  flex-wrap: wrap;
  gap: 20px;
`;

const TitleCol = styled.div``;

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

const SearchBox = styled.div`
  display: flex;
  align-items: center;
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 8px 16px;
  min-width: 280px;

  &:focus-within {
    border-color: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
  }
`;

const SearchInput = styled.input`
  background: transparent;
  border: none;
  color: white;
  margin-left: 10px;
  font-size: 14px;
  width: 100%;

  &:focus {
    outline: none;
  }

  &::placeholder {
    color: #64748b;
  }
`;

const flashGreen = keyframes`
  0% { color: #34d399; transform: scale(1.04); }
  100% { color: #ffffff; transform: scale(1); }
`;

const flashRed = keyframes`
  0% { color: #f87171; transform: scale(1.04); }
  100% { color: #ffffff; transform: scale(1); }
`;

/* Controls & Filters Bar */
const ControlsBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
`;

const FilterTabs = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const FilterPill = styled.button`
  background: ${({ active }) => (active ? 'rgba(16, 185, 129, 0.15)' : '#1e293b')};
  color: ${({ active }) => (active ? '#34d399' : '#94a3b8')};
  border: 1px solid ${({ active }) => (active ? '#10b981' : 'rgba(255, 255, 255, 0.08)')};
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
    border-color: rgba(255, 255, 255, 0.2);
  }
`;

const SortSelect = styled.select`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 8px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  outline: none;

  &:focus {
    border-color: #10b981;
  }

  option {
    background: #0f172a;
    color: white;
  }
`;

const SymbolBadge = styled.span`
  min-width: 44px;
  height: 40px;
  padding: 0 7px;
  border-radius: 10px;
  background: linear-gradient(135deg, #0f766e 0%, #0e7490 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: #ecfeff;
  font-size: 12px;
  letter-spacing: 0.2px;
`;

const TableShell = styled.div`
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.72);
  box-shadow: 0 18px 48px rgba(2, 6, 23, 0.2);
`;

const TableScroller = styled.div`
  overflow-x: auto;
  scrollbar-color: #334155 transparent;
`;

const StockTable = styled.table`
  width: 100%;
  min-width: 760px;
  border-collapse: collapse;
  text-align: left;

  th {
    padding: 15px 18px;
    color: #94a3b8;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    white-space: nowrap;
  }

  td {
    padding: 13px 18px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    vertical-align: middle;
  }

  tbody tr:last-child td { border-bottom: 0; }
  tbody tr { transition: background 0.15s ease; }
  tbody tr:hover { background: rgba(30, 41, 59, 0.72); }

  @media (max-width: 760px) {
    min-width: 0;
    th, td { padding-left: 12px; padding-right: 12px; }
    th:nth-child(4), td:nth-child(4) { display: none; }
  }
`;

const CompanyCell = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 220px;

  @media (max-width: 760px) {
    min-width: 170px;
    gap: 8px;
  }
`;

const CompanyMeta = styled.div`
  min-width: 0;
`;

const StockTitle = styled(Link)`
  display: block;
  color: #f1f5f9;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.35;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &:hover { color: #5eead4; }
`;

const StockMeta = styled.div`
  margin-top: 4px;
  color: #64748b;
  font-size: 11px;
  white-space: nowrap;
`;

const SparklineWrap = styled.div`
  width: 118px;
  height: 38px;

  @media (max-width: 760px) { width: 82px; }
`;

const SparklineSvg = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
`;

const TrendEmpty = styled.div`
  width: 112px;
  height: 30px;
  border-bottom: 1px dashed rgba(148, 163, 184, 0.35);

  @media (max-width: 760px) { width: 78px; }
`;

const PriceCell = styled.div`
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

const PriceText = styled.div`
  color: #e2e8f0;
  font-size: 14px;
  font-weight: 650;
  animation: ${({ flash }) =>
    flash === 'up'
      ? css`${flashGreen} 0.6s ease-out`
      : flash === 'down'
      ? css`${flashRed} 0.6s ease-out`
      : 'none'};
`;

const ChangeText = styled.div`
  margin-top: 4px;
  color: ${({ isUp }) => (isUp ? '#34d399' : '#fb7185')};
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
`;

const VolumeText = styled.div`
  text-align: right;
  color: #cbd5e1;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

const TradeActions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;

  button { padding: 7px 9px; font-size: 11px; border-radius: 7px; }

  @media (max-width: 760px) {
    button:nth-child(n + 2) { display: none; }
  }
`;

const Sparkline = ({ candles, currentPrice, positive }) => {
  const values = (candles || []).map((candle) => Number(candle.close)).filter(Number.isFinite);
  if (values.length > 1 && Number.isFinite(Number(currentPrice))) values[values.length - 1] = Number(currentPrice);
  if (values.length < 2) return <TrendEmpty aria-label="Trend data unavailable" />;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || Math.max(Math.abs(max) * 0.002, 1);
  const points = values.map((value, index) => ({
    x: 2 + (index / (values.length - 1)) * 108,
    y: 3 + ((max - value) / range) * 23,
  }));
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const area = `${line} L 110 32 L 2 32 Z`;
  const color = positive ? '#34d399' : '#fb7185';

  return (
    <SparklineWrap>
      <SparklineSvg viewBox="0 0 112 36" role="img" aria-label="Recent simulated price trend">
        <line x1="1" y1="32" x2="111" y2="32" stroke="rgba(148, 163, 184, 0.32)" strokeDasharray="2 3" />
        <path d={area} fill={color} fillOpacity="0.09" />
        <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </SparklineSvg>
    </SparklineWrap>
  );
};

const BuyButton = styled.button`
  background: #10b981;
  color: white;
  border: none;
  padding: 9px 14px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #059669;
  }
`;

const SellButton = styled.button`
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
  padding: 9px 14px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(239, 68, 68, 0.25);
  }
`;

const WatchlistButton = styled.button`
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  padding: 9px 12px;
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

const Stocks = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'mega', 'gainers', 'indian'
  const [sortBy, setSortBy] = useState('cap_desc'); // 'cap_desc', 'cap_asc', 'gain_desc', 'price_desc'
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [selectedStockObj, setSelectedStockObj] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [clientId, setClientId] = useState(null);
  const [candleSeries, setCandleSeries] = useState({});

  const { hitRequest } = useApiRequest();
  const requestRef = useRef(hitRequest);
  requestRef.current = hitRequest;
  const { user } = useContext(AuthContext);
  const { getLiveQuote } = useContext(LiveMarketContext) || {};
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if trader delegated ordering client is present in path
    const parts = location.pathname.split('/');
    const idIndex = parts.indexOf('client') + 1;
    if (idIndex !== 0 && !isNaN(parts[idIndex])) {
      setClientId(parts[idIndex]);
    }
  }, [location]);

  useEffect(() => {
    let isMounted = true;
    const fetchStocks = async () => {
      try {
        const data = await requestRef.current('/stock/');
        if (isMounted && Array.isArray(data)) {
          setStocks(data);
        }
      } catch (err) {
        if (isMounted) console.error('Error fetching stock directory:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchStocks();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!stocks.length) return undefined;
    let isMounted = true;

    Promise.all(stocks.map(async (stock) => {
      try {
        const candles = await requestRef.current(`/stock/${stock.id}/candles/?interval=5m&count=36`);
        return [stock.id, Array.isArray(candles) ? candles : []];
      } catch {
        return [stock.id, []];
      }
    })).then((entries) => {
      if (isMounted) setCandleSeries(Object.fromEntries(entries));
    });

    return () => { isMounted = false; };
  }, [stocks]);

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

  // Filter and sort stocks according to user selection
  const filteredAndSortedStocks = useMemo(() => {
    let result = stocks.filter((s) =>
      s.name.toLowerCase().includes(filterQuery.toLowerCase())
    );

    if (activeFilter === 'mega') {
      result = result.filter((s) => parseMarketCap(s.market_cap) >= 1e12);
    } else if (activeFilter === 'gainers') {
      result = result.filter((s) => {
        const live = getLiveQuote ? getLiveQuote(s.name, s.price) : null;
        const pChange = live?.p_change !== undefined ? live.p_change : (s.p_change || 0);
        return pChange > 0;
      });
    } else if (activeFilter === 'indian') {
      result = result.filter((s) =>
        ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK'].some((ticker) =>
          s.name.toUpperCase().includes(ticker)
        )
      );
    }

    result.sort((a, b) => {
      const liveA = getLiveQuote ? getLiveQuote(a.name, a.price) : null;
      const liveB = getLiveQuote ? getLiveQuote(b.name, b.price) : null;
      const priceA = liveA?.price || a.price;
      const priceB = liveB?.price || b.price;
      const changeA = liveA?.p_change !== undefined ? liveA.p_change : (a.p_change || 0);
      const changeB = liveB?.p_change !== undefined ? liveB.p_change : (b.p_change || 0);
      const capA = parseMarketCap(a.market_cap);
      const capB = parseMarketCap(b.market_cap);

      if (sortBy === 'cap_desc') return capB - capA;
      if (sortBy === 'cap_asc') return capA - capB;
      if (sortBy === 'gain_desc') return changeB - changeA;
      if (sortBy === 'price_desc') return priceB - priceA;
      return 0;
    });

    return result;
  }, [stocks, filterQuery, activeFilter, sortBy, getLiveQuote]);

  return (
    <Container>
      <PageHeader>
        <TitleCol>
          <Heading>Market Stocks</Heading>
          <Subheading>
            {clientId
              ? `Executing delegated client orders on behalf of Client #${clientId}`
              : 'Compare market prices, recent trends, and trading volume'}
          </Subheading>
        </TitleCol>

        <SearchBox>
          <SearchIcon style={{ color: '#64748b', fontSize: 20 }} />
          <SearchInput
            type="text"
            placeholder="Filter stocks..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
          />
        </SearchBox>
      </PageHeader>

      {/* Category Pills & Sorting Controls */}
      <ControlsBar>
        <FilterTabs>
          <FilterPill active={activeFilter === 'all'} onClick={() => setActiveFilter('all')}>
            All Stocks ({stocks.length})
          </FilterPill>
          <FilterPill active={activeFilter === 'mega'} onClick={() => setActiveFilter('mega')}>
            <EmojiEventsIcon style={{ fontSize: 15, color: '#f59e0b' }} />
            Mega-Cap Titans (&gt; $1T)
          </FilterPill>
          <FilterPill active={activeFilter === 'gainers'} onClick={() => setActiveFilter('gainers')}>
            <BoltIcon style={{ fontSize: 15, color: '#10b981' }} />
            Top Gainers
          </FilterPill>
          <FilterPill active={activeFilter === 'indian'} onClick={() => setActiveFilter('indian')}>
            Indian Bluechips
          </FilterPill>
        </FilterTabs>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FilterListIcon style={{ color: '#64748b', fontSize: 18 }} />
          <SortSelect value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="cap_desc">Sort: Market Cap (Highest first)</option>
            <option value="cap_asc">Sort: Market Cap (Lowest first)</option>
            <option value="gain_desc">Sort: 24h Top Gainers</option>
            <option value="price_desc">Sort: Price (High to Low)</option>
          </SortSelect>
        </div>
      </ControlsBar>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <CircularProgress style={{ color: '#10b981' }} />
        </div>
      ) : filteredAndSortedStocks.length > 0 ? (
        <TableShell>
          <TableScroller>
            <StockTable aria-label="Market stocks">
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Recent trend</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Market price</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Volume</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Trade</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedStocks.map((stock) => {
                  const live = getLiveQuote ? getLiveQuote(stock.name, stock.price) : null;
                  const currentPrice = live?.price ?? stock.price;
                  const pChange = live?.p_change !== undefined ? live.p_change : (stock.p_change || 0);
                  const dayChange = live?.change !== undefined ? live.change : (stock.change || 0);
                  const isUp = pChange >= 0;
                  const meta = getStockMeta(stock.name);
                  const volume = live?.volume || stock.volume || 0;

                  return (
                    <tr key={stock.id}>
                      <td>
                        <CompanyCell>
                          <StockLogo name={stock.name} size={42} />
                          <CompanyMeta>
                            <StockTitle to={`/stock/${stock.id}`}>{meta.name}</StockTitle>
                            <StockMeta>
                              <span style={{ color: '#38bdf8', fontWeight: 700 }}>{meta.code}</span>
                              <span style={{ color: '#64748b' }}> · {meta.sector}</span>
                              {stock.market_cap ? <span> · Cap {stock.market_cap}</span> : ''}
                            </StockMeta>
                          </CompanyMeta>
                        </CompanyCell>
                      </td>
                      <td>
                        <Sparkline
                          candles={candleSeries[stock.id]}
                          currentPrice={currentPrice}
                          positive={isUp}
                        />
                      </td>
                      <td>
                        <PriceCell>
                          <PriceText flash={live?.flash}>
                            ₹{Number(currentPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </PriceText>
                          <ChangeText isUp={isUp}>
                            {dayChange < 0 ? '-' : '+'}₹{Math.abs(Number(dayChange)).toFixed(2)} ({pChange > 0 ? '+' : ''}{Number(pChange).toFixed(2)}%)
                          </ChangeText>
                        </PriceCell>
                      </td>
                      <td>
                        <VolumeText>{Number(volume).toLocaleString()}</VolumeText>
                      </td>
                      <td>
                        <TradeActions>
                          <BuyButton onClick={() => handleOpenPopup(stock.id, 'buy')}>BUY</BuyButton>
                          <SellButton onClick={() => handleOpenPopup(stock.id, 'sell')}>SELL</SellButton>
                          <WatchlistButton
                            title={`Add ${getTicker(stock.name)} to Watchlist`}
                            aria-label={`Add ${getTicker(stock.name)} to Watchlist`}
                            onClick={() => handleOpenPopup(stock.id, 'add')}
                          >
                            <BookmarkAddOutlinedIcon style={{ fontSize: 16 }} />
                          </WatchlistButton>
                        </TradeActions>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </StockTable>
          </TableScroller>
        </TableShell>
      ) : (
        <p style={{ color: '#64748b', textAlign: 'center', padding: '60px 0' }}>
          No matching stocks found for "{filterQuery}".
        </p>
      )}

      <PopUp
        open={openPopup}
        onClose={() => setOpenPopup(false)}
        actionType={actionType}
        stockId={selectedStock}
        stock={selectedStockObj}
        client_id={clientId}
      />
    </Container>
  );
};

export default Stocks;
