import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  Badge,
  Menu,
  MenuItem,
  IconButton,
  Popover,
  Typography,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  AccountCircle as AccountCircleIcon,
  Search as SearchIcon,
  NotificationsNone as NotificationsIcon,
  AccountBalanceWalletOutlined as WalletIcon,
  BookmarkBorder as BookmarkIcon,
  Logout as LogoutIcon,
  ShowChart as ShowChartIcon,
  PeopleOutline as PeopleIcon,
  WorkspacePremium as PremiumIcon,
  VerifiedUserOutlined as VerifiedUserIcon
} from '@mui/icons-material';
import styled from 'styled-components';
import axios from 'axios';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDematVerification } from '../context/DematVerificationContext';
import useAxios from '../utils/useAxios';

const NavContainer = styled.nav`
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(15, 23, 42, 0.95);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  height: 70px;
`;

const NavWrapper = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
`;

const Left = styled.div`
  display: flex;
  align-items: center;
  gap: 32px;
`;

const Logo = styled(Link)`
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: #ffffff;
  font-weight: 800;
  font-size: 22px;
  letter-spacing: -0.5px;

  span.accent {
    color: #10b981;
  }
`;

const LogoIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #10b981 0%, #0284c7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
`;

const NavLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  @media (max-width: 900px) {
    display: none;
  }
`;

const StyledNavLink = styled(Link)`
  padding: 8px 14px;
  border-radius: 8px;
  color: ${(props) => (props.active ? '#10b981' : '#94a3b8')};
  background: ${(props) => (props.active ? 'rgba(16, 185, 129, 0.1)' : 'transparent')};
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s ease;

  &:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.06);
    text-decoration: none;
  }
`;

const Center = styled.div`
  flex: 1;
  max-width: 380px;

  @media (max-width: 640px) {
    display: none;
  }
`;

const SearchForm = styled.form`
  display: flex;
  align-items: center;
  background: rgba(30, 41, 59, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 6px 14px;
  transition: all 0.2s ease;

  &:focus-within {
    border-color: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
  }
`;

const SearchInput = styled.input`
  border: none;
  background: transparent;
  color: #ffffff;
  font-size: 14px;
  width: 100%;
  margin-left: 8px;

  &:focus {
    outline: none;
  }

  &::placeholder {
    color: #64748b;
  }
`;

const Right = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`;

const PrimaryBtn = styled(Link)`
  padding: 8px 18px;
  border-radius: 8px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25);
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    box-shadow: 0 6px 16px rgba(16, 185, 129, 0.35);
    color: #ffffff;
    text-decoration: none;
    transform: translateY(-1px);
  }
`;

const SecondaryBtn = styled(Link)`
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #f1f5f9;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.3);
    color: #ffffff;
    text-decoration: none;
  }
`;

const UserPill = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f1f5f9;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(51, 65, 85, 0.9);
    border-color: rgba(16, 185, 129, 0.4);
  }
`;

const DematBalancePill = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #10b981;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(16, 185, 129, 0.22);
    border-color: #10b981;
    transform: translateY(-1px);
  }

  span.tag {
    font-size: 9px;
    background: rgba(16, 185, 129, 0.2);
    padding: 2px 5px;
    border-radius: 4px;
    letter-spacing: 0.5px;
  }
`;

const EarnBtn = styled.button`
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.3);
  color: #fbbf24;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(245, 158, 11, 0.25);
    border-color: #f59e0b;
  }

  @media (max-width: 1024px) {
    display: none;
  }
`;

const Navbar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [userAnchor, setUserAnchor] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { user, logoutUser } = useContext(AuthContext);
  const { showToast } = useToast();
  const { isDematVerified, dematAccount, dematFunds } = useDematVerification();
  const api = useAxios();

  const fetchNotifications = useCallback(async () => {
    setLoadingNotifs(true);
    try {
      const response = await api.get('/account/notifications/');
      if (response.data && response.data.notifications) {
        setNotifications(response.data.notifications);
      }
    } catch {
      setNotifications([]);
    } finally {
      setLoadingNotifs(false);
    }
  }, [api]);

  useEffect(() => {
    if (notifAnchor && user) {
      fetchNotifications();
    }
  }, [notifAnchor, user, fetchNotifications]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      axios
        .post('/account/search/', { key: searchTerm })
        .then((res) => {
          navigate('/search', { state: { results: res.data } });
        })
        .catch(() => {
          navigate(`/stocks`);
        });
    }
  };

  const handleUpgradeTrader = async () => {
    try {
      const response = await api.get('/account/update/');
      if (response.data && response.data.response) {
        showToast(response.data.response, 'info');
      }
      navigate('/Earn');
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.response || 'Demat verification required. You must connect your Upstox Demat account before upgrading to Trader.';
      showToast(errMsg, 'error');
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <NavContainer>
      <NavWrapper>
        <Left>
          <Logo to="/">
            <LogoIcon>
              <ShowChartIcon fontSize="small" />
            </LogoIcon>
            <span>Free<span className="accent">Finance</span></span>
          </Logo>

          <NavLinks>
            <StyledNavLink to="/stocks" active={isActive('/stocks') ? 1 : 0}>
              Market
            </StyledNavLink>
            <StyledNavLink to="/traders" active={isActive('/traders') ? 1 : 0}>
              Top Traders
            </StyledNavLink>
            {user && (
              <>
                <StyledNavLink to="/watchlist" active={isActive('/watchlist') ? 1 : 0}>
                  Watchlist
                </StyledNavLink>
                <StyledNavLink to="/portfolio" active={isActive('/portfolio') ? 1 : 0}>
                  Portfolio
                </StyledNavLink>
                <StyledNavLink to="/my_stocks" active={isActive('/my_stocks') ? 1 : 0}>
                  My Stocks
                </StyledNavLink>
              </>
            )}
          </NavLinks>
        </Left>

        <Center>
          <SearchForm onSubmit={handleSearch}>
            <SearchIcon style={{ color: '#64748b', fontSize: 20 }} />
            <SearchInput
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search stocks, traders, tickers..."
            />
          </SearchForm>
        </Center>

        <Right>
          {user ? (
            <>
              <EarnBtn onClick={handleUpgradeTrader}>
                <PremiumIcon style={{ fontSize: 16 }} />
                Trader Mode
              </EarnBtn>

              <IconButton
                onClick={(e) => setNotifAnchor(e.currentTarget)}
                style={{ color: '#94a3b8' }}
              >
                <Badge color="error" variant="dot">
                  <NotificationsIcon />
                </Badge>
              </IconButton>

              {isDematVerified && (
                <DematBalancePill onClick={() => navigate('/profile')} title="Live Upstox Demat Funds. Click to view profile.">
                  <WalletIcon style={{ fontSize: 16 }} />
                  <span>₹{Number(dematFunds?.availableMargin || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  <span className="tag">UPSTOX</span>
                </DematBalancePill>
              )}

              <UserPill onClick={(e) => setUserAnchor(e.currentTarget)}>
                <AccountCircleIcon style={{ color: isDematVerified ? '#10b981' : '#a855f7', fontSize: 22 }} />
                <span>{dematAccount?.accountHolder || user.username || 'Account'}</span>
                {isDematVerified ? (
                  <span style={{ fontSize: 10, background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                    VERIFIED
                  </span>
                ) : (
                  <span style={{ fontSize: 10, background: 'rgba(148, 163, 184, 0.2)', color: '#94a3b8', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                    VIEW-ONLY
                  </span>
                )}
              </UserPill>

              {/* User Dropdown Menu */}
              <Menu
                anchorEl={userAnchor}
                open={Boolean(userAnchor)}
                onClose={() => setUserAnchor(null)}
                PaperProps={{
                  style: {
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.1)',
                    minWidth: 190,
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                  },
                }}
              >
                <MenuItem onClick={() => { setUserAnchor(null); navigate('/profile'); }}>
                  <AccountCircleIcon style={{ marginRight: 10, fontSize: 18, color: '#10b981' }} />
                  My Demat Profile & Funds
                </MenuItem>
                <MenuItem onClick={() => { setUserAnchor(null); navigate('/portfolio'); }}>
                  <WalletIcon style={{ marginRight: 10, fontSize: 18, color: '#38bdf8' }} />
                  Portfolio & Wallet
                </MenuItem>
                <MenuItem onClick={() => { setUserAnchor(null); navigate('/my_stocks'); }}>
                  <TrendingUpIcon style={{ marginRight: 10, fontSize: 18, color: '#10b981' }} />
                  My Holdings
                </MenuItem>
                <MenuItem onClick={() => { setUserAnchor(null); navigate('/watchlist'); }}>
                  <BookmarkIcon style={{ marginRight: 10, fontSize: 18, color: '#f59e0b' }} />
                  Watchlist
                </MenuItem>
                <MenuItem onClick={() => { setUserAnchor(null); handleUpgradeTrader(); }}>
                  <PeopleIcon style={{ marginRight: 10, fontSize: 18, color: '#a855f7' }} />
                  Trader Desk
                </MenuItem>
                <Divider style={{ borderColor: 'rgba(255,255,255,0.08)' }} />
                <MenuItem onClick={() => { setUserAnchor(null); logoutUser(); }}>
                  <LogoutIcon style={{ marginRight: 10, fontSize: 18, color: '#ef4444' }} />
                  Sign Out
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <SecondaryBtn to="/login">Sign In</SecondaryBtn>
              <PrimaryBtn to="/register">Connect Demat</PrimaryBtn>
            </>
          )}
        </Right>
      </NavWrapper>

      {/* Notifications Popover */}
      <Popover
        open={Boolean(notifAnchor)}
        anchorEl={notifAnchor}
        onClose={() => setNotifAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          style: {
            backgroundColor: '#1e293b',
            color: '#f8fafc',
            borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.1)',
            width: 320,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
          },
        }}
      >
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)', fontWeight: 600 }}>
          Notifications
        </div>
        <List style={{ padding: 0 }}>
          {loadingNotifs ? (
            <Typography style={{ padding: 20, color: '#94a3b8', fontSize: 14 }}>
              Loading updates...
            </Typography>
          ) : notifications.length > 0 ? (
            notifications.map((n, i) => (
              <ListItem key={i} divider style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <ListItemText primary={n} primaryTypographyProps={{ fontSize: 13, color: '#cbd5e1' }} />
              </ListItem>
            ))
          ) : (
            <Typography style={{ padding: 20, color: '#94a3b8', fontSize: 14 }}>
              No new alerts. Market runs smooth.
            </Typography>
          )}
        </List>
      </Popover>
    </NavContainer>
  );
};

export default Navbar;
