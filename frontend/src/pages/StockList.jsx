import React from 'react';
import styled from 'styled-components';
import Navbar from '../components/Navbar';
import Announcement from '../components/Announcement';
import Stocks from '../components/Stocks';
import Footer from '../components/Footer';

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

export default function StockList() {
  return (
    <Page>
      <Announcement />
      <Navbar />
      <Stocks />
      <Footer />
    </Page>
  );
}
