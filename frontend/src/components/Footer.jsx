import React from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import ShowChartIcon from '@mui/icons-material/ShowChart';
import SecurityIcon from '@mui/icons-material/Security';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';

const FooterContainer = styled.footer`
  background: #090d16;
  color: #94a3b8;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 60px 24px 30px;
`;

const FooterWrapper = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  gap: 40px;
  margin-bottom: 50px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr 1fr;
  }

  @media (max-width: 550px) {
    grid-template-columns: 1fr;
  }
`;

const BrandCol = styled.div``;

const Logo = styled(Link)`
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: #ffffff;
  font-weight: 800;
  font-size: 22px;
  margin-bottom: 16px;

  span.accent {
    color: #10b981;
  }
`;

const LogoIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #10b981 0%, #0284c7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const BrandDesc = styled.p`
  font-size: 14px;
  line-height: 1.6;
  color: #64748b;
  max-width: 320px;
  margin-bottom: 20px;
`;

const ColumnTitle = styled.h4`
  color: #f8fafc;
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 20px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const LinkList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const FooterLink = styled(Link)`
  color: #94a3b8;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    color: #10b981;
    text-decoration: none;
    transform: translateX(2px);
  }
`;

const ContactItem = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: #94a3b8;
  margin-bottom: 12px;
`;

const BottomBar = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding-top: 30px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: #64748b;

  @media (max-width: 640px) {
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
`;

const SecurityBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  color: #38bdf8;
`;

const Footer = () => {
  return (
    <FooterContainer>
      <FooterWrapper>
        <BrandCol>
          <Logo to="/">
            <LogoIcon>
              <ShowChartIcon fontSize="small" />
            </LogoIcon>
            <span>Free<span className="accent">Finance</span></span>
          </Logo>
          <BrandDesc>
            The next-generation collaborative stock trading platform connecting ambitious investors with vetted quantitative traders.
          </BrandDesc>
          <SecurityBadge>
            <SecurityIcon style={{ fontSize: 16 }} />
            256-bit Encrypted Financial Routing
          </SecurityBadge>
        </BrandCol>

        <div>
          <ColumnTitle>Platform</ColumnTitle>
          <LinkList>
            <li><FooterLink to="/stocks">Stock Directory</FooterLink></li>
            <li><FooterLink to="/traders">Verified Traders</FooterLink></li>
            <li><FooterLink to="/watchlist">Market Watchlist</FooterLink></li>
            <li><FooterLink to="/portfolio">Investment Portfolio</FooterLink></li>
          </LinkList>
        </div>

        <div>
          <ColumnTitle>Account</ColumnTitle>
          <LinkList>
            <li><FooterLink to="/login">User Login</FooterLink></li>
            <li><FooterLink to="/register">Create Account</FooterLink></li>
            <li><FooterLink to="/Earn">Trader Desk</FooterLink></li>
            <li><FooterLink to="/my_stocks">Trade Execution History</FooterLink></li>
          </LinkList>
        </div>

        <div>
          <ColumnTitle>Contact</ColumnTitle>
          <ContactItem>
            <LocationOnOutlinedIcon style={{ fontSize: 18, color: '#38bdf8' }} />
            Financial District, India
          </ContactItem>
          <ContactItem>
            <EmailOutlinedIcon style={{ fontSize: 18, color: '#10b981' }} />
            support@freefinance.com
          </ContactItem>
        </div>
      </FooterWrapper>

      <BottomBar>
        <div>
          © {new Date().getFullYear()} FreeFinance Inc. All rights reserved. Stock data is for simulation & trading purposes.
        </div>
        <div>
          Built with React & Django REST Framework.
        </div>
      </BottomBar>
    </FooterContainer>
  );
};

export default Footer;
