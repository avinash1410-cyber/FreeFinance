import React, { useContext } from "react";
import styled, { keyframes } from "styled-components";
import { LiveMarketContext } from "../context/LiveMarketContext";
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

const pulse = keyframes`
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.85); }
`;

const Container = styled.div`
  height: 38px;
  background: #0f172a;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 500;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 20px;
  overflow: hidden;

  @media (max-width: 768px) {
    font-size: 11px;
    padding: 0 12px;
  }
`;

const StatusCol = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
`;

const LiveBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: ${({ isClosed }) => (isClosed ? '#f87171' : '#10b981')};
  font-weight: 700;
  font-size: 11px;
  background: ${({ isClosed }) => (isClosed ? 'rgba(239, 68, 68, 0.14)' : 'rgba(16, 185, 129, 0.12)')};
  border: 1px solid ${({ isClosed }) => (isClosed ? 'rgba(239, 68, 68, 0.35)' : 'rgba(16, 185, 129, 0.3)')};
  padding: 3px 8px;
  border-radius: 999px;
  letter-spacing: 0.4px;
`;

const Dot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: ${({ isClosed }) => (isClosed ? '#ef4444' : '#10b981')};
  box-shadow: 0 0 8px ${({ isClosed }) => (isClosed ? '#ef4444' : '#10b981')};
  display: inline-block;
  animation: ${({ isClosed }) => (isClosed ? 'none' : 'none')};
`;

const TickerScroll = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
  overflow-x: auto;
  white-space: nowrap;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const TickerItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #cbd5e1;

  .symbol {
    font-weight: 700;
    color: #f8fafc;
  }

  .price {
    font-weight: 700;
    color: #38bdf8;
  }

  .change {
    font-weight: 600;
    font-size: 10px;
    display: inline-flex;
    align-items: center;
    color: ${({ isUp }) => (isUp ? '#10b981' : '#ef4444')};
  }
`;

const Announcement = () => {
  const { ticks, isConnected, isMarketOpen } = useContext(LiveMarketContext) || {};
  const tickList = ticks ? Object.values(ticks) : [];

  return (
    <Container>
      <StatusCol>
        <LiveBadge isClosed={!isMarketOpen}>
          <Dot isClosed={!isMarketOpen} />
          <span>
            {isMarketOpen
              ? (isConnected ? "LIVE EXCHANGE FEED" : "EXCHANGE CONNECTING")
              : "MARKET CLOSED (OFFICIAL CLOSE)"}
          </span>
        </LiveBadge>
      </StatusCol>

      <TickerScroll>
        {tickList.length > 0 ? (
          tickList.map((t) => {
            const isUp = (t.p_change || 0) >= 0;
            return (
              <TickerItem key={t.symbol} isUp={isUp}>
                <span className="symbol">{t.symbol}</span>
                <span className="price">₹{Number(t.ltp).toFixed(2)}</span>
                <span className="change">
                  {isUp ? <TrendingUpIcon style={{ fontSize: 12 }} /> : <TrendingDownIcon style={{ fontSize: 12 }} />}
                  {isUp ? '+' : ''}{Number(t.p_change || 0).toFixed(2)}%
                </span>
              </TickerItem>
            );
          })
        ) : (
          <span>Streaming live prices from NSE/BSE Exchange...</span>
        )}
      </TickerScroll>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, opacity: 0.8 }}>
        <ShieldOutlinedIcon style={{ fontSize: 14, color: '#38bdf8' }} />
        <span>0% Discovery Fee</span>
      </div>
    </Container>
  );
};

export default Announcement;
