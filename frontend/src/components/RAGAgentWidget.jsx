import React, { useState, useRef, useEffect, useContext } from 'react';
import styled, { keyframes, css } from 'styled-components';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SearchIcon from '@mui/icons-material/Search';
import VerifiedIcon from '@mui/icons-material/Verified';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

const pulseGlow = keyframes`
  0%, 100% {
    box-shadow: 0 8px 24px rgba(2, 132, 199, 0.45), 0 0 0 0 rgba(16, 185, 129, 0.4);
  }
  50% {
    box-shadow: 0 12px 32px rgba(2, 132, 199, 0.65), 0 0 0 10px rgba(16, 185, 129, 0);
  }
`;

const slideUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const dotsPulse = keyframes`
  0%, 80%, 100% { transform: scale(0.7); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
`;

const FloatingLauncher = styled.button`
  position: fixed;
  bottom: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? '24px' : '18px')};
  left: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? '28px' : 'auto')};
  right: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? 'auto' : '20px')};
  z-index: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? 100001 : 9999)};
  background: linear-gradient(135deg, #0284c7 0%, #10b981 100%);
  color: white;
  border: none;
  border-radius: 999px;
  padding: 12px 20px 12px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  animation: ${pulseGlow} 2.5s infinite ease-in-out;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  border: 1px solid rgba(255, 255, 255, 0.2);

  &:hover {
    transform: translateY(-2px) scale(1.02);
    box-shadow: 0 14px 36px rgba(2, 132, 199, 0.7);
  }

  .label {
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.3px;
  }

  .sub {
    font-size: 10px;
    opacity: 0.85;
    text-transform: uppercase;
    font-weight: 700;
    margin-left: -2px;
  }
`;

const ChatWindow = styled.div`
  position: fixed;
  bottom: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? '20px' : '16px')};
  left: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? '28px' : 'auto')};
  right: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? 'auto' : '20px')};
  width: 410px;
  max-width: calc(100vw - 32px);
  height: 580px;
  max-height: calc(100vh - 32px);
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  box-shadow: 0 25px 60px -12px rgba(0, 0, 0, 0.8), 0 0 1px 1px rgba(255, 255, 255, 0.05);
  display: flex;
  flex-direction: column;
  z-index: ${({ isFullscreenOverlay }) => (isFullscreenOverlay ? 100002 : 9999)};
  overflow: hidden;
  animation: ${slideUp} 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
`;

const ChatHeader = styled.div`
  background: #0f172a;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 14px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const BotInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const AvatarBadge = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: linear-gradient(135deg, #0284c7 0%, #10b981 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
  position: relative;
`;

const OnlineDot = styled.div`
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 10px;
  height: 10px;
  background: #10b981;
  border: 2px solid #0f172a;
  border-radius: 50%;
`;

const HeaderTitles = styled.div`
  .name {
    font-size: 15px;
    font-weight: 800;
    color: #f8fafc;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .status {
    font-size: 11px;
    color: #94a3b8;
    display: flex;
    align-items: center;
    gap: 4px;
  }
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const IconButton = styled.button`
  background: transparent;
  border: none;
  color: #94a3b8;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;
  }
`;

const MessageList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #131d2e;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 999px;
  }
`;

const BubbleRow = styled.div`
  display: flex;
  justify-content: ${({ isUser }) => (isUser ? 'flex-end' : 'flex-start')};
`;

const Bubble = styled.div`
  max-width: 90%;
  padding: 12px 16px;
  border-radius: ${({ isUser }) => (isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px')};
  background: ${({ isUser }) =>
    isUser
      ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)'
      : '#0f172a'};
  border: 1px solid
    ${({ isUser }) => (isUser ? 'transparent' : 'rgba(255, 255, 255, 0.08)')};
  color: #f8fafc;
  font-size: 13px;
  line-height: 1.55;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  word-break: break-word;

  p {
    margin: 0 0 8px 0;
    &:last-child {
      margin-bottom: 0;
    }
  }

  strong {
    color: #ffffff;
    font-weight: 700;
  }

  code {
    background: rgba(255, 255, 255, 0.1);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 12px;
    color: #38bdf8;
  }

  ul {
    margin: 6px 0;
    padding-left: 18px;
  }

  li {
    margin-bottom: 4px;
  }
`;

const SourcesBar = styled.div`
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const SourcesTitle = styled.div`
  font-size: 10px;
  font-weight: 800;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const SourcesGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const SourceTag = styled.button`
  background: rgba(56, 189, 248, 0.12);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.35);
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  text-decoration: none;

  &:hover {
    background: rgba(56, 189, 248, 0.25);
    border-color: #38bdf8;
    color: #ffffff;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(56, 189, 248, 0.3);
  }

  &:active {
    transform: translateY(0);
  }
`;

const InlineActionLink = styled.span`
  color: #38bdf8;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color 0.15s ease;

  &:hover {
    color: #7dd3fc;
  }
`;

const TypingIndicator = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 10px 16px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px 16px 16px 4px;
  color: #94a3b8;
  font-size: 12px;

  span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #38bdf8;
    animation: ${dotsPulse} 1.4s infinite ease-in-out both;

    &:nth-child(1) { animation-delay: -0.32s; }
    &:nth-child(2) { animation-delay: -0.16s; }
  }
`;

const TableWrapper = styled.div`
  overflow-x: auto;
  margin: 10px 0;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(15, 23, 42, 0.6);
  max-width: 100%;
`;

const StyledTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
  text-align: left;

  th, td {
    padding: 6px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    white-space: nowrap;
  }

  th {
    background: rgba(30, 41, 59, 0.85);
    color: #38bdf8;
    font-weight: 700;
  }

  tr:last-child td {
    border-bottom: none;
  }

  tr:hover td {
    background: rgba(255, 255, 255, 0.04);
  }
`;

const PromptChipsWrapper = styled.div`
  padding: 8px 16px;
  display: flex;
  gap: 8px;
  overflow-x: auto;
  border-top: 1px solid rgba(255, 255, 255, 0.04);
  background: rgba(15, 23, 42, 0.4);

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Chip = styled.button`
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #cbd5e1;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
  display: inline-flex;
  align-items: center;
  gap: 5px;

  &:hover {
    background: rgba(56, 189, 248, 0.15);
    border-color: rgba(56, 189, 248, 0.4);
    color: #38bdf8;
  }
`;

const InputBar = styled.form`
  background: #0f172a;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const InputField = styled.input`
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 10px 14px;
  color: #f8fafc;
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #38bdf8;
  }

  &::placeholder {
    color: #64748b;
  }
`;

const SendButton = styled.button`
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
  flex-shrink: 0;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    transform: scale(1.05);
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
  }
`;

const Disclaimer = styled.div`
  text-align: center;
  font-size: 10px;
  color: #64748b;
  padding: 5px 12px;
  background: #0b1120;
`;

const KeySettingsPanel = styled.div`
  background: #0b1222;
  border-bottom: 1px solid rgba(56, 189, 248, 0.2);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const KeySettingsTitle = styled.div`
  font-size: 12px;
  font-weight: 700;
  color: #f8fafc;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  .badge {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    color: ${({ active }) => (active ? '#10b981' : '#94a3b8')};
    background: ${({ active }) => (active ? 'rgba(16, 185, 129, 0.14)' : 'rgba(148, 163, 184, 0.12)')};
    border: 1px solid ${({ active }) => (active ? 'rgba(16, 185, 129, 0.35)' : 'rgba(148, 163, 184, 0.25)')};
  }
`;

const KeyHintText = styled.div`
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.4;

  a {
    color: #38bdf8;
    text-decoration: none;
  }
`;

const KeyInputRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const KeyInputWrapper = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  padding: 0 8px;

  input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: #f8fafc;
    font-size: 12px;
    padding: 7px 4px;
    font-family: monospace;
  }

  button {
    background: transparent;
    border: none;
    color: #94a3b8;
    cursor: pointer;
    display: flex;
    align-items: center;
    padding: 2px;
  }
`;

const KeyActionButton = styled.button`
  background: ${({ variant }) => (variant === 'danger' ? 'rgba(239, 68, 68, 0.15)' : 'linear-gradient(135deg, #0284c7 0%, #10b981 100%)')};
  color: ${({ variant }) => (variant === 'danger' ? '#f87171' : '#ffffff')};
  border: ${({ variant }) => (variant === 'danger' ? '1px solid rgba(239, 68, 68, 0.35)' : 'none')};
  border-radius: 8px;
  padding: 7px 11px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 4px;

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

const KeyFeedback = styled.div`
  font-size: 11px;
  color: ${({ error }) => (error ? '#f87171' : '#10b981')};
`;

const LlmPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  font-weight: 700;
  color: #10b981;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 999px;
  padding: 2px 7px;
  margin-bottom: 6px;
`;

const SOURCE_ROUTE_MAP = {
  'Hiring Delegated Traders': '/traders',
  'Verified Traders Index': '/traders',
  'Trader Reputation Scorecard': '/traders',
  'Top Traders': '/traders',
  'Live Market Feed': '/stocks',
  'Real-Time Exchange Quotes': '/stocks',
  'Real-time Stock Database': '/stocks',
  'Technical Charting Engine': '/stocks',
  'Personal Portfolio State': '/portfolio',
  'Personal Profile Dossier': '/portfolio',
  'Investor Watchlists': '/watchlist',
  'Trader Desk Analytics': '/trader_portfolio',
  'Live Order Ledger': '/portfolio',
  'Platform Overview & Copy Trading': '/',
  'FreeFinance Core Knowledge Engine': '/',
  'Platform Documentation': '/',
  'Authentication Service': '/login',
  'Screener Financial Database': '/stocks',
  'Quarterly Exchange Filings': '/stocks',
  'Regulatory Exchange Filings': '/stocks',
  'Annual Report Filings': '/stocks',
  'Regulatory Disclosures': '/stocks',
};

const INITIAL_MESSAGE = {
  id: 'welcome',
  isUser: false,
  text: `### 👋 Welcome to FreeFinance Screener & AI Copilot\nI am your real-time **Screener & Financial Intelligence Assistant**.\n\nI can retrieve **P&L statements, OPM %, ROCE, Debt/Borrowings**, conduct **Sector Peer Comparisons**, and search **Annual Report MD&A & Disclosures** with verifiable page citations across all listed equities.\n\nAsk me anything or tap one of the quick suggestions below!`,
  sources: ['Live Market Feed', 'Screener Financial Database']
};

const GROQ_LOCAL_STORAGE_KEY = 'freefinance_groq_api_key';

const maskLocalKey = (key) => {
  if (!key) return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
};

const RAGAgentWidget = ({ isFullscreenOverlay = false, initialStock = null }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);

  // Per-user Groq API key state
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [groqKeyInput, setGroqKeyInput] = useState('');
  const [showKeyText, setShowKeyText] = useState(false);
  const [hasGroqKey, setHasGroqKey] = useState(false);
  const [groqKeyHint, setGroqKeyHint] = useState('');
  const [keyStorageMode, setKeyStorageMode] = useState('none'); // 'account' | 'local' | 'server' | 'none'
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState(null); // { text, error }

  const { authTokens, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const messageEndRef = useRef(null);

  useEffect(() => {
    const loadKeyStatus = async () => {
      if (authTokens?.access) {
        try {
          const res = await axios.get('/rag/settings/', {
            headers: { Authorization: `Bearer ${authTokens.access}` },
          });
          if (res.data?.has_groq_api_key) {
            setHasGroqKey(true);
            setGroqKeyHint(res.data.groq_key_hint || '');
            setKeyStorageMode('account');
          } else if (res.data?.server_key_configured) {
            setHasGroqKey(false);
            setGroqKeyHint('');
            setKeyStorageMode('server');
          } else {
            setHasGroqKey(false);
            setGroqKeyHint('');
            setKeyStorageMode('none');
          }
          return;
        } catch (err) {
          console.warn('Could not load RAG Groq settings:', err);
        }
      }
      // Guest fallback: localStorage
      const savedGuestKey = localStorage.getItem(GROQ_LOCAL_STORAGE_KEY) || '';
      if (savedGuestKey) {
        setHasGroqKey(true);
        setGroqKeyHint(maskLocalKey(savedGuestKey));
        setKeyStorageMode('local');
      } else {
        setHasGroqKey(false);
        setGroqKeyHint('');
        setKeyStorageMode('none');
      }
    };

    if (isOpen) {
      loadKeyStatus();
    }
  }, [isOpen, authTokens?.access]);

  const handleSaveGroqKey = async () => {
    const trimmed = groqKeyInput.trim();
    if (!trimmed) {
      setKeyFeedback({ text: 'Please enter a Groq API key.', error: true });
      return;
    }
    if (!trimmed.startsWith('gsk_') || trimmed.length < 20) {
      setKeyFeedback({ text: "Invalid format. Groq keys start with 'gsk_'.", error: true });
      return;
    }

    setKeyBusy(true);
    setKeyFeedback(null);

    try {
      if (authTokens?.access) {
        const res = await axios.post(
          '/rag/settings/',
          { groq_api_key: trimmed },
          { headers: { Authorization: `Bearer ${authTokens.access}`, 'Content-Type': 'application/json' } }
        );
        setHasGroqKey(true);
        setGroqKeyHint(res.data?.groq_key_hint || maskLocalKey(trimmed));
        setKeyStorageMode('account');
        setGroqKeyInput('');
        setKeyFeedback({ text: 'Saved securely to your account.', error: false });
      } else {
        localStorage.setItem(GROQ_LOCAL_STORAGE_KEY, trimmed);
        setHasGroqKey(true);
        setGroqKeyHint(maskLocalKey(trimmed));
        setKeyStorageMode('local');
        setGroqKeyInput('');
        setKeyFeedback({ text: 'Saved in this browser (sign in to sync across devices).', error: false });
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not save Groq API key.';
      setKeyFeedback({ text: msg, error: true });
    } finally {
      setKeyBusy(false);
    }
  };

  const handleRemoveGroqKey = async () => {
    setKeyBusy(true);
    setKeyFeedback(null);
    try {
      if (authTokens?.access) {
        const res = await axios.delete('/rag/settings/', {
          headers: { Authorization: `Bearer ${authTokens.access}` },
        });
        setHasGroqKey(false);
        setGroqKeyHint('');
        setKeyStorageMode(res.data?.server_key_configured ? 'server' : 'none');
      } else {
        localStorage.removeItem(GROQ_LOCAL_STORAGE_KEY);
        setHasGroqKey(false);
        setGroqKeyHint('');
        setKeyStorageMode('none');
      }
      setGroqKeyInput('');
      setKeyFeedback({ text: 'Groq API key removed.', error: false });
    } catch (err) {
      setKeyFeedback({ text: 'Could not remove Groq API key.', error: true });
    } finally {
      setKeyBusy(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [isOpen]);

  const handleSourceClick = (src) => {
    const targetRoute = SOURCE_ROUTE_MAP[src];
    if (targetRoute) {
      navigate(targetRoute);
    } else {
      handleSend(`Tell me more about ${src}`);
    }
  };

  const handleSend = async (queryText) => {
    const text = (queryText || inputValue).trim();
    if (!text || loading) return;

    const userMsg = {
      id: Date.now(),
      isUser: true,
      text: text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (authTokens?.access) {
        headers['Authorization'] = `Bearer ${authTokens.access}`;
      } else {
        const guestKey = localStorage.getItem(GROQ_LOCAL_STORAGE_KEY);
        if (guestKey) {
          headers['X-Groq-Api-Key'] = guestKey;
        }
      }

      const res = await axios.post('/rag/chat/', {
        query: text,
      }, { headers });

      const botMsg = {
        id: Date.now() + 1,
        isUser: false,
        text: res.data.response,
        sources: res.data.sources || [],
        llmUsed: Boolean(res.data.llm_used),
        keySource: res.data.key_source || 'none',
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('RAG Error:', err);
      const errorMsg = {
        id: Date.now() + 1,
        isUser: false,
        text: "I could not retrieve market data right now. Please check if the backend service is reachable.",
        sources: ['Authentication Service']
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  // Helper to parse inline markdown (bold, code, links) and make keywords clickable
  const renderInlineSegment = (segment, keyPrefix = '') => {
    // Regex splits by: **bold**, `code`, *italic*
    const parts = segment.split(/(\*\*.*?\*\*|`.*?`|\*.*?\*)/g);

    return parts.map((part, pIdx) => {
      const key = `${keyPrefix}-${pIdx}`;

      if (part.startsWith('**') && part.endsWith('**')) {
        const inner = part.slice(2, -2);
        const lower = inner.toLowerCase();

        // Check if bold is a known trader / section navigation link
        if (lower.includes('top traders') || lower.includes('traders')) {
          return (
            <InlineActionLink key={key} onClick={() => navigate('/traders')} title="View Top Traders">
              {inner} <OpenInNewIcon style={{ fontSize: 10 }} />
            </InlineActionLink>
          );
        }
        if (lower.includes('portfolio') || lower.includes('wallet')) {
          return (
            <InlineActionLink key={key} onClick={() => navigate('/portfolio')} title="View Portfolio">
              {inner} <OpenInNewIcon style={{ fontSize: 10 }} />
            </InlineActionLink>
          );
        }
        if (lower.includes('market') || lower.includes('stock')) {
          return (
            <InlineActionLink key={key} onClick={() => navigate('/stocks')} title="Explore Stocks">
              {inner} <OpenInNewIcon style={{ fontSize: 10 }} />
            </InlineActionLink>
          );
        }
        if (['rahul sharma', 'alex_quant', 'sarah_cap', 'vikram_invest'].includes(lower)) {
          return (
            <InlineActionLink key={key} onClick={() => navigate('/traders')} title={`View ${inner}`}>
              {inner} <OpenInNewIcon style={{ fontSize: 10 }} />
            </InlineActionLink>
          );
        }

        return <strong key={key}>{inner}</strong>;
      }

      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={key}>{part.slice(1, -1)}</code>;
      }

      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={key}>{part.slice(1, -1)}</em>;
      }

      return <span key={key}>{part}</span>;
    });
  };

  const renderFormattedText = (raw) => {
    if (!raw) return null;
    const lines = raw.split('\n');
    const elements = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Check for Markdown Table Block
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        const tableLines = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          tableLines.push(lines[i].trim());
          i++;
        }

        if (tableLines.length >= 2) {
          const parseRow = (rowStr) =>
            rowStr.slice(1, -1).split('|').map((c) => c.trim());

          const headerCells = parseRow(tableLines[0]);
          const dataRows = tableLines.slice(1).filter((r) => !r.includes('---')).map(parseRow);

          elements.push(
            <TableWrapper key={`tbl-${i}`}>
              <StyledTable>
                <thead>
                  <tr>
                    {headerCells.map((h, hIdx) => (
                      <th key={hIdx}>{renderInlineSegment(h, `th-${i}-${hIdx}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dataRows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{renderInlineSegment(cell, `td-${i}-${rIdx}-${cIdx}`)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </StyledTable>
            </TableWrapper>
          );
          continue;
        }
      }

      // Header 3
      if (line.startsWith('### ')) {
        const title = line.replace('### ', '');
        elements.push(
          <p key={`h-${i}`} style={{ fontSize: '14px', fontWeight: 800, margin: '8px 0 6px', color: '#38bdf8' }}>
            {renderInlineSegment(title, `h-${i}`)}
          </p>
        );
        i++;
        continue;
      }

      // Bullet list
      if (line.startsWith('- ') || line.startsWith('• ')) {
        elements.push(
          <li key={`li-${i}`} style={{ margin: '3px 0' }}>
            {renderInlineSegment(line.substring(2), `li-${i}`)}
          </li>
        );
        i++;
        continue;
      }

      // Numbered list
      const numMatch = line.match(/^(\d+\.\s)(.*)/);
      if (numMatch) {
        elements.push(
          <p key={`num-${i}`} style={{ margin: '6px 0 2px', fontWeight: 600 }}>
            <span>{numMatch[1]}</span>
            {renderInlineSegment(numMatch[2], `num-${i}`)}
          </p>
        );
        i++;
        continue;
      }

      // Normal paragraph
      if (line.trim()) {
        elements.push(<p key={`p-${i}`} style={{ margin: '4px 0' }}>{renderInlineSegment(line, `p-${i}`)}</p>);
      } else {
        elements.push(<div key={`sp-${i}`} style={{ height: 4 }} />);
      }
      i++;
    }

    return elements;
  };

  return (
    <>
      {!isOpen && (
        <FloatingLauncher
          isFullscreenOverlay={isFullscreenOverlay}
          onClick={() => setIsOpen(true)}
        >
          <AutoAwesomeIcon style={{ fontSize: 20 }} />
          <div>
            <div className="label">AI Copilot</div>
            <div className="sub">RAG Market Agent</div>
          </div>
        </FloatingLauncher>
      )}

      {isOpen && (
        <ChatWindow isFullscreenOverlay={isFullscreenOverlay}>
          <ChatHeader>
            <BotInfo>
              <AvatarBadge>
                <AutoAwesomeIcon style={{ fontSize: 22 }} />
                <OnlineDot />
              </AvatarBadge>
              <HeaderTitles>
                <div className="name">
                  FreeFinance AI Copilot
                  <VerifiedIcon style={{ fontSize: 16, color: '#38bdf8' }} />
                </div>
                <div className="status">
                  {hasGroqKey
                    ? `Groq Key Active (${groqKeyHint})`
                    : keyStorageMode === 'server'
                      ? 'Live RAG • Server Groq Active'
                      : 'Live RAG Market Engine'}
                </div>
              </HeaderTitles>
            </BotInfo>

            <HeaderActions>
              <IconButton
                title="Configure Your Groq API Key"
                onClick={() => {
                  setShowKeyPanel((prev) => !prev);
                  setKeyFeedback(null);
                }}
                style={{ color: hasGroqKey ? '#10b981' : '#94a3b8' }}
              >
                <VpnKeyIcon fontSize="small" />
              </IconButton>
              <IconButton title="Reset Conversation" onClick={handleClear}>
                <RestartAltIcon fontSize="small" />
              </IconButton>
              <IconButton title="Close" onClick={() => setIsOpen(false)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </HeaderActions>
          </ChatHeader>

          {showKeyPanel && (
            <KeySettingsPanel>
              <KeySettingsTitle active={hasGroqKey}>
                <span>🔑 Your Groq API Key</span>
                <span className="badge">
                  {hasGroqKey
                    ? keyStorageMode === 'account'
                      ? `Account • ${groqKeyHint}`
                      : `Browser • ${groqKeyHint}`
                    : keyStorageMode === 'server'
                      ? 'Server Default'
                      : 'Not Set'}
                </span>
              </KeySettingsTitle>
              <KeyHintText>
                {user
                  ? 'Encrypted & saved to your account for AI synthesis and Text-to-SQL.'
                  : 'Saved in this browser for guest mode. Sign in to store it encrypted per user.'}{' '}
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">
                  Get a key →
                </a>
              </KeyHintText>
              <KeyInputRow>
                <KeyInputWrapper>
                  <input
                    type={showKeyText ? 'text' : 'password'}
                    placeholder={hasGroqKey ? `Replace ${groqKeyHint}...` : 'Enter gsk_... key'}
                    value={groqKeyInput}
                    onChange={(e) => setGroqKeyInput(e.target.value)}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyText((p) => !p)}
                    title={showKeyText ? 'Hide key' : 'Show key'}
                  >
                    {showKeyText ? (
                      <VisibilityOffIcon style={{ fontSize: 15 }} />
                    ) : (
                      <VisibilityIcon style={{ fontSize: 15 }} />
                    )}
                  </button>
                </KeyInputWrapper>
                <KeyActionButton
                  type="button"
                  onClick={handleSaveGroqKey}
                  disabled={keyBusy || !groqKeyInput.trim()}
                >
                  Save
                </KeyActionButton>
                {hasGroqKey && (
                  <KeyActionButton
                    type="button"
                    variant="danger"
                    onClick={handleRemoveGroqKey}
                    disabled={keyBusy}
                    title="Remove saved key"
                  >
                    <DeleteOutlineIcon style={{ fontSize: 14 }} />
                  </KeyActionButton>
                )}
              </KeyInputRow>
              {keyFeedback && (
                <KeyFeedback error={keyFeedback.error}>{keyFeedback.text}</KeyFeedback>
              )}
            </KeySettingsPanel>
          )}

          <MessageList>
            {messages.map((m) => (
              <BubbleRow key={m.id} isUser={m.isUser}>
                <Bubble isUser={m.isUser}>
                  {!m.isUser && m.llmUsed && (
                    <LlmPill>
                      ⚡ Groq{m.keySource === 'user' || m.keySource === 'request' ? ' • Your Key' : ''}
                    </LlmPill>
                  )}
                  {renderFormattedText(m.text)}
                  {m.sources && m.sources.length > 0 && (
                    <SourcesBar>
                      <SourcesTitle>Referenced Platform Sources (Click to Open)</SourcesTitle>
                      <SourcesGrid>
                        {m.sources.map((src, i) => (
                          <SourceTag
                            key={i}
                            type="button"
                            onClick={() => handleSourceClick(src)}
                            title={`Navigate to ${src}`}
                          >
                            <span>📌 {src}</span>
                            <OpenInNewIcon style={{ fontSize: 11, opacity: 0.85 }} />
                          </SourceTag>
                        ))}
                      </SourcesGrid>
                    </SourcesBar>
                  )}
                </Bubble>
              </BubbleRow>
            ))}

            {loading && (
              <BubbleRow isUser={false}>
                <TypingIndicator>
                  <span></span>
                  <span></span>
                  <span></span>
                  Retrieving market context...
                </TypingIndicator>
              </BubbleRow>
            )}
            <div ref={messageEndRef} />
          </MessageList>

          <PromptChipsWrapper>
            {initialStock ? (
              <>
                <Chip onClick={() => handleSend(`Show quarterly sales, OPM, and ROCE of ${initialStock.name}`)}>
                  <AutoAwesomeIcon style={{ fontSize: 13, color: '#38bdf8' }} />
                  📊 {initialStock.name.split(' ')[0]} P&L
                </Chip>
                <Chip onClick={() => handleSend(`Give me a full fundamental breakdown of ${initialStock.name}`)}>
                  <SearchIcon style={{ fontSize: 13, color: '#10b981' }} />
                  🔍 Full Breakdown
                </Chip>
                <Chip onClick={() => handleSend(`Show peer comparison for ${initialStock.name}`)}>
                  <TrendingUpIcon style={{ fontSize: 13, color: '#f59e0b' }} />
                  🏢 Peer Comparison
                </Chip>
              </>
            ) : (
              <>
                <Chip onClick={() => handleSend("Show quarterly sales and OPM of ICICI Bank")}>
                  <AutoAwesomeIcon style={{ fontSize: 13, color: '#38bdf8' }} />
                  📊 ICICI P&L & OPM
                </Chip>
                <Chip onClick={() => handleSend("Show peer comparison for banking stocks")}>
                  <TrendingUpIcon style={{ fontSize: 13, color: '#10b981' }} />
                  🏢 Banking Peers
                </Chip>
                <Chip onClick={() => handleSend("Give me a full fundamental breakdown of TCS")}>
                  <SearchIcon style={{ fontSize: 13, color: '#38bdf8' }} />
                  🔍 TCS Breakdown
                </Chip>
                <Chip onClick={() => handleSend("What are Tata Motors demerger plans in the annual report?")}>
                  <AutoAwesomeIcon style={{ fontSize: 13, color: '#f59e0b' }} />
                  📑 Tata Motors Demerger
                </Chip>
                <Chip onClick={() => handleSend("What are the top stocks to watch today?")}>
                  <TrendingUpIcon style={{ fontSize: 13, color: '#10b981' }} />
                  Top Stocks
                </Chip>
                <Chip onClick={() => handleSend("Who are the best verified traders to hire?")}>
                  <VerifiedIcon style={{ fontSize: 13, color: '#38bdf8' }} />
                  Best Traders
                </Chip>
                <Chip onClick={() => handleSend("What is my current portfolio valuation?")}>
                  <AccountBalanceWalletIcon style={{ fontSize: 13, color: '#a78bfa' }} />
                  💼 My Portfolio
                </Chip>
                <Chip onClick={() => handleSend("What stocks are in my watchlist?")}>
                  <SearchIcon style={{ fontSize: 13, color: '#38bdf8' }} />
                  📋 My Watchlist
                </Chip>
                <Chip onClick={() => handleSend("Who is my best performing hired trader?")}>
                  <VerifiedIcon style={{ fontSize: 13, color: '#10b981' }} />
                  🤝 Best Trader
                </Chip>
                <Chip onClick={() => handleSend("Who is my best client by profit?")}>
                  <TrendingUpIcon style={{ fontSize: 13, color: '#f59e0b' }} />
                  🏆 Best Client
                </Chip>
              </>
            )}
          </PromptChipsWrapper>

          <InputBar onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
            <InputField
              type="text"
              placeholder="Ask anything (e.g. 'Analyze Reliance', 'Top traders', 'My portfolio')..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <SendButton type="submit" disabled={loading || !inputValue.trim()}>
              <SendIcon style={{ fontSize: 18 }} />
            </SendButton>
          </InputBar>

          <Disclaimer>
            FreeFinance RAG Engine • Live Database & Market Knowledge Augmented
          </Disclaimer>
        </ChatWindow>
      )}
    </>
  );
};

export default RAGAgentWidget;
