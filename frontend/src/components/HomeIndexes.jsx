import React, { useContext } from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import { LiveMarketContext } from '../context/LiveMarketContext';

const Section = styled.div`
  max-width: 1280px;
  margin: -24px auto 36px;
  padding: 0 24px;
  position: relative;
  z-index: 10;
`;

const IndicesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;

  @media (max-width: 1024px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 580px) {
    grid-template-columns: 1fr;
  }
`;

const IndexCard = styled(Link)`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 16px 20px;
  box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.4);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  text-decoration: none;
  display: block;
  cursor: pointer;

  &:hover {
    border-color: rgba(56, 189, 248, 0.5);
    transform: translateY(-2px);
    background: #24334a;
    box-shadow: 0 12px 25px -4px rgba(56, 189, 248, 0.2);
    text-decoration: none;
  }
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
`;

const IndexName = styled.span`
  color: #94a3b8;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  display: flex;
  align-items: center;
  gap: 6px;
`;

const ChangePill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  color: ${(props) => (props.negative ? '#ef4444' : '#10b981')};
  background: ${(props) => (props.negative ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)')};
`;

const BottomRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
`;

const IndexValue = styled.span`
  color: #f8fafc;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.5px;
`;

const PointsChange = styled.span`
  font-size: 12px;
  color: #64748b;
  font-weight: 500;
`;

const ViewGraphPrompt = styled.div`
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed rgba(255, 255, 255, 0.08);
  font-size: 11px;
  color: #38bdf8;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const INDICES = [
  {
    name: 'NIFTY 50',
    route: 'nifty-50',
    symbol: 'NIFTY',
    value: '24,367.90',
    change: '+0.82%',
    points: '+198.40',
    negative: false,
  },
  {
    name: 'SENSEX',
    route: 'sensex',
    symbol: 'SENSEX',
    value: '79,824.15',
    change: '+0.68%',
    points: '+540.20',
    negative: false,
  },
  {
    name: 'BANK NIFTY',
    route: 'bank-nifty',
    symbol: 'BANKNIFTY',
    value: '51,840.60',
    change: '-0.34%',
    points: '-178.90',
    negative: true,
  },
  {
    name: 'NASDAQ 100',
    route: 'nasdaq-100',
    symbol: 'NASDAQ',
    value: '18,421.30',
    change: '+1.24%',
    points: '+225.80',
    negative: false,
  },
];

const HomeIndexes = () => {
  const { ticks } = useContext(LiveMarketContext) || {};

  return (
    <Section>
      <IndicesGrid>
        {INDICES.map((idx) => {
          const tick = ticks ? ticks[idx.symbol] : null;
          const displayValue = tick?.ltp != null
            ? Number(tick.ltp).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : idx.value;

          const pChangeNum = tick?.p_change != null ? Number(tick.p_change) : null;
          const isNegative = pChangeNum != null ? pChangeNum < 0 : idx.negative;
          const displayChange = pChangeNum != null
            ? `${pChangeNum >= 0 ? '+' : ''}${pChangeNum.toFixed(2)}%`
            : idx.change;

          const changePointsNum = tick?.change != null ? Number(tick.change) : null;
          const displayPoints = changePointsNum != null
            ? `${changePointsNum >= 0 ? '+' : ''}${changePointsNum.toFixed(2)}`
            : idx.points;

          return (
            <IndexCard key={idx.route} to={`/stock/${idx.route}`}>
              <TopRow>
                <IndexName>
                  {idx.name}
                </IndexName>
                <ChangePill negative={isNegative}>
                  {isNegative ? <TrendingDownIcon style={{ fontSize: 14 }} /> : <TrendingUpIcon style={{ fontSize: 14 }} />}
                  {displayChange}
                </ChangePill>
              </TopRow>
              <BottomRow>
                <IndexValue>{displayValue}</IndexValue>
                <PointsChange>{displayPoints}</PointsChange>
              </BottomRow>
              <ViewGraphPrompt>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ShowChartIcon style={{ fontSize: 13 }} />
                  Open Live Graph & Chart
                </span>
                <ArrowForwardIcon style={{ fontSize: 13 }} />
              </ViewGraphPrompt>
            </IndexCard>
          );
        })}
      </IndicesGrid>
    </Section>
  );
};

export default HomeIndexes;
