import React from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import ComputerIcon from '@mui/icons-material/Computer';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import ElectricCarIcon from '@mui/icons-material/ElectricCar';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

const Container = styled.div`
  max-width: 1280px;
  margin: 40px auto;
  padding: 0 24px;
`;

const SectionHeader = styled.div`
  margin-bottom: 24px;
`;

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

const SectorGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;

  @media (max-width: 1024px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const SectorCard = styled(Link)`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 22px;
  text-decoration: none;
  transition: all 0.2s ease;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  &:hover {
    border-color: rgba(16, 185, 129, 0.3);
    transform: translateY(-2px);
    text-decoration: none;
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
`;

const IconWrap = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: ${(props) => props.bg || 'rgba(56, 189, 248, 0.15)'};
  color: ${(props) => props.color || '#38bdf8'};
  display: flex;
  align-items: center;
  justify-content: center;
`;

const GainBadge = styled.span`
  color: #10b981;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 2px;
`;

const SectorName = styled.h3`
  color: #f8fafc;
  font-size: 17px;
  font-weight: 700;
  margin: 0 0 6px 0;
`;

const SectorCap = styled.div`
  color: #64748b;
  font-size: 13px;
`;

const HomeCategories = () => {
  const sectors = [
    {
      name: 'Technology',
      icon: <ComputerIcon />,
      bg: 'rgba(56, 189, 248, 0.15)',
      color: '#38bdf8',
      cap: '₹8.12 Trillion • 142 Stocks',
      gain: '+2.45%'
    },
    {
      name: 'Banking & Finance',
      icon: <AccountBalanceIcon />,
      bg: 'rgba(16, 185, 129, 0.15)',
      color: '#10b981',
      cap: '₹6.40 Trillion • 88 Stocks',
      gain: '+1.18%'
    },
    {
      name: 'Automotive & EV',
      icon: <ElectricCarIcon />,
      bg: 'rgba(245, 158, 11, 0.15)',
      color: '#f59e0b',
      cap: '₹3.95 Trillion • 52 Stocks',
      gain: '+3.10%'
    },
    {
      name: 'Energy & Power',
      icon: <LocalGasStationIcon />,
      bg: 'rgba(168, 85, 247, 0.15)',
      color: '#a855f7',
      cap: '₹4.80 Trillion • 64 Stocks',
      gain: '+0.85%'
    }
  ];

  return (
    <Container>
      <SectionHeader>
        <SectionTitle>Market Sectors</SectionTitle>
        <SectionSub>Discover sector allocations and thematic market performances</SectionSub>
      </SectionHeader>

      <SectorGrid>
        {sectors.map((s, index) => (
          <SectorCard to="/stocks" key={index}>
            <CardTop>
              <IconWrap bg={s.bg} color={s.color}>
                {s.icon}
              </IconWrap>
              <GainBadge>
                <TrendingUpIcon style={{ fontSize: 14 }} />
                {s.gain}
              </GainBadge>
            </CardTop>
            <div>
              <SectorName>{s.name}</SectorName>
              <SectorCap>{s.cap}</SectorCap>
            </div>
          </SectorCard>
        ))}
      </SectorGrid>
    </Container>
  );
};

export default HomeCategories;
