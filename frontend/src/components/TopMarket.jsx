import React, { useState, useEffect, useContext } from 'react';
import styled, { keyframes } from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { LiveMarketContext } from '../context/LiveMarketContext';

const Container = styled.div`
  max-width: 1280px;
  margin: 40px auto 60px;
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

const TableWrap = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  overflow-x: auto;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const StyledTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  text-align: left;
`;

const Th = styled.th`
  background: rgba(15, 23, 42, 0.6);
  color: #94a3b8;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;

const Td = styled.td`
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  color: #f8fafc;
  font-size: 14px;
  vertical-align: middle;
`;

const flashGreen = keyframes`
  0% { background-color: rgba(16, 185, 129, 0.25); }
  100% { background-color: transparent; }
`;

const flashRed = keyframes`
  0% { background-color: rgba(239, 68, 68, 0.25); }
  100% { background-color: transparent; }
`;

const ClickableRow = styled.tr`
  cursor: pointer;
  transition: background-color 0.2s ease;
  animation: ${(props) =>
    props.flash === 'up'
      ? flashGreen
      : props.flash === 'down'
      ? flashRed
      : 'none'} 0.8s ease;

  &:hover {
    background-color: rgba(255, 255, 255, 0.05);
  }

  &:hover .asset-name {
    color: #38bdf8;
  }

  &:hover .symbol-badge {
    border-color: #38bdf8;
    background: rgba(56, 189, 248, 0.15);
  }
`;

const AssetLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: inherit;

  &:hover {
    text-decoration: none;
    color: inherit;
  }
`;

const SymbolBadge = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 12px;
  color: #38bdf8;
  transition: all 0.2s ease;
`;

const AssetName = styled.div`
  font-weight: 700;
  color: #f8fafc;
  transition: color 0.2s ease;
`;

const AssetSub = styled.div`
  font-size: 12px;
  color: #64748b;
`;

const ChangePill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  color: ${(props) => (props.negative ? '#ef4444' : '#10b981')};
  background: ${(props) =>
    props.negative ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)'};
`;

const TradeBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 16px;
  border-radius: 8px;
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #10b981;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: #10b981;
    color: white;
    text-decoration: none;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
  }
`;

// Seeded database IDs for instantaneous zero-latency navigation
const BASE_ASSETS = [
  { rank: 1, id: 3, symbol: 'NVDA', name: 'NVIDIA Corporation', basePrice: 890, cap: '$2.20T', fallbackVol: '42.8M' },
  { rank: 2, id: 1, symbol: 'AAPL', name: 'Apple Inc.', basePrice: 185, cap: '$2.85T', fallbackVol: '56.1M' },
  { rank: 3, id: 2, symbol: 'MSFT', name: 'Microsoft Corp.', basePrice: 420, cap: '$3.12T', fallbackVol: '28.4M' },
  { rank: 4, id: 4, symbol: 'TSLA', name: 'Tesla Inc.', basePrice: 175, cap: '$558B', fallbackVol: '68.9M' },
  { rank: 5, id: 5, symbol: 'JPM', name: 'JPMorgan Chase & Co.', basePrice: 198, cap: '$569B', fallbackVol: '12.3M' },
  { rank: 6, id: 6, symbol: 'RELIANCE', name: 'Reliance Industries', basePrice: 2950, cap: '$240B', fallbackVol: '8.4M' },
];

const TopMarket = () => {
  const navigate = useNavigate();
  const { getLiveQuote, extractSymbol } = useContext(LiveMarketContext) || {};
  const [stockIdMap, setStockIdMap] = useState({});

  useEffect(() => {
    let isMounted = true;
    axios
      .get('/stock/')
      .then((res) => {
        if (!isMounted || !Array.isArray(res.data)) return;
        const newMap = {};
        res.data.forEach((s) => {
          const sym = extractSymbol ? extractSymbol(s.name) : s.name.match(/\(([^)]+)\)/)?.[1];
          if (sym) {
            newMap[sym.trim().toUpperCase()] = s.id;
          }
        });
        setStockIdMap(newMap);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [extractSymbol]);

  const handleRowClick = (stockId) => {
    if (stockId) {
      navigate(`/stock/${stockId}`);
    }
  };

  return (
    <Container>
      <SectionHeader>
        <SectionTitle>Top Assets by Valuation</SectionTitle>
        <SectionSub>Live pricing and volume leaderboards across top market caps</SectionSub>
      </SectionHeader>

      <TableWrap>
        <StyledTable>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Asset</Th>
              <Th>Price</Th>
              <Th>24h Change</Th>
              <Th>Market Cap</Th>
              <Th>24h Volume</Th>
              <Th style={{ textAlign: 'right' }}>Action</Th>
            </tr>
          </thead>
          <tbody>
            {BASE_ASSETS.map((asset) => {
              const stockId = stockIdMap[asset.symbol] || asset.id;
              const live = getLiveQuote ? getLiveQuote(asset.symbol, asset.basePrice) : null;

              const displayPrice = live?.price
                ? `₹${Number(live.price).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
                : `₹${asset.basePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

              const pChangeNum = Number(live?.p_change || 0);
              const changeNum = Number(live?.change || 0);
              const isNegative = pChangeNum < 0;

              const displayChange = live?.p_change !== undefined
                ? `${changeNum >= 0 ? '+' : ''}${changeNum.toFixed(2)} (${pChangeNum >= 0 ? '+' : ''}${pChangeNum.toFixed(2)}%)`
                : '+0.00 (0.00%)';

              const displayVol = live?.volume
                ? `${(Number(live.volume) / 1000000).toFixed(1)}M`
                : asset.fallbackVol;

              const stockUrl = `/stock/${stockId}`;

              return (
                <ClickableRow
                  key={asset.rank}
                  flash={live?.flash}
                  onClick={() => handleRowClick(stockId)}
                  title={`Click to open ${asset.name} (${asset.symbol}) chart & trading desk`}
                >
                  <Td style={{ color: '#64748b', fontWeight: 600 }}>{asset.rank}</Td>
                  <Td>
                    <AssetLink
                      to={stockUrl}
                      onClick={(e) => e.stopPropagation()}
                      title={`View ${asset.name}`}
                    >
                      <SymbolBadge className="symbol-badge">
                        {asset.symbol.slice(0, 3)}
                      </SymbolBadge>
                      <div>
                        <AssetName className="asset-name">{asset.name}</AssetName>
                        <AssetSub>{asset.symbol}</AssetSub>
                      </div>
                    </AssetLink>
                  </Td>
                  <Td style={{ fontWeight: 700 }}>{displayPrice}</Td>
                  <Td>
                    <ChangePill negative={isNegative}>
                      {isNegative ? (
                        <TrendingDownIcon style={{ fontSize: 14 }} />
                      ) : (
                        <TrendingUpIcon style={{ fontSize: 14 }} />
                      )}
                      {displayChange}
                    </ChangePill>
                  </Td>
                  <Td style={{ color: '#94a3b8' }}>{asset.cap}</Td>
                  <Td style={{ color: '#94a3b8' }}>{displayVol}</Td>
                  <Td style={{ textAlign: 'right' }}>
                    <TradeBtn
                      to={stockUrl}
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                      title={`Trade ${asset.name}`}
                    >
                      Trade
                    </TradeBtn>
                  </Td>
                </ClickableRow>
              );
            })}
          </tbody>
        </StyledTable>
      </TableWrap>
    </Container>
  );
};

export default TopMarket;
