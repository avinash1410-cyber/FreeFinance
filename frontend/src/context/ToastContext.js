import React, { createContext, useContext, useState, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import CloseIcon from '@mui/icons-material/Close';

const slideIn = keyframes`
  from {
    opacity: 0;
    transform: translateX(40px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
`;

const ToastWrapper = styled.div`
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 99999;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 420px;
  pointer-events: none;
`;

const ToastCard = styled.div`
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  background: #1e293b;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-left: 4px solid
    ${({ toastType }) =>
      toastType === 'success'
        ? '#10b981'
        : toastType === 'error'
        ? '#ef4444'
        : toastType === 'warning'
        ? '#f59e0b'
        : '#38bdf8'};
  box-shadow: 0 16px 32px -8px rgba(0, 0, 0, 0.6), 0 0 1px 1px rgba(255, 255, 255, 0.05);
  color: #f8fafc;
  font-size: 14px;
  animation: ${slideIn} 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
`;

const ContentCol = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  word-break: break-word;
  line-height: 1.45;
`;

const CloseBtn = styled.button`
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 6px;
  transition: all 0.15s ease;

  &:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.1);
  }
`;

const ToastContext = createContext({
  showToast: () => {},
});

export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    if (!message) return;
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircleIcon style={{ color: '#10b981', fontSize: 20, flexShrink: 0 }} />;
      case 'error':
        return <ErrorOutlineIcon style={{ color: '#ef4444', fontSize: 20, flexShrink: 0 }} />;
      case 'warning':
        return <WarningAmberOutlinedIcon style={{ color: '#f59e0b', fontSize: 20, flexShrink: 0 }} />;
      default:
        return <InfoOutlinedIcon style={{ color: '#38bdf8', fontSize: 20, flexShrink: 0 }} />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastWrapper>
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toastType={toast.type}>
            <ContentCol>
              {getIcon(toast.type)}
              <span>{toast.message}</span>
            </ContentCol>
            <CloseBtn onClick={() => removeToast(toast.id)}>
              <CloseIcon style={{ fontSize: 16 }} />
            </CloseBtn>
          </ToastCard>
        ))}
      </ToastWrapper>
    </ToastContext.Provider>
  );
};

export default ToastContext;
