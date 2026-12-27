import React, { useState, useContext, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useNavigate, useLocation, Link } from 'react-router-dom';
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
import PersonAddIcon from '@mui/icons-material/PersonAdd';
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
  { id: 'UPSTOX', name: 'Upstox', tag: 'Official OAuth 2.0', color: '#6366f1', initials: 'UP', oauthSupported: true },
  { id: 'ZERODHA', name: 'Zerodha', tag: 'Coming Soon', color: '#ea580c', initials: 'ZD', oauthSupported: false },
  { id: 'GROWW', name: 'Groww', tag: 'Coming Soon', color: '#00d09c', initials: 'GW', oauthSupported: false },
  { id: 'ANGEL_ONE', name: 'Angel One', tag: 'Coming Soon', color: '#0284c7', initials: 'AO', oauthSupported: false },
  { id: 'DHAN', name: 'Dhan', tag: 'Coming Soon', color: '#8b5cf6', initials: 'DH', oauthSupported: false },
];

const ErrorBanner = styled.div`
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #fca5a5;
  border-radius: 12px;
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 18px;
`;

const StepRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 22px;
  font-size: 12px;
  font-weight: 700;
`;

const StepChip = styled.span`
  padding: 4px 12px;
  border-radius: 999px;
  color: ${({ active }) => (active ? '#ffffff' : '#94a3b8')};
  background: ${({ active }) => (active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 255, 255, 0.05)')};
  border: 1px solid ${({ active }) => (active ? '#10b981' : 'rgba(255, 255, 255, 0.1)')};
  display: inline-flex;
  align-items: center;
  gap: 5px;
`;

const FormGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Register = () => {
  const { user, authTokens, loginWithTokens } = useContext(AuthContext);
  const { checkVerification } = useDematVerification();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Step 1: Real Account Registration state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  // Step 2: Broker Link state (only after login)
  const [selectedBroker, setSelectedBroker] = useState(BROKERS[0]);
  const [ucc, setUcc] = useState('');
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const brokerErr = params.get('broker_error');
    if (brokerErr) {
      setFormError(`Broker link failed: ${brokerErr}`);
    }
  }, [location.search]);

  const getAuthHeaders = () => {
    const token =
      authTokens?.access ||
      (localStorage.getItem('authTokens')
        ? JSON.parse(localStorage.getItem('authTokens')).access
        : null);
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const handleRegisterAccount = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!email.trim() || !phone.trim() || !password) {
      setFormError('Email, phone number, and password are required.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const regRes = await axios.post('/account/register/', {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
      });

      const createdUsername = regRes.data?.username || username.trim();
      const tokenRes = await axios.post('/api/token/', {
        username: createdUsername,
        password,
      });

      if (tokenRes.data?.access) {
        loginWithTokens(tokenRes.data);
        await checkVerification();
        if (showToast) {
          showToast(`Account created for @${createdUsername}! You can link a broker below or skip for now.`, 'success');
        }
      }
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.response?.data?.response ||
        'Registration failed. Please check your details and try again.';
      setFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectSandbox = async () => {
    setFormError('');
    setLoading(true);
    try {
      const res = await axios.post(
        '/api/broker/sandbox-connect/',
        {
          broker_name: selectedBroker.id,
          ucc: ucc.trim() || undefined,
          name: displayName.trim() || undefined,
        },
        { headers: getAuthHeaders() }
      );

      await checkVerification();
      if (showToast) {
        showToast(res.data?.message || 'Sandbox demo account linked!', 'success');
      }
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.detail || 'Could not link sandbox demo account.';
      setFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLiveOAuth = async () => {
    setFormError('');
    if (!selectedBroker.oauthSupported) {
      setFormError(`Live OAuth for ${selectedBroker.name} is coming soon. Please use Upstox or Sandbox Demo Mode.`);
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get(`/api/broker/auth-url/?broker=${selectedBroker.id}`, {
        headers: getAuthHeaders(),
      });
      if (res.data?.auth_url) {
        window.location.href = res.data.auth_url;
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not start Upstox OAuth flow.';
      setFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <Container>
        <Header>
          <LogoRing>
            {user ? <AccountBalanceIcon fontSize="medium" /> : <PersonAddIcon fontSize="medium" />}
          </LogoRing>
          <Title>{user ? 'Link Your Demat Account' : 'Create Your FreeFinance Account'}</Title>
          <Subtitle>
            {user
              ? `Signed in as @${user.username}. Connect your real Upstox Demat via OAuth 2.0, or try Sandbox Demo Mode.`
              : 'Sign up as an investor with your own credentials first. You can link your Demat broker right after.'}
          </Subtitle>
        </Header>

        <StepRow>
          <StepChip active={!user}>
            {user ? <CheckCircleIcon style={{ fontSize: 14, color: '#10b981' }} /> : null}
            1. Account Signup
          </StepChip>
          <ArrowForwardIcon style={{ fontSize: 14, color: '#64748b' }} />
          <StepChip active={Boolean(user)}>2. Link Demat (Optional)</StepChip>
        </StepRow>

        {formError && <ErrorBanner>{formError}</ErrorBanner>}

        {!user ? (
          <form onSubmit={handleRegisterAccount}>
            <ConnectionSection>
              <FormGrid>
                <FieldCol>
                  <Label>Display Name / Username</Label>
                  <StyledInput
                    type="text"
                    placeholder="e.g. avinash_trader"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </FieldCol>

                <FieldCol>
                  <Label>Email Address *</Label>
                  <StyledInput
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </FieldCol>

                <FieldCol>
                  <Label>Phone Number *</Label>
                  <StyledInput
                    type="tel"
                    required
                    placeholder="+91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </FieldCol>

                <FieldCol>
                  <Label>Password *</Label>
                  <StyledInput
                    type="password"
                    required
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </FieldCol>

                <PrimarySubmitBtn type="submit" brandColor="#10b981" disabled={loading}>
                  {loading ? (
                    <>
                      <CircularProgress size={16} color="inherit" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account & Continue</span>
                      <ArrowForwardIcon fontSize="small" />
                    </>
                  )}
                </PrimarySubmitBtn>
              </FormGrid>
            </ConnectionSection>
          </form>
        ) : (
          <>
            <InfoBox>
              <SecurityIcon fontSize="small" style={{ flexShrink: 0 }} />
              <span>
                SEBI Compliant: We never store your broker passwords. Real Upstox OAuth redirects to Upstox directly and links only to your account (@{user.username}).
              </span>
            </InfoBox>

            <Label style={{ display: 'block', marginBottom: 10 }}>Select Your Indian Stockbroker:</Label>
            <BrokerGrid>
              {BROKERS.map((b) => (
                <BrokerCard
                  key={b.id}
                  selected={selectedBroker.id === b.id}
                  brandColor={b.color}
                  onClick={() => {
                    setSelectedBroker(b);
                    setFormError('');
                  }}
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
                <span style={{ fontSize: 12, color: selectedBroker.oauthSupported ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                  {selectedBroker.oauthSupported ? 'OAuth Ready' : 'Sandbox Only (Coming Soon)'}
                </span>
              </SectionHeading>

              <InputGroup>
                <FieldCol>
                  <Label>Sandbox Client ID / UCC (Optional)</Label>
                  <StyledInput
                    type="text"
                    placeholder="Leave blank to auto-generate sandbox ID"
                    value={ucc}
                    onChange={(e) => setUcc(e.target.value)}
                  />
                </FieldCol>

                <FieldCol>
                  <Label>Display Name (Optional)</Label>
                  <StyledInput
                    type="text"
                    placeholder={user.username}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </FieldCol>
              </InputGroup>

              <ActionRow>
                {selectedBroker.oauthSupported && (
                  <PrimarySubmitBtn
                    brandColor={selectedBroker.color}
                    onClick={handleLiveOAuth}
                    disabled={loading}
                  >
                    <LaunchIcon fontSize="small" />
                    <span>Connect via Official Upstox OAuth</span>
                  </PrimarySubmitBtn>
                )}

                <SecondaryActionBtn onClick={handleConnectSandbox} disabled={loading}>
                  <FlashOnIcon fontSize="small" />
                  {loading ? 'Linking...' : `Connect ${selectedBroker.name} Sandbox (Demo Mode)`}
                </SecondaryActionBtn>
              </ActionRow>
            </ConnectionSection>
          </>
        )}

        <FooterNotes>
          {!user ? (
            <>
              <span>Already have an account?</span>
              <Link to="/login">Sign In Here</Link>
              <span>•</span>
              <Link to="/">Browse Markets (Guest)</Link>
            </>
          ) : (
            <>
              <Link to="/">Skip for now & Go to Home →</Link>
            </>
          )}
        </FooterNotes>
      </Container>
    </Page>
  );
};

export default Register;
