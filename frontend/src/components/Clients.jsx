import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CircularProgress } from '@material-ui/core';
import CustomButton from '../components/Button';
import useApiRequest from './useApiRequest';
import styled from 'styled-components';
import { StockItem, ItemContainer } from '../components/Items';
import PopUp from './PopUp';



// Styled component for the flex container
export const Flex = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
`;

// Styled component for centering
const Centered = styled.div`
  text-align: center;
`;

const Clients = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { hitRequest } = useApiRequest();
  const [openPopup, setOpenPopup] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [selectedStockObj, setSelectedStockObj] = useState(null);
  const [actionType, setActionType] = useState(null);

  useEffect(() => {
    async function fetchStocks() {
      try {
        const data = await hitRequest(`/trader/clients/${id}`);
        setStocks(data);
      } finally {
        setLoading(false);
      }
    }
    fetchStocks();
  }, []);

  const handleOpenPopup = (stockId, type) => {
    const found = Array.isArray(stocks) ? stocks.find((s) => s.id === stockId) : null;
    setSelectedStock(stockId);
    setSelectedStockObj(found || null);
    setActionType(type);
    setOpenPopup(true);
  };

  const handleClosePopup = () => {
    setOpenPopup(false);
  };

  return (
    <Flex>
      {loading ? (
        <CircularProgress />
      ) : (
        stocks.map((stock) => (
          <ItemContainer key={stock.id}>
            <Centered>
              <StockItem>
                <Link to={`/stock/${stock.id}`}>
                  <div>
                    <p>Name: {stock.name}</p>
                    <p>Price: {stock.price}</p>
                    <p>Market Cap: {stock.market_cap}</p>
                  </div>
                </Link>
              </StockItem>
            </Centered>
            <Centered>
              <CustomButton onClick={() => handleOpenPopup(stock.id, 'add')}>ADD</CustomButton>
              <CustomButton onClick={() => handleOpenPopup(stock.id, 'buy')}>BUY</CustomButton>
              <CustomButton onClick={() => handleOpenPopup(stock.id, 'sell')}>SELL</CustomButton>
            </Centered>
          </ItemContainer>
        ))
      )}

      <PopUp
        open={openPopup}
        onClose={handleClosePopup}
        actionType={actionType}
        stockId={selectedStock}
        stock={selectedStockObj}
      />

    </Flex>
  );
};

export default Clients;