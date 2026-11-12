import React, { useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { CircularProgress } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import LaunchIcon from '@mui/icons-material/Launch';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useDematVerification } from '../context/DematVerificationContext';
import Navbar from './Navbar';
import Announcement from './Announcement';
import Footer from './Footer';

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

const Content = styled.div`
  max-width: 640px;
  margin: 60px auto 100px;
  padding: 0 24px;
`;

const BarrierCard = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 40px 32px;
  text-align: center;
  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.5);
`;

const IconRing = styled.div`
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: rgba(99, 102, 241, 0.15);
  border: 2px solid rgba(99, 102, 241, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 24px;
  color: #818cf8;
`;

const Title = styled.h2`
  font-size: 24px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 12px 0;
  letter-spacing: -0.5px;
`;

const Subtitle = styled.p`
  color: #94a3b8;
  font-size: 15px;
  line-height: 1.6;
  margin: 0 0 28px 0;
`;

const ButtonGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
`;

const PrimaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  color: white;
  border: none;
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    opacity: 0.94;
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const SecondaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  padding: 13px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
`;

const BackLink = styled.button`
  background: none;
  border: none;
  color: #64748b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  transition: color 0.2s ease;

  &:hover {
    color: #94a3b8;
  }
`;

const DematProtectedRoute = ({ children }) => {
  const { isDematVerified, loading, connectSandbox, connectLiveUpstox } = useDematVerification();
  const [connecting, setConnecting] = useState(false);
  const navigate = useNavigate();

  if (loading) {
    return (
      <Page>
        <Announcement />
        <Navbar />
        <div style={{ textAlign: 'center', padding: '120px 0' }}>
          <CircularProgress style={{ color: '#6366f1' }} />
        </div>
        <Footer />
      </Page>
    );
  }

  if (!isDematVerified) {
    const handleQuickSandbox = async () => {
      setConnecting(true);
      await connectSandbox();
      setConnecting(false);
    };

    return (
      <Page>
        <Announcement />
        <Navbar />
        <Content>
          <BarrierCard>
            <IconRing>
              <LockOutlinedIcon style={{ fontSize: 36 }} />
            </IconRing>
            <Title>Upstox Demat Verification Required</Title>
            <Subtitle>
              This action page is restricted to verified Demat account holders. Unverified users
              have <strong>view-only access</strong> on the main market page (<code>http://localhost:3000/</code>).
              Verify with Upstox to unlock this feature.
            </Subtitle>

            <ButtonGroup>
              <PrimaryBtn onClick={handleQuickSandbox} disabled={connecting}>
                <FlashOnIcon fontSize="small" />
                {connecting ? 'Verifying Demat...' : 'Instant Sandbox Verification (Test Now)'}
              </PrimaryBtn>
              <SecondaryBtn onClick={connectLiveUpstox}>
                <LaunchIcon fontSize="small" />
                Connect Live Upstox OAuth
              </SecondaryBtn>
            </ButtonGroup>

            <BackLink onClick={() => navigate('/')}>
              <ArrowBackIcon fontSize="inherit" />
              Return to View Page (http://localhost:3000/)
            </BackLink>
          </BarrierCard>
        </Content>
        <Footer />
      </Page>
    );
  }

  return children;
};

export default DematProtectedRoute;
