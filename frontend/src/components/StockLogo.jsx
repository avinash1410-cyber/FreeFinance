import React, { useState } from 'react';
import styled from 'styled-components';

export const STOCK_METADATA = {
  RELIANCE: {
    symbol: 'RELIANCE',
    code: 'NSE: RELIANCE',
    name: 'Reliance Industries Limited',
    shortName: 'Reliance Industries',
    brandGradient: 'linear-gradient(135deg, #0a3d62 0%, #1e5f8a 100%)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    textColor: '#ffffff',
    monogram: 'RIL',
    sector: 'Energy & Conglomerate',
    logoUrl: '/images/logos/reliance.png',
  },
  TCS: {
    symbol: 'TCS',
    code: 'NSE: TCS',
    name: 'Tata Consultancy Services',
    shortName: 'Tata Consultancy',
    brandGradient: 'linear-gradient(135deg, #004b87 0%, #0284c7 100%)',
    border: '1px solid rgba(2, 132, 199, 0.4)',
    textColor: '#ffffff',
    monogram: 'TCS',
    sector: 'IT & Software',
    logoUrl: '/images/logos/tcs.png',
  },
  HDFCBANK: {
    symbol: 'HDFCBANK',
    code: 'NSE: HDFCBANK',
    name: 'HDFC Bank Limited',
    shortName: 'HDFC Bank',
    brandGradient: 'linear-gradient(135deg, #003366 0%, #b91c1c 100%)',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    textColor: '#ffffff',
    monogram: 'HDFC',
    sector: 'Banking & Finance',
    logoUrl: '/images/logos/hdfcbank.png',
  },
  INFY: {
    symbol: 'INFY',
    code: 'NSE: INFY',
    name: 'Infosys Limited',
    shortName: 'Infosys',
    brandGradient: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    border: '1px solid rgba(56, 189, 248, 0.35)',
    textColor: '#ffffff',
    monogram: 'INFY',
    sector: 'IT & Cloud',
    logoUrl: '/images/logos/infy.png',
  },
  ICICIBANK: {
    symbol: 'ICICIBANK',
    code: 'NSE: ICICIBANK',
    name: 'ICICI Bank Limited',
    shortName: 'ICICI Bank',
    brandGradient: 'linear-gradient(135deg, #991b1b 0%, #ea580c 100%)',
    border: '1px solid rgba(234, 88, 12, 0.4)',
    textColor: '#ffffff',
    monogram: 'ICICI',
    sector: 'Banking & Finance',
    logoUrl: '/images/logos/icicibank.png',
  },
  SBIN: {
    symbol: 'SBIN',
    code: 'NSE: SBIN',
    name: 'State Bank of India',
    shortName: 'State Bank of India',
    brandGradient: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 100%)',
    border: '1px solid rgba(14, 165, 233, 0.4)',
    textColor: '#ffffff',
    monogram: 'SBI',
    sector: 'Public Banking',
    logoUrl: '/images/logos/sbin.png',
  },
  BHARTIARTL: {
    symbol: 'BHARTIARTL',
    code: 'NSE: BHARTIARTL',
    name: 'Bharti Airtel Limited',
    shortName: 'Bharti Airtel',
    brandGradient: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)',
    border: '1px solid rgba(239, 68, 68, 0.4)',
    textColor: '#ffffff',
    monogram: 'AT',
    sector: 'Telecom',
    logoUrl: '/images/logos/bhartiartl.png',
  },
  LT: {
    symbol: 'LT',
    code: 'NSE: LT',
    name: 'Larsen & Toubro Limited',
    shortName: 'Larsen & Toubro',
    brandGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
    border: '1px solid rgba(59, 130, 246, 0.35)',
    textColor: '#ffffff',
    monogram: 'L&T',
    sector: 'Infrastructure',
    logoUrl: '/images/logos/lt.png',
  },
  ITC: {
    symbol: 'ITC',
    code: 'NSE: ITC',
    name: 'ITC Limited',
    shortName: 'ITC Limited',
    brandGradient: 'linear-gradient(135deg, #064e3b 0%, #0d9488 100%)',
    border: '1px solid rgba(20, 184, 166, 0.35)',
    textColor: '#ffffff',
    monogram: 'ITC',
    sector: 'FMCG & Tobacco',
    logoUrl: '/images/logos/itc.png',
  },
  ADANIENT: {
    symbol: 'ADANIENT',
    code: 'NSE: ADANIENT',
    name: 'Adani Enterprises Limited',
    shortName: 'Adani Enterprises',
    brandGradient: 'linear-gradient(135deg, #581c87 0%, #0f766e 100%)',
    border: '1px solid rgba(168, 85, 247, 0.35)',
    textColor: '#ffffff',
    monogram: 'ADANI',
    sector: 'Energy & Airports',
    logoUrl: '/images/logos/adanient.png',
  },
  TATAMOTORS: {
    symbol: 'TATAMOTORS',
    code: 'NSE: TATAMOTORS',
    name: 'Tata Motors Limited',
    shortName: 'Tata Motors',
    brandGradient: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
    border: '1px solid rgba(96, 165, 250, 0.35)',
    textColor: '#ffffff',
    monogram: 'TATA',
    sector: 'Automobile & EV',
    logoUrl: '/images/logos/tatamotors.png',
  },
  ETERNAL: {
    symbol: 'ETERNAL',
    code: 'NSE: ETERNAL',
    name: 'Eternal Limited (Zomato)',
    shortName: 'Eternal (Zomato)',
    brandGradient: 'linear-gradient(135deg, #b91c1c 0%, #e11d48 100%)',
    border: '1px solid rgba(244, 63, 94, 0.4)',
    textColor: '#ffffff',
    monogram: 'ZO',
    sector: 'Consumer Tech',
    logoUrl: '/images/logos/eternal.png',
  },
  ZOMATO: {
    symbol: 'ZOMATO',
    code: 'NSE: ETERNAL',
    name: 'Eternal Limited (Zomato)',
    shortName: 'Eternal (Zomato)',
    brandGradient: 'linear-gradient(135deg, #b91c1c 0%, #e11d48 100%)',
    border: '1px solid rgba(244, 63, 94, 0.4)',
    textColor: '#ffffff',
    monogram: 'ZO',
    sector: 'Consumer Tech',
    logoUrl: '/images/logos/zomato.png',
  },
};

export const extractTicker = (name) => {
  if (!name) return '';
  const match = name.match(/\(([^)]+)\)/);
  if (match) return match[1].trim().toUpperCase();
  return name.trim().toUpperCase();
};

export const getStockMeta = (nameOrSymbol) => {
  const sym = extractTicker(nameOrSymbol);
  if (STOCK_METADATA[sym]) {
    return STOCK_METADATA[sym];
  }
  return {
    symbol: sym,
    code: `NSE: ${sym}`,
    name: nameOrSymbol ? nameOrSymbol.replace(/\s*\([^)]+\)\s*$/, '') : sym,
    shortName: sym,
    brandGradient: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    textColor: '#f1f5f9',
    monogram: sym.slice(0, 3),
    sector: 'Equity',
    logoUrl: null,
  };
};

const LogoBox = styled.div`
  width: ${({ size }) => `${size || 42}px`};
  height: ${({ size }) => `${size || 42}px`};
  min-width: ${({ size }) => `${size || 42}px`};
  max-width: ${({ size }) => `${size || 42}px`};
  border-radius: ${({ rounded }) => (rounded ? '50%' : '12px')};
  background: ${({ gradient }) => gradient};
  border: ${({ border }) => border || '1px solid rgba(255, 255, 255, 0.1)'};
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: ${({ fontSize }) => `${fontSize || 12}px`};
  color: ${({ textColor }) => textColor || '#ffffff'};
  letter-spacing: 0.5px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  flex-shrink: 0;
  user-select: none;
  overflow: hidden;
  padding: 4px;
`;

export const StockLogo = ({ name, size = 42, rounded = false }) => {
  const meta = getStockMeta(name);
  const [imgError, setImgError] = useState(false);
  const fontSize = size <= 36 ? 11 : size <= 44 ? 12 : 14;

  const showImg = Boolean(meta.logoUrl && !imgError);

  return (
    <LogoBox
      size={size}
      rounded={rounded}
      gradient={showImg ? 'rgba(255, 255, 255, 0.96)' : meta.brandGradient}
      border={showImg ? '1px solid rgba(255, 255, 255, 0.25)' : meta.border}
      textColor={meta.textColor}
      fontSize={fontSize}
      title={`${meta.name} (${meta.code})`}
    >
      {showImg ? (
        <img
          src={meta.logoUrl}
          alt={meta.name}
          onError={() => setImgError(true)}
          style={{
            width: `${Math.round(size * 0.72)}px`,
            height: `${Math.round(size * 0.72)}px`,
            objectFit: 'contain',
            borderRadius: rounded ? '50%' : '4px',
          }}
        />
      ) : (
        meta.monogram
      )}
    </LogoBox>
  );
};

export default StockLogo;
