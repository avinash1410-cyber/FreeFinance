import React, { useState } from "react";
import styled from "styled-components";
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

const Container = styled.div`
  background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
  padding: 80px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  text-align: center;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;

const Badge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.25);
  color: #38bdf8;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 18px;
`;

const Title = styled.h2`
  font-size: 38px;
  font-weight: 800;
  color: #f8fafc;
  margin-bottom: 12px;
  letter-spacing: -0.5px;

  @media (max-width: 640px) {
    font-size: 28px;
  }
`;

const Desc = styled.p`
  font-size: 16px;
  color: #94a3b8;
  margin-bottom: 30px;
  max-width: 500px;
  line-height: 1.6;
`;

const InputContainer = styled.form`
  width: 100%;
  max-width: 480px;
  display: flex;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  padding: 6px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
  transition: all 0.2s ease;

  &:focus-within {
    border-color: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
  }

  @media (max-width: 500px) {
    flex-direction: column;
    gap: 8px;
    background: transparent;
    border: none;
    box-shadow: none;
    padding: 0;
  }
`;

const Input = styled.input`
  border: none;
  background: transparent;
  color: #f8fafc;
  padding: 10px 16px;
  font-size: 15px;
  flex: 1;

  &:focus {
    outline: none;
  }

  &::placeholder {
    color: #64748b;
  }

  @media (max-width: 500px) {
    background: #1e293b;
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 10px;
  }
`;

const Button = styled.button`
  border: none;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    transform: translateY(-1px);
  }
`;

const SuccessMsg = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #10b981;
  font-weight: 600;
  font-size: 15px;
  margin-top: 10px;
`;

const Newsletter = () => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
      setEmail("");
    }
  };

  return (
    <Container>
      <Badge>
        <MailOutlineIcon style={{ fontSize: 16 }} />
        Market Intelligence
      </Badge>
      <Title>Daily Trading Briefing</Title>
      <Desc>
        Get curated market analysis, top performing trader strategies, and high-impact economic news straight to your inbox every morning.
      </Desc>
      {submitted ? (
        <SuccessMsg>
          <CheckCircleOutlineIcon />
          You're subscribed! Check your inbox for the next market opening report.
        </SuccessMsg>
      ) : (
        <InputContainer onSubmit={handleSubmit}>
          <Input
            type="email"
            required
            placeholder="Enter your email address..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit">Subscribe</Button>
        </InputContainer>
      )}
    </Container>
  );
};

export default Newsletter;
