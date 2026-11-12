import React from "react";
import styled from "styled-components";
import Announcement from "../components/Announcement";
import Navbar from "../components/Navbar";
import ViewOnlyBanner from "../components/ViewOnlyBanner";
import Slider from "../components/Slider";
import HomeIndexes from "../components/HomeIndexes";
import HomeStocks from "../components/HomeStocks";
import HomeTraders from "../components/HomeTraders";
import HomeCategories from "../components/HomeCategories";
import TopMarket from "../components/TopMarket";
import Newsletter from "../components/Newsletter";
import Footer from "../components/Footer";

const PageContainer = styled.div`
  background-color: #0b1120;
  min-height: 100vh;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
`;

const Home = () => {
  return (
    <PageContainer>
      <Announcement />
      <Navbar />
      <ViewOnlyBanner />
      <Slider />
      <HomeIndexes />
      <HomeStocks />
      <HomeTraders />
      <HomeCategories />
      <TopMarket />
      <Newsletter />
      <Footer />
    </PageContainer>
  );
};

export default Home;
