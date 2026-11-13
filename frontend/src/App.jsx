import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import React, { useState } from "react";
import ViewStock from "./pages/ViewStock";
import Home from "./pages/Home";
import StockList from "./pages/StockList";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Watchlist from "./pages/Watchlist";
import TraderPage from "./pages/TraderPage";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { LiveMarketProvider } from "./context/LiveMarketContext";
import { DematVerificationProvider } from "./context/DematVerificationContext";
import DematProtectedRoute from "./components/DematProtectedRoute";
import ProtectedPage from "./views/ProtectedPage";
import TraderProfile from "./pages/TraderProfile";
import Portfolio from "./pages/Portfolio";
import MyComponent from "./pages/Test";
import MyTradersPortfolio from "./pages/Trader_Portfolio";
import MyStocks from "./pages/MyStocks";
import ClientProfile from "./pages/ClientPage";
import SearchResult from "./components/SearchResult";
import Indexes from "./components/indexes";
import RAGAgentWidget from "./components/RAGAgentWidget";
import Profile from "./pages/Profile";

const App = () => {
  const [searchResults] = useState(null);

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <DematVerificationProvider>
            <LiveMarketProvider>
              <Routes> 
                <Route path="/protected" element={<ProtectedPage />} />
                <Route path="/" element={<Home />} />
                <Route path="/search" element={<SearchResult data={searchResults} />} />
                <Route path="/login" element={<Login />} />
                <Route path="/watchlist" element={<Watchlist />} />
                <Route path="/stocks" element={<StockList />} />
                <Route path="/stock/:id" element={<ViewStock />} />
                <Route path="/index/:id" element={<ViewStock />} />
                <Route path="/traders" element={<TraderPage />} />
                <Route path="/trader/:id" element={<TraderProfile />} />
                <Route path="/register" element={<Register />} />
                <Route path="/test" element={<MyComponent />} />
                <Route path="/indexes" element={<Indexes />} />
                <Route path="/profile" element={<Profile />} />

                {/* Demat Verified Protected Action Routes */}
                <Route path="/my_stocks" element={<DematProtectedRoute><MyStocks /></DematProtectedRoute>} />
                <Route path="/portfolio" element={<DematProtectedRoute><Portfolio /></DematProtectedRoute>} />
                <Route path="/Earn" element={<DematProtectedRoute><MyTradersPortfolio /></DematProtectedRoute>} />
                <Route path="/trader/client/:id" element={<DematProtectedRoute><ClientProfile /></DematProtectedRoute>} />
                <Route path="/trader/client/:id/stocks" element={<DematProtectedRoute><StockList /></DematProtectedRoute>} />
              </Routes>
              <RAGAgentWidget />
            </LiveMarketProvider>
          </DematVerificationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;