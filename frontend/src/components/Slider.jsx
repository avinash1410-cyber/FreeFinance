import React, { useContext } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import { LiveMarketContext } from "../context/LiveMarketContext";
import StockLogo from "./StockLogo";

const HeroSection = styled.section`
  position: relative;
  background: radial-gradient(circle at 50% 0%, #1e293b 0%, #0f172a 70%);
  padding: 80px 24px 60px;
  overflow: hidden;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);

  &::before {
    content: '';
    position: absolute;
    top: -150px;
    left: 50%;
    transform: translateX(-50%);
    width: 600px;
    height: 400px;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 70%);
    pointer-events: none;
  }
`;

const HeroContainer = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 60px;
  align-items: center;

  @media (max-width: 968px) {
    grid-template-columns: 1fr;
    text-align: center;
    gap: 40px;
  }
`;

const Content = styled.div``;

const PillTag = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 20px;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #34d399;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 24px;
`;

const Title = styled.h1`
  font-size: 54px;
  font-weight: 800;
  line-height: 1.15;
  color: #f8fafc;
  margin-bottom: 20px;
  letter-spacing: -1.5px;

  span.highlight {
    background: linear-gradient(135deg, #10b981 0%, #38bdf8 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  @media (max-width: 640px) {
    font-size: 38px;
  }
`;

const Subtitle = styled.p`
  font-size: 18px;
  line-height: 1.6;
  color: #94a3b8;
  margin-bottom: 36px;
  max-width: 580px;

  @media (max-width: 968px) {
    margin: 0 auto 36px;
  }
`;

const ActionRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;

  @media (max-width: 968px) {
    justify-content: center;
  }

  @media (max-width: 480px) {
    flex-direction: column;
    width: 100%;
  }
`;

const PrimaryButton = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 28px;
  border-radius: 10px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  font-size: 16px;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 10px 25px -5px rgba(16, 185, 129, 0.4);
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 14px 28px -5px rgba(16, 185, 129, 0.5);
    color: white;
    text-decoration: none;
  }

  @media (max-width: 480px) {
    width: 100%;
  }
`;

const SecondaryButton = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 28px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(30, 41, 59, 0.6);
  color: #e2e8f0;
  font-size: 16px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.3);
    color: white;
    text-decoration: none;
  }

  @media (max-width: 480px) {
    width: 100%;
  }
`;

const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-top: 50px;
  padding-top: 36px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
`;

const MetricItem = styled.div``;

const MetricValue = styled.div`
  font-size: 26px;
  font-weight: 800;
  color: #f8fafc;
  letter-spacing: -0.5px;
`;

const MetricLabel = styled.div`
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
`;

const VisualCard = styled.div`
  background: linear-gradient(145deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10px);
`;

const CardHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
`;

const CardTitle = styled.h3`
  font-size: 18px;
  font-weight: 700;
  color: #f8fafc;
  margin: 0;
`;

const LiveBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
  font-size: 12px;
  font-weight: 700;
`;

const MiniStockItem = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  margin-bottom: 12px;
  text-decoration: none;
  color: inherit;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba(16, 185, 129, 0.3);
    background: rgba(30, 41, 59, 0.8);
    transform: translateX(4px);
    text-decoration: none;
    color: inherit;
  }
`;

const StockInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const StockSymbol = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: ${(props) => props.bg || '#3b82f6'};
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: white;
  font-size: 14px;
`;

const StockText = styled.div``;

const StockName = styled.div`
  color: #f8fafc;
  font-weight: 700;
  font-size: 14px;
`;

const StockCap = styled.div`
  color: #64748b;
  font-size: 12px;
`;

const StockPriceCol = styled.div`
  text-align: right;
`;

const StockPrice = styled.div`
  color: #f8fafc;
  font-weight: 700;
  font-size: 15px;
`;

const StockChange = styled.div`
  color: ${(props) => (props.isUp === false || props.negative ? '#ef4444' : '#10b981')};
  font-weight: 600;
  font-size: 12px;
`;

const FeaturePills = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 20px;
`;

const FeaturePill = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
`;

const Slider = () => {
  const { ticks } = useContext(LiveMarketContext) || {};

  const relianceTick = ticks ? ticks['RELIANCE'] : null;
  const tcsTick = ticks ? ticks['TCS'] : null;
  const hdfcTick = ticks ? ticks['HDFCBANK'] : null;

  return (
    <HeroSection>
      <HeroContainer>
        <Content>
          <PillTag>
            <BoltOutlinedIcon style={{ fontSize: 16 }} />
            Next-Gen Social Trading Platform
          </PillTag>

          <Title>
            Invest Smarter. <br />
            <span className="highlight">Trade with Experts.</span>
          </Title>

          <Subtitle>
            Buy & sell market stocks directly or delegate capital to verified elite traders
            who execute profitable investment strategies on your behalf.
          </Subtitle>

          <ActionRow>
            <PrimaryButton to="/stocks">
              <TrendingUpIcon style={{ fontSize: 20 }} />
              Explore Market
            </PrimaryButton>
            <SecondaryButton to="/traders">
              <PeopleAltOutlinedIcon style={{ fontSize: 20 }} />
              Hire Top Traders
            </SecondaryButton>
          </ActionRow>

          <MetricsGrid>
            <MetricItem>
              <MetricValue>₹150M+</MetricValue>
              <MetricLabel>Trading Volume</MetricLabel>
            </MetricItem>
            <MetricItem>
              <MetricValue>500+</MetricValue>
              <MetricLabel>Verified Traders</MetricLabel>
            </MetricItem>
            <MetricItem>
              <MetricValue>0% Fees</MetricValue>
              <MetricLabel>On Trader Discovery</MetricLabel>
            </MetricItem>
          </MetricsGrid>
        </Content>

        <VisualCard>
          <CardHeader>
            <CardTitle>Top Market Movers</CardTitle>
            <LiveBadge>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
              REAL-TIME
            </LiveBadge>
          </CardHeader>

          <MiniStockItem to="/stock/6">
            <StockInfo>
              <StockLogo name="RELIANCE" size={38} />
              <StockText>
                <StockName>Reliance Industries</StockName>
                <StockCap>NSE: RELIANCE • ₹18.15T</StockCap>
              </StockText>
            </StockInfo>
            <StockPriceCol>
              <StockPrice>₹{Number(relianceTick?.ltp || 1341.0).toFixed(2)}</StockPrice>
              <StockChange isUp={(relianceTick?.p_change || 0) >= 0}>
                {(relianceTick?.p_change || 0) >= 0 ? '+' : ''}{Number(relianceTick?.p_change || 0.1).toFixed(2)}%
              </StockChange>
            </StockPriceCol>
          </MiniStockItem>

          <MiniStockItem to="/stock/7">
            <StockInfo>
              <StockLogo name="TCS" size={38} />
              <StockText>
                <StockName>Tata Consultancy</StockName>
                <StockCap>NSE: TCS • ₹8.85T</StockCap>
              </StockText>
            </StockInfo>
            <StockPriceCol>
              <StockPrice>₹{Number(tcsTick?.ltp || 2438.8).toFixed(2)}</StockPrice>
              <StockChange isUp={(tcsTick?.p_change || 0) >= 0}>
                {(tcsTick?.p_change || 0) >= 0 ? '+' : ''}{Number(tcsTick?.p_change || -0.15).toFixed(2)}%
              </StockChange>
            </StockPriceCol>
          </MiniStockItem>

          <MiniStockItem to="/stock/8">
            <StockInfo>
              <StockLogo name="HDFCBANK" size={38} />
              <StockText>
                <StockName>HDFC Bank</StockName>
                <StockCap>NSE: HDFCBANK • ₹12.20T</StockCap>
              </StockText>
            </StockInfo>
            <StockPriceCol>
              <StockPrice>₹{Number(hdfcTick?.ltp || 804.75).toFixed(2)}</StockPrice>
              <StockChange isUp={(hdfcTick?.p_change || 0) >= 0}>
                {(hdfcTick?.p_change || 0) >= 0 ? '+' : ''}{Number(hdfcTick?.p_change || -0.93).toFixed(2)}%
              </StockChange>
            </StockPriceCol>
          </MiniStockItem>

          <FeaturePills>
            <FeaturePill>
              <SecurityOutlinedIcon style={{ fontSize: 16, color: '#38bdf8' }} />
              Bank-grade Security
            </FeaturePill>
            <FeaturePill>
              <BoltOutlinedIcon style={{ fontSize: 16, color: '#10b981' }} />
              Instant Order Routing
            </FeaturePill>
          </FeaturePills>
        </VisualCard>
      </HeroContainer>
    </HeroSection>
  );
};

export default Slider;
