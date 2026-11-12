import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import { CircularProgress } from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SyncIcon from '@mui/icons-material/Sync';
import LaunchIcon from '@mui/icons-material/Launch';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import useAxios from '../utils/useAxios';
import { useToast } from '../context/ToastContext';

const Container = styled.div`
  margin-bottom: 36px;
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 20px;
`;

const TitleArea = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const IconBadge = styled.div`
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const Title = styled.h2`
  font-size: 20px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const Subtitle = styled.p`
  color: #94a3b8;
  font-size: 13px;
  margin: 4px 0 0 0;
`;

const StatusPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  background: ${props => props.connected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)'};
  color: ${props => props.connected ? '#10b981' : '#94a3b8'};
  border: 1px solid ${props => props.connected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(148, 163, 184, 0.3)'};
`;

const ButtonRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

const PrimaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  color: white;
  border: none;
  padding: 9px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    opacity: 0.92;
    transform: translateY(-1px);
  }
`;

const SecondaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  padding: 9px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
`;

const DisconnectButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: rgba(239, 68, 68, 0.1);
  }
`;

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
`;

const StatCard = styled.div`
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 14px 18px;
`;

const StatLabel = styled.div`
  font-size: 12px;
  color: #94a3b8;
  font-weight: 600;
  margin-bottom: 6px;
`;

const StatValue = styled.div`
  font-size: 20px;
  font-weight: 800;
  color: ${props => props.pnl ? (props.positive ? '#10b981' : '#ef4444') : '#f8fafc'};
`;

const HoldingsTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  margin-top: 14px;
`;

const Th = styled.th`
  background: rgba(15, 23, 42, 0.6);
  color: #94a3b8;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
`;

const Td = styled.td`
  padding: 14px 16px;
  font-size: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
`;

const DematBrokerSection = ({ onTradeClick }) => {
  const api = useAxios();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [statusData, setStatusData] = useState(null);
  const [holdingsData, setHoldingsData] = useState(null);

  const fetchStatusAndHoldings = useCallback(async () => {
    setLoading(true);
    try {
      const statusRes = await api.get('/api/broker/status/');
      setStatusData(statusRes.data);

      if (statusRes.data.connected) {
        const holdingsRes = await api.get('/api/broker/holdings/');
        setHoldingsData(holdingsRes.data);
      } else {
        setHoldingsData(null);
      }
    } catch (err) {
      console.error('Error fetching broker data:', err);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchStatusAndHoldings();
  }, [fetchStatusAndHoldings]);

  const handleConnectSandbox = async () => {
    setConnecting(true);
    try {
      const res = await api.post('/api/broker/sandbox-connect/');
      if (showToast) showToast('Connected to Upstox Sandbox Demat Account!', 'success');
      await fetchStatusAndHoldings();
    } catch (err) {
      console.error('Sandbox connection error:', err);
      if (showToast) showToast('Failed to connect sandbox', 'error');
    } finally {
      setConnecting(false);
    }
  };

  const handleConnectLiveUpstox = async () => {
    try {
      const res = await api.get('/api/broker/auth-url/?broker=UPSTOX');
      if (res.data.auth_url) {
        window.location.href = res.data.auth_url;
      }
    } catch (err) {
      if (showToast) showToast('Failed to generate Upstox OAuth URL', 'error');
    }
  };

  const handleDisconnect = async () => {
    try {
      await api.post('/api/broker/disconnect/');
      if (showToast) showToast('Demat account disconnected', 'info');
      await fetchStatusAndHoldings();
    } catch (err) {
      console.error('Disconnect error:', err);
    }
  };

  const isConnected = statusData?.connected;
  const primaryBroker = statusData?.primary_broker;

  return (
    <Container>
      <Header>
        <TitleArea>
          <IconBadge>
            <AccountBalanceIcon fontSize="small" />
          </IconBadge>
          <div>
            <Title>
              Demat Account Broker Integration
              <StatusPill connected={isConnected}>
                {isConnected ? (
                  <>
                    <CheckCircleOutlineIcon fontSize="inherit" />
                    Connected ({primaryBroker?.broker_name} {primaryBroker?.is_sandbox ? 'Sandbox' : 'Live'})
                  </>
                ) : (
                  'Not Linked'
                )}
              </StatusPill>
            </Title>
            <Subtitle>
              {isConnected
                ? `Active Demat UCC: ${primaryBroker?.broker_user_id || 'DEMO-UCC'} | Synced with real NSE equity holdings`
                : 'Import your existing Demat portfolio & trade directly without opening a new brokerage account'}
            </Subtitle>
          </div>
        </TitleArea>

        <ButtonRow>
          {!isConnected ? (
            <>
              <PrimaryButton onClick={handleConnectSandbox} disabled={connecting}>
                <FlashOnIcon fontSize="small" />
                {connecting ? 'Connecting...' : 'Connect Upstox (Instant Sandbox)'}
              </PrimaryButton>
              <SecondaryButton onClick={handleConnectLiveUpstox}>
                <LaunchIcon fontSize="small" />
                Connect Live Upstox OAuth
              </SecondaryButton>
            </>
          ) : (
            <>
              <SecondaryButton onClick={fetchStatusAndHoldings} disabled={loading}>
                <SyncIcon fontSize="small" />
                Refresh Demat Holdings
              </SecondaryButton>
              <DisconnectButton onClick={handleDisconnect}>
                <LinkOffIcon fontSize="inherit" />
                Disconnect
              </DisconnectButton>
            </>
          )}
        </ButtonRow>
      </Header>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '30px 0' }}>
          <CircularProgress size={28} style={{ color: '#6366f1' }} />
        </div>
      ) : isConnected && holdingsData ? (
        <>
          <StatGrid>
            <StatCard>
              <StatLabel>Current Demat Portfolio Value</StatLabel>
              <StatValue>₹{holdingsData.total_current_value?.toLocaleString() || '0'}</StatValue>
            </StatCard>
            <StatCard>
              <StatLabel>Total Invested Capital</StatLabel>
              <StatValue>₹{holdingsData.total_invested_value?.toLocaleString() || '0'}</StatValue>
            </StatCard>
            <StatCard>
              <StatLabel>Total Unrealized P&L</StatLabel>
              <StatValue pnl positive={holdingsData.total_pnl >= 0}>
                {holdingsData.total_pnl >= 0 ? '+' : ''}₹{holdingsData.total_pnl?.toLocaleString() || '0'}
                {' '}({holdingsData.total_pnl_pct >= 0 ? '+' : ''}{holdingsData.total_pnl_pct}%)
              </StatValue>
            </StatCard>
            <StatCard>
              <StatLabel>Connected Broker</StatLabel>
              <StatValue style={{ fontSize: '16px' }}>
                {holdingsData.broker} ({holdingsData.is_sandbox ? 'Sandbox Mode' : 'Live Gateway'})
              </StatValue>
            </StatCard>
          </StatGrid>

          {holdingsData.holdings && holdingsData.holdings.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <HoldingsTable>
                <thead>
                  <tr>
                    <Th>Symbol</Th>
                    <Th>Company Name</Th>
                    <Th>Quantity</Th>
                    <Th>Avg Buy Price</Th>
                    <Th>Current LTP (NSE)</Th>
                    <Th>Current P&L</Th>
                    <Th style={{ textAlign: 'right' }}>Type</Th>
                  </tr>
                </thead>
                <tbody>
                  {holdingsData.holdings.map((h, idx) => (
                    <tr key={idx}>
                      <Td style={{ fontWeight: 700, color: '#f8fafc' }}>{h.symbol}</Td>
                      <Td style={{ color: '#94a3b8' }}>{h.company_name}</Td>
                      <Td style={{ fontWeight: 600 }}>{h.quantity}</Td>
                      <Td>₹{h.average_price?.toLocaleString()}</Td>
                      <Td style={{ fontWeight: 700, color: '#38bdf8' }}>₹{h.last_price?.toLocaleString()}</Td>
                      <Td style={{ fontWeight: 700, color: h.pnl >= 0 ? '#10b981' : '#ef4444' }}>
                        {h.pnl >= 0 ? '+' : ''}₹{h.pnl?.toLocaleString()} ({h.pnl_pct}%)
                      </Td>
                      <Td style={{ textAlign: 'right', color: '#94a3b8', fontSize: '12px' }}>
                        {h.product || 'CNC'}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </HoldingsTable>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
              No holdings found in this Demat account.
            </div>
          )}
        </>
      ) : (
        <div style={{
          background: 'rgba(15, 23, 42, 0.4)',
          borderRadius: '12px',
          padding: '24px',
          textAlign: 'center',
          color: '#94a3b8',
          fontSize: '14px'
        }}>
          💡 <strong>Want to test without waiting for 24-hr Upstox KYC?</strong> Click{' '}
          <strong style={{ color: '#6366f1' }}>"Connect Upstox (Instant Sandbox)"</strong> above to
          immediately preview real NSE demat portfolio synchronization and simulated trade execution!
        </div>
      )}
    </Container>
  );
};

export default DematBrokerSection;
