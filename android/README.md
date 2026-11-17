# FreeFinance Mobile (Android Native)

A high-performance native Android application for **FreeFinance**, powered by **React Native & Expo**. FreeFinance delivers institutional-grade financial intelligence, non-custodial capital escrow, verified quantitative trading, and a role-aware Screener RAG AI Copilot.

---

## 📱 Features

1. **Live Markets & Screener.in Structured P&L**
   - Live NSE/BSE stock quotes, price changes, and search filtering.
   - Comprehensive structured financial statements (Revenue, Operating Margin, Net Profit, EPS).
   - Spot Buy order execution directly linked to user wallet balance.

2. **Verified Quantitative Traders Marketplace**
   - Verified trader profiles, strategy badges (Momentum, Mean Reversion, Delta Neutral).
   - Track records showing AUM, verified win rate, and performance fee structure.

3. **Non-Custodial Escrow & Automated Profit Settlement**
   - Escrow capital lock: allocate funds to verified traders without custody handover (trade-only delegation).
   - 1-click **Release & Settle Funds** with automated high-water mark profit split and instant return to liquid balance.

4. **Role-Aware Screener RAG AI Copilot**
   - Natural language queries across Screener financial tables and annual reports.
   - Query investor profile dossier stored in PostgreSQL JSONB (liquid cash, active escrows, watchlist).
   - Real-time citation pills linking to verified sources.

5. **Watchlist & Portfolio Management**
   - Custom watchlists with quick symbol additions.
   - Live Demat broker account linking and portfolio breakdown.

6. **Dynamic Backend Configuration**
   - In-app toggle between Android Emulator host (`10.0.2.2:8000`), local LAN IP (for physical devices), and production backend.

---

## 🛠️ Project Structure

```
android/
├── App.js                   # Application root with SafeArea, Auth, and Navigation providers
├── app.json                 # Expo app configuration (package name: com.freefinance.app)
├── src/
│   ├── config/
│   │   └── api.js           # Axios client with JWT auto-injection and dynamic host configuration
│   ├── context/
│   │   └── AuthContext.js   # JWT authentication state, token refresh, and wallet balance sync
│   ├── navigation/
│   │   └── AppNavigator.js  # Modern bottom tab navigation + Native Stack for modals
│   └── screens/
│       ├── MarketsScreen.js       # Live equities feed and price changes
│       ├── StockDetailScreen.js   # Spot order execution & Screener P&L tables
│       ├── TradersScreen.js       # Quantitative marketplace directory
│       ├── TraderDetailScreen.js  # Trader track record & capital escrow allocation
│       ├── PortfolioScreen.js     # Wallet balance, escrow cards & 1-click profit settlement
│       ├── RAGCopilotScreen.js    # AI Copilot with markdown formatting & citation pills
│       ├── WatchlistScreen.js     # User watchlists & broker synchronization
│       ├── ProfileScreen.js       # User profile, JSONB dossier inspect, backend settings
│       ├── LoginScreen.js         # JWT authentication login
│       └── RegisterScreen.js      # Investor/trader account registration
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18+ (tested on Node 20 & 24)
- **FreeFinance Backend**: Running on port `8000` (via Docker Compose: `docker compose up -d`)

### Running the App

1. **Install Dependencies** (if not already installed):
   ```bash
   cd android
   npm install
   ```

2. **Start the Metro Bundler**:
   ```bash
   npm start
   ```

3. **Launch on Android Emulator**:
   ```bash
   npm run android
   ```
   *Note: Ensure an Android Virtual Device (AVD) is running in Android Studio.*

4. **Launch on Physical Android Device (Expo Go)**:
   - Install **Expo Go** from Google Play Store.
   - Run `npm start`.
   - Scan the QR code displayed in the terminal using the Expo Go app.
   - In the app's **Profile Screen**, set the Backend Host to your computer's LAN IP (e.g., `http://192.168.1.50:8000`).

---

## 📦 Building Standalone APK / AAB

To generate an installable `.apk` or production `.aab` for Google Play Store:

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Log in to your Expo account
eas login

# Configure project
eas build:configure

# Build Android APK for local testing
eas build --platform android --profile preview

# Build Android App Bundle (AAB) for Play Store
eas build --platform android --profile production
```
