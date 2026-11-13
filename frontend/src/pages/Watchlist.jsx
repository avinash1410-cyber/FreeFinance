import React, { useState, useEffect, useContext, useCallback } from 'react';
import useAxios from '../utils/useAxios';
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import styled, { keyframes, css } from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LiveMarketContext } from '../context/LiveMarketContext';
import StockLogo, { getStockMeta } from '../components/StockLogo';
import PopUp from '../components/PopUp';

import BookmarkIcon from '@mui/icons-material/Bookmark';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CloseIcon from '@mui/icons-material/Close';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import { CircularProgress } from '@mui/material';

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.97); }
  to { opacity: 1; transform: scale(1); }
`;

const pulseGreen = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.03); color: #34d399; }
  100% { transform: scale(1); }
`;

const pulseRed = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.03); color: #f87171; }
  100% { transform: scale(1); }
`;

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
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 32px;
  flex-wrap: wrap;
  gap: 16px;
`;

const HeaderCol = styled.div``;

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

const CreateWatchlistBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
  }
`;

const WatchlistsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 24px;
`;

const WatchlistCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 22px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  transition: border-color 0.2s ease;

  &:hover {
    border-color: rgba(255, 255, 255, 0.16);
  }
`;

const WatchlistHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const ListName = styled.h2`
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0;
`;

const StockCount = styled.span`
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 10px;
`;

const DeleteWatchlistBtn = styled.button`
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  border-radius: 8px;
  transition: all 0.15s ease;

  &:hover {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.12);
  }
`;

const StockList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
`;

const StockRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  transition: all 0.15s ease;

  &:hover {
    border-color: rgba(56, 189, 248, 0.3);
    background: rgba(30, 41, 59, 0.8);
  }
`;

const StockInfoCol = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
`;

const StockTitles = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const StockTitle = styled(Link)`
  color: #f8fafc;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &:hover {
    color: #38bdf8;
    text-decoration: none;
  }
`;

const StockCode = styled.div`
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
`;

const StockPriceCol = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-right: 12px;
`;

const StockPriceText = styled.div`
  font-weight: 800;
  font-size: 14px;
  color: ${({ isUp }) => (isUp ? '#34d399' : '#f87171')};
  transition: all 0.2s ease;
  animation: ${({ flash }) =>
    flash === 'up'
      ? css`${pulseGreen} 0.5s ease-out`
      : flash === 'down'
      ? css`${pulseRed} 0.5s ease-out`
      : 'none'};
`;

const StockChangeText = styled.div`
  font-size: 11px;
  font-weight: 700;
  color: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
  display: flex;
  align-items: center;
  gap: 2px;
`;

const RowActions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const ActionIconBtn = styled.button`
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  border: none;
  color: white;
  transition: all 0.15s ease;
  background: ${({ buy }) => (buy ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)')};
  color: ${({ buy }) => (buy ? '#34d399' : '#f87171')};
  border: 1px solid ${({ buy }) => (buy ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)')};

  &:hover {
    background: ${({ buy }) => (buy ? '#10b981' : '#ef4444')};
    color: white;
  }
`;

const RemoveStockBtn = styled.button`
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 6px;
  transition: all 0.15s ease;

  &:hover {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
  }
`;

const EmptyState = styled.div`
  background: #1e293b;
  border: 1px dashed rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  padding: 60px 24px;
  text-align: center;
  color: #94a3b8;
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(11, 17, 32, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
`;

const ModalCard = styled.div`
  background: #111827;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.85);
  animation: ${fadeIn} 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const ModalTitle = styled.h3`
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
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

const ModalInput = styled.input`
  width: 100%;
  padding: 12px 14px;
  background: #0b1120;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  color: #f8fafc;
  font-size: 14px;
  font-weight: 600;
  outline: none;
  box-sizing: border-box;

  &:focus {
    border-color: #10b981;
  }
`;

const ModalBtnRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
`;

const ModalCancelBtn = styled.button`
  padding: 10px 16px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: #94a3b8;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.05);
  }
`;

const ModalSubmitBtn = styled.button`
  padding: 10px 18px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export default function Watchlist() {
  const api = useAxios();
  const { showToast } = useToast();
  const { user } = useContext(AuthContext);
  const { getLiveQuote, ticks } = useContext(LiveMarketContext) || {};
  const navigate = useNavigate();

  const [watchlists, setWatchlists] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create Watchlist Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [creating, setCreating] = useState(false);

  // Trade PopUp State
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [selectedStockObj, setSelectedStockObj] = useState(null);
  const [actionType, setActionType] = useState('buy');

  const fetchWatchlists = useCallback(async () => {
    try {
      const res = await api.get('/account/my_watchlist/');
      if (Array.isArray(res.data)) {
        setWatchlists(res.data);
      }
    } catch (error) {
      console.error('Failed to load watchlists:', error);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchWatchlists();
  }, [user, navigate, fetchWatchlists]);

  const handleCreateWatchlist = async (e) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/account/create_watchlist/', { name: newListName.trim() });
      showToast(res.data?.response || `Watchlist "${newListName.trim()}" created!`, 'success');
      setNewListName('');
      setCreateModalOpen(false);
      fetchWatchlists();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to create watchlist';
      showToast(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteWatchlist = async (watchlistId, name) => {
    if (!window.confirm(`Are you sure you want to delete the watchlist "${name}"?`)) return;
    try {
      await api.post(`/account/delete_watchlist/${watchlistId}/`);
      showToast(`Watchlist "${name}" deleted`, 'success');
      setWatchlists((prev) => prev.filter((w) => w.id !== watchlistId));
    } catch (err) {
      showToast('Failed to delete watchlist', 'error');
    }
  };

  const handleRemoveStock = async (stockId, watchlistId, stockName) => {
    try {
      await api.post('/account/remove_from_watchlist/', {
        stock_id: stockId,
        watchlist_id: watchlistId,
      });
      showToast(`Removed from watchlist`, 'success');
      setWatchlists((prev) =>
        prev.map((w) => {
          if (w.id === watchlistId) {
            return {
              ...w,
              stock: (w.stock || []).filter((s) => s.id !== stockId),
            };
          }
          return w;
        })
      );
    } catch (err) {
      showToast('Failed to remove stock', 'error');
    }
  };

  const handleOpenTrade = (stock, type) => {
    setSelectedStock(stock.id);
    setSelectedStockObj(stock);
    setActionType(type);
    setOrderModalOpen(true);
  };

  return (
    <PageContainer>
      <Announcement />
      <Navbar />

      <Content>
        <PageHeader>
          <HeaderCol>
            <Heading>My Watchlists</Heading>
            <Subheading>
              Track price fluctuations, benchmark returns, and jump on live trading opportunities
            </Subheading>
          </HeaderCol>
          <CreateWatchlistBtn onClick={() => setCreateModalOpen(true)}>
            <AddIcon fontSize="small" />
            Create Watchlist
          </CreateWatchlistBtn>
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
                  <HeaderLeft>
                    <BookmarkIcon style={{ color: '#f59e0b', fontSize: 22 }} />
                    <ListName>{item.name || 'Default Watchlist'}</ListName>
                    <StockCount>{item.stock ? item.stock.length : 0} Stocks</StockCount>
                  </HeaderLeft>
                  <DeleteWatchlistBtn
                    title={`Delete "${item.name}"`}
                    aria-label={`Delete "${item.name}"`}
                    onClick={() => handleDeleteWatchlist(item.id, item.name)}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </DeleteWatchlistBtn>
                </WatchlistHeader>

                <StockList>
                  {item.stock && item.stock.length > 0 ? (
                    item.stock.map((stock) => {
                      const meta = getStockMeta(stock.name);
                      const sym = meta.symbol;
                      const tick = (ticks && ticks[sym]) || null;
                      const liveQuote = getLiveQuote ? getLiveQuote(stock.name || sym, stock.price) : null;
                      const currentPrice = tick?.ltp ?? (liveQuote?.price || stock.price || 0);
                      const dayChange = tick?.change !== undefined ? tick.change : (liveQuote?.change ?? 0);
                      const pChange = tick?.p_change !== undefined ? tick.p_change : (liveQuote?.p_change ?? 0);
                      const isUp = pChange >= 0;
                      const flash = tick?.flash || liveQuote?.flash;

                      return (
                        <StockRow key={stock.id}>
                          <StockInfoCol>
                            <StockLogo name={stock.name} size={32} />
                            <StockTitles>
                              <StockTitle to={`/stock/${stock.id}`}>{meta.name}</StockTitle>
                              <StockCode>{meta.code}</StockCode>
                            </StockTitles>
                          </StockInfoCol>

                          <StockPriceCol>
                            <StockPriceText isUp={isUp} flash={flash}>
                              ₹{Number(currentPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </StockPriceText>
                            <StockChangeText isUp={isUp}>
                              {isUp ? <TrendingUpIcon style={{ fontSize: 12 }} /> : <TrendingDownIcon style={{ fontSize: 12 }} />}
                              {pChange > 0 ? '+' : ''}{Number(pChange).toFixed(2)}%
                            </StockChangeText>
                          </StockPriceCol>

                          <RowActions>
                            <ActionIconBtn buy onClick={() => handleOpenTrade(stock, 'buy')} title="Buy Stock">
                              BUY
                            </ActionIconBtn>
                            <ActionIconBtn onClick={() => handleOpenTrade(stock, 'sell')} title="Sell Stock">
                              SELL
                            </ActionIconBtn>
                            <RemoveStockBtn
                              onClick={() => handleRemoveStock(stock.id, item.id, stock.name)}
                              title="Remove from Watchlist"
                            >
                              <CloseIcon style={{ fontSize: 16 }} />
                            </RemoveStockBtn>
                          </RowActions>
                        </StockRow>
                      );
                    })
                  ) : (
                    <div style={{ textAlign: 'center', padding: '30px 10px', color: '#64748b' }}>
                      <p style={{ margin: '0 0 10px 0', fontSize: '13px' }}>No stocks pinned in this watchlist yet.</p>
                      <Link to="/stocks" style={{ color: '#10b981', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}>
                        + Add stocks from Market →
                      </Link>
                    </div>
                  )}
                </StockList>
              </WatchlistCard>
            ))}
          </WatchlistsGrid>
        ) : (
          <EmptyState>
            <BookmarkIcon style={{ fontSize: 48, color: '#64748b', marginBottom: 12 }} />
            <h3 style={{ color: '#f8fafc', fontSize: 18, margin: '0 0 8px 0', fontWeight: 800 }}>
              No Custom Watchlists Yet
            </h3>
            <p style={{ margin: '0 0 20px 0', fontSize: 14 }}>
              Create custom watchlists to organize your favorite equities, track live prices, and execute trades rapidly.
            </p>
            <CreateWatchlistBtn onClick={() => setCreateModalOpen(true)}>
              <AddIcon fontSize="small" />
              Create Your First Watchlist
            </CreateWatchlistBtn>
          </EmptyState>
        )}

        {/* Create Watchlist Modal */}
        {createModalOpen && (
          <ModalOverlay onClick={() => setCreateModalOpen(false)}>
            <ModalCard onClick={(e) => e.stopPropagation()}>
              <ModalHeader>
                <ModalTitle>Create New Watchlist</ModalTitle>
                <CloseButton onClick={() => setCreateModalOpen(false)}>
                  <CloseIcon fontSize="small" />
                </CloseButton>
              </ModalHeader>
              <form onSubmit={handleCreateWatchlist} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Watchlist Name
                  </label>
                  <ModalInput
                    type="text"
                    placeholder="e.g. Dividend Kings, Tech Titans, High Beta"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    autoFocus
                  />
                </div>
                <ModalBtnRow>
                  <ModalCancelBtn type="button" onClick={() => setCreateModalOpen(false)}>
                    Cancel
                  </ModalCancelBtn>
                  <ModalSubmitBtn type="submit" disabled={creating || !newListName.trim()}>
                    {creating ? 'Creating...' : 'Create Watchlist'}
                  </ModalSubmitBtn>
                </ModalBtnRow>
              </form>
            </ModalCard>
          </ModalOverlay>
        )}

        {/* Trade PopUp */}
        <PopUp
          open={orderModalOpen}
          onClose={() => setOrderModalOpen(false)}
          actionType={actionType}
          stockId={selectedStock}
          stock={selectedStockObj}
        />
      </Content>

      <Footer />
    </PageContainer>
  );
}
