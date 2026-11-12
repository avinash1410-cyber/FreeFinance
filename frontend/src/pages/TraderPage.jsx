import React from 'react';
import styled from 'styled-components';
import Navbar from '../components/Navbar';
import Announcement from '../components/Announcement';
import Traders from '../components/Traders';
import Footer from '../components/Footer';

const Page = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
`;

export default function TraderPage() {
  return (
    <Page>
      <Announcement />
      <Navbar />
      <Traders />
      <Footer />
    </Page>
  );
}
