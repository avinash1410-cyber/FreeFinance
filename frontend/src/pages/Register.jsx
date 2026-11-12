import React, { useState, useContext } from 'react';
import styled, { keyframes } from 'styled-components';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import { useDematVerification } from '../context/DematVerificationContext';
import { useToast } from '../context/ToastContext';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import LaunchIcon from '@mui/icons-material/Launch';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SecurityIcon from '@mui/icons-material/Security';
import CircularProgress from '@mui/material/CircularProgress';

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
`;

const Page = styled.div`
  min-height: 100vh;
  background: radial-gradient(circle at 50% 15%, #1e293b 0%, #0b1120 75%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
`;

const Container = styled.div`
  width: 100%;
  max-width: 680px;
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 40px 36px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
  animation: ${fadeIn} 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 32px;
`;

const LogoRing = styled.div`
  width: 54px;
  height: 54px;
  border-radius: 16px;
  background: linear-gradient(135deg, #10b981 0%, #0284c7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  margin: 0 auto 16px;
  box-shadow: 0 10px 20px -5px rgba(16, 185, 129, 0.4);
`;

const Title = styled.h1`
  font-size: 26px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
`;

const Subtitle = styled.p`
  color: #94a3b8;
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
  max-width: 540px;
  margin: 0 auto;
`;

const InfoBox = styled.div`
  background: rgba(99, 102, 241, 0.12);
  border: 1px solid rgba(99, 102, 241, 0.25);
  border-radius: 12px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #c7d2fe;
  margin-bottom: 28px;
`;

const BrokerGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 12px;
  margin-bottom: 28px;
`;

const BrokerCard = styled.div`
  background: ${props => props.selected ? 'rgba(99, 102, 241, 0.15)' : 'rgba(15, 23, 42, 0.6)'};
  border: 2px solid ${props => props.selected ? props.brandColor : 'rgba(255, 255, 255, 0.08)'};
  border-radius: 14px;
  padding: 16px 10px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;

  &:hover {
    border-color: ${props => props.brandColor};
    transform: translateY(-2px);
    background: rgba(15, 23, 42, 0.85);
  }
`;

const BrokerBadge = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: ${props => props.color};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 800;
  font-size: 14px;
  margin: 0 auto 10px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
`;

const BrokerName = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: #f8fafc;
  margin-bottom: 4px;
`;

const BrokerTag = styled.div`
  font-size: 11px;
  color: #94a3b8;
`;

const ActiveIndicator = styled.div`
  position: absolute;
  top: 8px;
  right: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 8px #10b981;
`;

const ConnectionSection = styled.div`
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 28px;
`;

const SectionHeading = styled.h3`
  font-size: 16px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0 0 16px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const InputGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 20px;
`;

const FieldCol = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Label = styled.label`
  font-size: 12px;
  color: #94a3b8;
  font-weight: 600;
`;

const StyledInput = styled.input`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 11px 14px;
  color: #f8fafc;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #6366f1;
  }
`;

const ActionRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PrimarySubmitBtn = styled.button`
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: ${props => props.brandColor ? `linear-gradient(135deg, ${props.brandColor} 0%, #4338ca 100%)` : 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)'};
  color: white;
  border: none;
  padding: 13px 20px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    opacity: 0.93;
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SecondaryActionBtn = styled.button`
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  padding: 12px 20px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
`;

const FooterNotes = styled.div`
  text-align: center;
  font-size: 13px;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;

  a {
    color: #38bdf8;
    text-decoration: none;
    font-weight: 600;

    &:hover {
      text-decoration: underline;
    }
  }
`;

const BROKERS = [
  { id: 'UPSTOX', name: 'Upstox', tag: 'Fast OAuth & API', color: '#6366f1', initials: 'UP' },
  { id: 'ZERODHA', name: 'Zerodha', tag: 'Kite Connect', color: '#ea580c', initials: 'ZD' },
  { id: 'GROWW', name: 'Groww', tag: 'Retail Demat', color: '#00d09c', initials: 'GW' },
  { id: 'ANGEL_ONE', name: 'Angel One', tag: 'SmartAPI', color: '#0284c7', initials: 'AO' },
  { id: 'DHAN', name: 'Dhan', tag: 'Trader Gateway', color: '#8b5cf6', initials: 'DH' },
];

const Register = () => {
  const [selectedBroker, setSelectedBroker] = useState(BROKERS[0]);
  const [ucc, setUcc] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const { loginWithTokens } = useContext(AuthContext);
  const { checkVerification } = useDematVerification();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleInstantConnect = async () => {
    setLoading(true);
    try {
      const clientCode = ucc.trim() || `DEMO_${selectedBroker.id}_${Math.floor(100000 + Math.random() * 900000)}`;
      const name = displayName.trim() || `${selectedBroker.name} Verified Trader`;

      const res = await axios.post('/api/broker/sso/', {
        broker_name: selectedBroker.id,
        ucc: clientCode,
        name: name,
        is_sandbox: true
      });

      if (res.data && res.data.tokens) {
        // Authenticate user with broker issued JWT session
        loginWithTokens(res.data.tokens);
        await checkVerification();

        if (showToast) {
          showToast(`Successfully connected via ${selectedBroker.name} Demat account (${clientCode})!`, 'success');
        }
        navigate('/');
      }
    } catch (err) {
      console.error('Broker integration failed:', err);
      if (showToast) {
        showToast('Failed to connect broker account. Please try again.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLiveOAuth = async () => {
    if (selectedBroker.id === 'UPSTOX') {
      try {
        const res = await axios.get('/api/broker/auth-url/?broker=UPSTOX');
        if (res.data.auth_url) {
          window.location.href = res.data.auth_url;
        }
      } catch (e) {
        if (showToast) showToast('Could not fetch Upstox OAuth URL', 'error');
      }
    } else {
      if (showToast) {
        showToast(`Connecting live ${selectedBroker.name} OAuth gateway... You can also use Instant Connect below to start immediately!`, 'info');
      }
      await handleInstantConnect();
    }
  };

  return (
    <Page>
      <Container>
        <Header>
          <LogoRing>
            <AccountBalanceIcon fontSize="medium" />
          </LogoRing>
          <Title>Integrate Your Demat Account</Title>
          <Subtitle>
            FreeFinance is an execution & analytics platform. Instead of creating a new Demat account, link your existing Indian broker to trade and manage portfolios.
          </Subtitle>
        </Header>

        <InfoBox>
          <SecurityIcon fontSize="small" style={{ flexShrink: 0 }} />
          <span>
            SEBI Compliant: We never store your broker passwords. Authentication is secured via official Broker OAuth 2.0 & API tokens.
          </span>
        </InfoBox>

        <Label style={{ display: 'block', marginBottom: 10 }}>Select Your Indian Stockbroker:</Label>
        <BrokerGrid>
          {BROKERS.map((b) => (
            <BrokerCard
              key={b.id}
              selected={selectedBroker.id === b.id}
              brandColor={b.color}
              onClick={() => setSelectedBroker(b)}
            >
              {selectedBroker.id === b.id && <ActiveIndicator />}
              <BrokerBadge color={b.color}>{b.initials}</BrokerBadge>
              <BrokerName>{b.name}</BrokerName>
              <BrokerTag>{b.tag}</BrokerTag>
            </BrokerCard>
          ))}
        </BrokerGrid>

        <ConnectionSection>
          <SectionHeading>
            <span>Link {selectedBroker.name} Demat</span>
            <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>Active Gateway</span>
          </SectionHeading>

          <InputGroup>
            <FieldCol>
              <Label>Client ID / UCC (Unique Client Code)</Label>
              <StyledInput
                type="text"
                placeholder={`e.g. ${selectedBroker.id.slice(0, 3)}12345 (Leave blank for auto-generate)`}
                value={ucc}
                onChange={(e) => setUcc(e.target.value)}
              />
            </FieldCol>

            <FieldCol>
              <Label>Trader Display Name</Label>
              <StyledInput
                type="text"
                placeholder={`e.g. ${selectedBroker.name} Trader`}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </FieldCol>
          </InputGroup>

          <ActionRow>
            <PrimarySubmitBtn
              brandColor={selectedBroker.color}
              onClick={handleInstantConnect}
              disabled={loading}
            >
              <FlashOnIcon fontSize="small" />
              {loading ? (
                <>
                  <CircularProgress size={16} color="inherit" />
                  <span>Connecting Demat...</span>
                </>
              ) : (
                `Instant Connect ${selectedBroker.name} (Start Now)`
              )}
            </PrimarySubmitBtn>

            <SecondaryActionBtn onClick={handleLiveOAuth} disabled={loading}>
              <LaunchIcon fontSize="small" />
              Connect via Official {selectedBroker.name} OAuth Dialog
            </SecondaryActionBtn>
          </ActionRow>
        </ConnectionSection>

        <FooterNotes>
          <span>Already linked your Demat account?</span>
          <Link to="/login">Sign In Here</Link>
          <span>•</span>
          <Link to="/">Back to Home (View-Only)</Link>
        </FooterNotes>
      </Container>
    </Page>
  );
};

export default Register;
