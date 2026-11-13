import React, { useState, useEffect, useContext } from 'react';
import useAxios from '../utils/useAxios';
import Navbar from "../components/Navbar";
import Announcement from "../components/Announcement";
import Footer from "../components/Footer";
import PopUp from '../components/PopUp';
import DematBrokerSection from '../components/DematBrokerSection';
import styled from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { CircularProgress } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

const Content = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

const PageHeader = styled.div`
  margin-bottom: 30px;
`;

const Heading = styled.h1`
  font-size: 32px;
  font-weight: 800;
  color: #f8fafc;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
`;

const Subheading = styled.p`
  color: #64748b;
  font-size: 15px;
  margin: 0;
`;

const TableWrap = styled.div`
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  overflow-x: auto;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  text-align: left;
`;

const Th = styled.th`
  background: rgba(15, 23, 42, 0.6);
  color: #94a3b8;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
`;

const Td = styled.td`
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  color: #f8fafc;
  font-size: 14px;
`;

const ActionBtn = styled.button`
  background: ${(props) => (props.sell ? 'rgba(239, 68, 68, 0.15)' : '#10b981')};
  color: ${(props) => (props.sell ? '#ef4444' : 'white')};
  border: ${(props) => (props.sell ? '1px solid rgba(239, 68, 68, 0.3)' : 'none')};
  padding: 6px 14px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  margin-right: 8px;
  transition: all 0.2s ease;

  &:hover {
    background: ${(props) => (props.sell ? 'rgba(239, 68, 68, 0.25)' : '#059669')};
  }
`;

const EmptyState = styled.div`
  background: #1e293b;
  border: 1px dashed rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 60px 24px;
  text-align: center;
  color: #64748b;
`;

const EmptyAction = styled(Link)`
  display: inline-block;
  margin-top: 14px;
  color: #10b981;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;

  &:hover {
    color: #34d399;
    text-decoration: underline;
  }
`;

const MyStocks = () => {
  const api = useAxios();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedStockId, setSelectedStockId] = useState(null);
  const [selectedStockObj, setSelectedStockObj] = useState(null);
  const [actionType, setActionType] = useState(null);

  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const res = await api.get("/account/my_stocks/");
        if (Array.isArray(res.data)) {
          setOrders(res.data);
        }
      } catch (err) {
        console.error('Error fetching stock orders:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [api, user, navigate]);

  const handleAction = (stockId, type, stockObj = null) => {
    setSelectedStockId(stockId);
    setSelectedStockObj(stockObj);
    setActionType(type);
    setOpenPopup(true);
  };

  return (
    <Page>
      <Announcement />
      <Navbar />

      <Content>
        <DematBrokerSection />

        <PageHeader>
          <Heading>My Executed Positions</Heading>
          <Subheading>
            Review all active stock holdings and orders executed directly or by your delegated managers
          </Subheading>
        </PageHeader>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <CircularProgress style={{ color: '#10b981' }} />
          </div>
        ) : orders.length > 0 ? (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Stock</Th>
                  <Th>Side</Th>
                  <Th>Quantity</Th>
                  <Th>Execution Price</Th>
                  <Th>Total Invested</Th>
                  <Th>Managing Trader</Th>
                  <Th style={{ textAlign: 'right' }}>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <Td style={{ fontWeight: 700 }}>
                      <Link
                        to={`/stock/${o.stock?.id}`}
                        style={{ color: '#f8fafc', textDecoration: 'none' }}
                      >
                        {o.stock?.name || 'Stock'}
                      </Link>
                    </Td>
                    <Td style={{ color: o.sell ? '#ef4444' : '#10b981', fontWeight: 700 }}>
                      {o.sell ? 'SELL' : 'BUY'}
                    </Td>
                    <Td>{o.quantity}</Td>
                    <Td>₹{o.orderPrice}</Td>
                    <Td style={{ fontWeight: 700 }}>₹{o.amount}</Td>
                    <Td style={{ color: '#94a3b8' }}>
                      {o.buy?.cust?.user?.username ? `@${o.buy.cust.user.username}` : 'Direct Trade'}
                    </Td>
                    <Td style={{ textAlign: 'right' }}>
                      <ActionBtn onClick={() => handleAction(o.stock?.id, 'buy', o.stock)}>
                        Buy
                      </ActionBtn>
                      <ActionBtn sell onClick={() => handleAction(o.stock?.id, 'sell', o.stock)}>
                        Sell
                      </ActionBtn>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        ) : (
          <EmptyState>
            <p>You do not currently hold any active stock positions.</p>
            <EmptyAction to="/stocks">Browse Stocks to Buy Your First Position →</EmptyAction>
          </EmptyState>
        )}

        <PopUp
          open={openPopup}
          onClose={() => setOpenPopup(false)}
          actionType={actionType}
          stockId={selectedStockId}
          stock={selectedStockObj}
        />
      </Content>

      <Footer />
    </Page>
  );
};

export default MyStocks;
