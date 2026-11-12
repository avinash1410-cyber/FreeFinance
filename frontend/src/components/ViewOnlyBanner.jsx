import React, { useState } from 'react';
import styled from 'styled-components';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import LaunchIcon from '@mui/icons-material/Launch';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useDematVerification } from '../context/DematVerificationContext';

const Banner = styled.div`
  background: ${props => props.verified
    ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.1) 100%)'
    : 'linear-gradient(90deg, rgba(99, 102, 241, 0.18) 0%, rgba(79, 70, 229, 0.12) 100%)'};
  border-bottom: 1px solid ${props => props.verified ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.3)'};
  padding: 10px 24px;
`;

const ContentWrap = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
`;

const TextSection = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: #f8fafc;
`;

const ActionGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: ${props => props.primary ? 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' : 'rgba(255, 255, 255, 0.08)'};
  border: 1px solid ${props => props.primary ? 'transparent' : 'rgba(255, 255, 255, 0.15)'};
  color: white;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    opacity: 0.9;
  }
`;

const Badge = styled.span`
  background: rgba(99, 102, 241, 0.25);
  color: #a5b4fc;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const ViewOnlyBanner = () => {
  const { isDematVerified, dematAccount, connectSandbox, connectLiveUpstox } = useDematVerification();
  const [loading, setLoading] = useState(false);

  const handleSandbox = async () => {
    setLoading(true);
    await connectSandbox();
    setLoading(false);
  };

  if (isDematVerified) {
    return (
      <Banner verified>
        <ContentWrap>
          <TextSection>
            <CheckCircleIcon style={{ color: '#10b981', fontSize: 18 }} />
            <span>
              <strong>Verified Demat Trader Active:</strong> Connected to {dematAccount?.broker || 'Upstox'} ({dematAccount?.ucc || 'VERIFIED'})
              {dematAccount?.isSandbox ? ' in Sandbox Mode' : ' Live Gateway'}. All trading actions unlocked.
            </span>
          </TextSection>
        </ContentWrap>
      </Banner>
    );
  }

  return (
    <Banner>
      <ContentWrap>
        <TextSection>
          <VisibilityOutlinedIcon style={{ color: '#818cf8', fontSize: 18 }} />
          <span>
            <Badge>View-Only Mode</Badge> Unverified users have view-only access on this page (<code>http://localhost:3000/</code>). Connect and verify your Upstox Demat account to trade or hire managers.
          </span>
        </TextSection>
        <ActionGroup>
          <ActionButton primary onClick={handleSandbox} disabled={loading}>
            <FlashOnIcon fontSize="inherit" />
            {loading ? 'Verifying...' : 'Verify Now (Sandbox)'}
          </ActionButton>
          <ActionButton onClick={connectLiveUpstox}>
            <LaunchIcon fontSize="inherit" />
            Live Upstox
          </ActionButton>
        </ActionGroup>
      </ContentWrap>
    </Banner>
  );
};

export default ViewOnlyBanner;
