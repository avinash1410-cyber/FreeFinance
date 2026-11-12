import React, { useContext, useState } from 'react';
import { useNavigate, Link } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import styled from 'styled-components';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

const Page = styled.div`
  min-height: 100vh;
  background: radial-gradient(circle at 50% 20%, #1e293b 0%, #0b1120 70%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`;

const AuthCard = styled.div`
  width: 100%;
  max-width: 420px;
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 40px 32px;
  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.5);
`;

const BrandHeader = styled.div`
  text-align: center;
  margin-bottom: 28px;
`;

const LogoIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #10b981 0%, #0284c7 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  margin: 0 auto 16px;
  box-shadow: 0 8px 16px rgba(16, 185, 129, 0.3);
`;

const Title = styled.h1`
  font-size: 24px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
`;

const Subtitle = styled.p`
  color: #94a3b8;
  font-size: 14px;
  margin: 0;
`;

const ErrorAlert = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 20px;
  line-height: 1.4;
  animation: fadeIn 0.2s ease-in-out;

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

const InputGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Label = styled.label`
  font-size: 13px;
  font-weight: 600;
  color: #cbd5e1;
`;

const InputWrap = styled.div`
  display: flex;
  align-items: center;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 10px 14px;
  transition: all 0.2s ease;

  &:focus-within {
    border-color: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
  }
`;

const Input = styled.input`
  border: none;
  background: transparent;
  color: #f8fafc;
  font-size: 14px;
  width: 100%;
  margin-left: 10px;

  &:focus {
    outline: none;
  }

  &::placeholder {
    color: #64748b;
  }
`;

const SubmitBtn = styled.button`
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border: none;
  padding: 13px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 10px;
  box-shadow: 0 8px 18px -4px rgba(16, 185, 129, 0.4);
  transition: all 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    transform: translateY(-1px);
  }

  &:disabled {
    background: #334155;
    color: #64748b;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
`;

const FooterText = styled.div`
  text-align: center;
  margin-top: 24px;
  font-size: 14px;
  color: #94a3b8;

  a {
    color: #10b981;
    font-weight: 700;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
`;

const BackHome = styled(Link)`
  display: block;
  text-align: center;
  margin-top: 16px;
  font-size: 13px;
  color: #64748b;
  text-decoration: none;

  &:hover {
    color: #94a3b8;
  }
`;

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { loginUser } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (username.trim().length === 0 || password.length === 0) return;

    setError(null);
    setLoading(true);

    const result = await loginUser(username, password);
    if (result && !result.success) {
      setError(result.error);
    }
    setLoading(false);
  };

  return (
    <Page>
      <AuthCard>
        <BrandHeader>
          <LogoIcon>
            <ShowChartIcon fontSize="medium" />
          </LogoIcon>
          <Title>Welcome to FreeFinance</Title>
          <Subtitle>Enter your credentials to access your trading desk</Subtitle>
        </BrandHeader>

        {error && (
          <ErrorAlert>
            <ErrorOutlineIcon style={{ color: '#ef4444', fontSize: 20, flexShrink: 0 }} />
            <span>{error}</span>
          </ErrorAlert>
        )}

        <Form onSubmit={handleSubmit}>
          <InputGroup>
            <Label>Email, Phone, or Username</Label>
            <InputWrap>
              <PersonOutlineIcon style={{ color: '#64748b', fontSize: 20 }} />
              <Input
                type="text"
                required
                placeholder="Enter email, phone, or username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
              />
            </InputWrap>
          </InputGroup>

          <InputGroup>
            <Label>Password</Label>
            <InputWrap>
              <LockOutlinedIcon style={{ color: '#64748b', fontSize: 20 }} />
              <Input
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
              />
            </InputWrap>
          </InputGroup>

          <SubmitBtn type="submit" disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In to Portfolio'}
          </SubmitBtn>
        </Form>

        <div style={{ textAlign: 'center', margin: '20px 0', position: 'relative' }}>
          <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', position: 'absolute', top: '50%', left: 0, right: 0 }} />
          <span style={{ background: '#1e293b', padding: '0 12px', color: '#64748b', fontSize: '12px', position: 'relative' }}>
            OR
          </span>
        </div>

        <Link
          to="/register"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            color: 'white',
            padding: '12px',
            borderRadius: '12px',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: '700',
            marginBottom: '16px',
            textAlign: 'center'
          }}
        >
          <span>🚀 Sign In / Integrate Demat Account</span>
        </Link>

        <FooterText>
          Need to link Demat broker? <Link to="/register">Select Broker (Upstox, Zerodha, Groww)</Link>
        </FooterText>

        <BackHome to="/">← Return to Homepage</BackHome>
      </AuthCard>
    </Page>
  );
};

export default Login;
