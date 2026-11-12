import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CircularProgress } from '@mui/material';
import styled from 'styled-components';
import useApiRequest from './useApiRequest';
import useAxios from '../utils/useAxios';
import AuthContext from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import VerifiedIcon from '@mui/icons-material/Verified';
import SearchIcon from '@mui/icons-material/Search';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';

const Container = styled.div`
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
    border-color: #0284c7;
    box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.2);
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

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
`;

const Card = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(56, 189, 248, 0.35);
    transform: translateY(-3px);
  }
`;

const ProfileRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
`;

const Avatar = styled.div`
  width: 54px;
  height: 54px;
  border-radius: 16px;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: white;
  font-size: 18px;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
`;

const ProfileInfo = styled.div``;

const TraderName = styled(Link)`
  color: #f8fafc;
  font-size: 18px;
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

const TraderBio = styled.div`
  color: #64748b;
  font-size: 13px;
  margin-top: 2px;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 20px;
`;

const StatItem = styled.div``;

const StatLabel = styled.div`
  font-size: 11px;
  text-transform: uppercase;
  color: #64748b;
  font-weight: 700;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
`;

const StatVal = styled.div`
  font-size: 16px;
  font-weight: 800;
  color: ${(props) => props.color || '#f8fafc'};
`;

const ActionRow = styled.div`
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 10px;
`;

const HireBtn = styled.button`
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, #0369a1 0%, #075985 100%);
    transform: translateY(-1px);
  }
`;

const ProfileBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.03);
  color: #cbd5e1;
  padding: 10px 16px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    color: white;
    text-decoration: none;
  }
`;

const Traders = () => {
  const [traders, setTraders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState('');
  const [hiringId, setHiringId] = useState(null);

  const { hitRequest } = useApiRequest();
  const api = useAxios();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { showToast } = useToast();

  useEffect(() => {
    const fetchTraders = async () => {
      try {
        const data = await hitRequest('/trader/');
        if (Array.isArray(data)) {
          setTraders(data);
        }
      } catch (err) {
        console.error('Error fetching traders:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTraders();
  }, [hitRequest]);

  const handleHire = async (traderId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setHiringId(traderId);
    try {
      const response = await api.get(`/account/hire_trader/${traderId}/`);
      if (response.data && response.data.response) {
        showToast(response.data.response, 'success');
      }
      navigate('/portfolio');
    } catch (err) {
      console.error(err);
      showToast('Could not complete hiring request.', 'error');
    } finally {
      setHiringId(null);
    }
  };

  const filteredTraders = traders.filter((t) => {
    const username = t.cust?.user?.username || '';
    return username.toLowerCase().includes(filterQuery.toLowerCase());
  });

  return (
    <Container>
      <PageHeader>
        <TitleCol>
          <Heading>Verified Traders Marketplace</Heading>
          <Subheading>
            Connect with professional traders, allocate investment capital, and track delegated portfolios in real-time
          </Subheading>
        </TitleCol>

        <SearchBox>
          <SearchIcon style={{ color: '#64748b', fontSize: 20 }} />
          <SearchInput
            type="text"
            placeholder="Search traders by name..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
          />
        </SearchBox>
      </PageHeader>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <CircularProgress style={{ color: '#0284c7' }} />
        </div>
      ) : filteredTraders.length > 0 ? (
        <Grid>
          {filteredTraders.map((trader) => {
            const username = trader.cust?.user?.username || 'Trader';
            const initials = username.slice(0, 2).toUpperCase();
            const clientCount = trader.clients ? trader.clients.length : 0;
            const balance = trader.cust?.balance || 0;

            return (
              <Card key={trader.id}>
                <div>
                  <ProfileRow>
                    <Avatar>{initials}</Avatar>
                    <ProfileInfo>
                      <TraderName to={`/trader/${trader.id}`}>
                        {username}
                        <VerifiedIcon style={{ color: '#38bdf8', fontSize: 18 }} />
                      </TraderName>
                      <TraderBio>Equity Portfolio Manager</TraderBio>
                    </ProfileInfo>
                  </ProfileRow>

                  <StatsGrid>
                    <StatItem>
                      <StatLabel>
                        <GroupOutlinedIcon style={{ fontSize: 14 }} />
                        Clients
                      </StatLabel>
                      <StatVal>{clientCount} Investors</StatVal>
                    </StatItem>
                    <StatItem>
                      <StatLabel>
                        <MonetizationOnOutlinedIcon style={{ fontSize: 14 }} />
                        Pool Size
                      </StatLabel>
                      <StatVal color="#10b981">₹{balance.toLocaleString()}</StatVal>
                    </StatItem>
                  </StatsGrid>
                </div>

                <ActionRow>
                  <HireBtn
                    onClick={() => handleHire(trader.id)}
                    disabled={hiringId === trader.id}
                  >
                    {hiringId === trader.id ? 'Connecting...' : 'Hire Trader'}
                  </HireBtn>
                  <ProfileBtn to={`/trader/${trader.id}`}>View Profile</ProfileBtn>
                </ActionRow>
              </Card>
            );
          })}
        </Grid>
      ) : (
        <p style={{ color: '#64748b', textAlign: 'center', padding: '60px 0' }}>
          No traders found matching "{filterQuery}".
        </p>
      )}
    </Container>
  );
};

export default Traders;
