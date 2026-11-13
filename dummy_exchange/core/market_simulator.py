import time
import random
import math
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional
from models.instrument import SecurityMaster, MarketSegment
from models.quote import MarketQuote, Candle
from models.order_book import OrderBookDepth, DepthLevel


INITIAL_SECURITIES = [
    {
        "symbol": "NIFTY",
        "company_name": "NIFTY 50 Benchmark Index",
        "isin": "INX000000001",
        "base_price": 25200.00,
        "yearly_high": 26300.00,
        "yearly_low": 22000.00,
        "exchange": "NSE"
    },
    {
        "symbol": "SENSEX",
        "company_name": "BSE SENSEX 30 Benchmark",
        "isin": "INX000000002",
        "base_price": 81700.00,
        "yearly_high": 86000.00,
        "yearly_low": 72000.00,
        "exchange": "BSE"
    },
    {
        "symbol": "BANKNIFTY",
        "company_name": "NIFTY Bank Sectoral Index",
        "isin": "INX000000003",
        "base_price": 61000.00,
        "yearly_high": 63000.00,
        "yearly_low": 50000.00,
        "exchange": "NSE"
    },
    {
        "symbol": "RELIANCE",
        "company_name": "Reliance Industries Limited",
        "isin": "INE002A01018",
        "base_price": 1340.00,
        "yearly_high": 1611.80,
        "yearly_low": 1152.20,
        "exchange": "NSE"
    },
    {
        "symbol": "TCS",
        "company_name": "Tata Consultancy Services Limited",
        "isin": "INE467B01029",
        "base_price": 2445.00,
        "yearly_high": 3100.00,
        "yearly_low": 2200.00,
        "exchange": "NSE"
    },
    {
        "symbol": "HDFCBANK",
        "company_name": "HDFC Bank Limited",
        "isin": "INE040A01034",
        "base_price": 802.00,
        "yearly_high": 900.00,
        "yearly_low": 700.00,
        "exchange": "NSE"
    },
    {
        "symbol": "INFY",
        "company_name": "Infosys Limited",
        "isin": "INE009A01021",
        "base_price": 1152.00,
        "yearly_high": 1350.00,
        "yearly_low": 1050.00,
        "exchange": "NSE"
    },
    {
        "symbol": "ICICIBANK",
        "company_name": "ICICI Bank Limited",
        "isin": "INE090A01021",
        "base_price": 1579.00,
        "yearly_high": 1650.00,
        "yearly_low": 1200.00,
        "exchange": "NSE"
    },
    {
        "symbol": "SBIN",
        "company_name": "State Bank of India",
        "isin": "INE062A01020",
        "base_price": 1078.00,
        "yearly_high": 1234.00,
        "yearly_low": 933.00,
        "exchange": "NSE"
    },
    {
        "symbol": "BHARTIARTL",
        "company_name": "Bharti Airtel Limited",
        "isin": "INE397D01024",
        "base_price": 2102.00,
        "yearly_high": 2250.00,
        "yearly_low": 1500.00,
        "exchange": "NSE"
    },
    {
        "symbol": "LT",
        "company_name": "Larsen & Toubro Limited",
        "isin": "INE018A01030",
        "base_price": 4172.00,
        "yearly_high": 4400.00,
        "yearly_low": 3200.00,
        "exchange": "NSE"
    },
    {
        "symbol": "ITC",
        "company_name": "ITC Limited",
        "isin": "INE154A01025",
        "base_price": 284.00,
        "yearly_high": 350.00,
        "yearly_low": 240.00,
        "exchange": "NSE"
    },
    {
        "symbol": "ADANIENT",
        "company_name": "Adani Enterprises Limited",
        "isin": "INE423A01024",
        "base_price": 2727.00,
        "yearly_high": 3743.00,
        "yearly_low": 2142.00,
        "exchange": "NSE"
    },
    {
        "symbol": "TATAMOTORS",
        "company_name": "Tata Motors Limited",
        "isin": "INE155A01022",
        "base_price": 294.00,
        "yearly_high": 420.00,
        "yearly_low": 250.00,
        "exchange": "NSE"
    },
    {
        "symbol": "ETERNAL",
        "company_name": "Eternal Limited (Zomato)",
        "isin": "INE758T01015",
        "base_price": 365.00,
        "yearly_high": 410.00,
        "yearly_low": 180.00,
        "exchange": "NSE"
    }
]


class SecurityState:
    def __init__(self, spec: dict):
        self.symbol = spec["symbol"]
        self.company_name = spec["company_name"]
        self.isin = spec["isin"]
        self.exchange = spec["exchange"]
        self.base_price = spec["base_price"]
        self.yearly_high = spec["yearly_high"]
        self.yearly_low = spec["yearly_low"]

        # Circuit bands (10%)
        self.upper_circuit = round(self.base_price * 1.10, 2)
        self.lower_circuit = round(self.base_price * 0.90, 2)

        # Day session state
        self.open_price = round(self.base_price * (1 + (random.random() - 0.5) * 0.008), 2)
        self.last_price = self.open_price
        self.high_price = max(self.open_price, self.last_price)
        self.low_price = min(self.open_price, self.last_price)
        self.volume = random.randint(120000, 850000)
        self.turnover = self.volume * self.last_price
        self.last_trade_time = datetime.now(timezone.utc).isoformat()

    def update_tick(self):
        """Generates realistic tick based on random walk within circuit limits."""
        # Volatility factor (~0.05% to 0.15% per tick)
        drift = -0.05 * ((self.last_price - self.base_price) / self.base_price) # mean-reversion pull
        shock = (random.random() - 0.495) * 0.003
        pct_change = drift * 0.001 + shock

        new_price = round(self.last_price * (1 + pct_change), 2)

        # Respect circuits
        new_price = max(self.lower_circuit, min(self.upper_circuit, new_price))

        tick_vol = random.randint(10, 250)
        self.volume += tick_vol
        self.turnover += tick_vol * new_price
        self.last_price = new_price
        self.high_price = max(self.high_price, new_price)
        self.low_price = min(self.low_price, new_price)
        self.last_trade_time = datetime.now(timezone.utc).isoformat()


class MarketSimulator:
    def __init__(self):
        self.securities: Dict[str, SecurityState] = {}
        self.candle_history: Dict[str, Dict[str, List[Candle]]] = {}
        for s in INITIAL_SECURITIES:
            self.securities[s["symbol"]] = SecurityState(s)

    def tick_all(self):
        ist = datetime.now(timezone(timedelta(hours=5, minutes=30)))
        if ist.weekday() >= 5:
            return
        market_open = ist.replace(hour=9, minute=15, second=0, microsecond=0)
        market_close = ist.replace(hour=15, minute=30, second=0, microsecond=0)
        if not (market_open <= ist <= market_close):
            return

        for sec in self.securities.values():
            sec.update_tick()

    def get_security_master(self, symbol: str) -> Optional[SecurityMaster]:
        sec = self.securities.get(symbol.upper())
        if not sec:
            return None
        return SecurityMaster(
            symbol=sec.symbol,
            company_name=sec.company_name,
            series="EQ",
            isin=sec.isin,
            segment=MarketSegment.EQUITY,
            exchange=sec.exchange,
            base_price=sec.base_price,
            tick_size=0.05,
            lot_size=1,
            face_value=10.0,
            upper_circuit_pct=10.0,
            lower_circuit_pct=10.0,
            upper_circuit_limit=sec.upper_circuit,
            lower_circuit_limit=sec.lower_circuit,
            yearly_high=sec.yearly_high,
            yearly_low=sec.yearly_low
        )

    def list_all_securities(self) -> List[SecurityMaster]:
        return [self.get_security_master(sym) for sym in self.securities.keys()]

    def get_quote(self, symbol: str) -> Optional[MarketQuote]:
        sec = self.securities.get(symbol.upper())
        if not sec:
            return None

        change = round(sec.last_price - sec.base_price, 2)
        p_change = round((change / sec.base_price) * 100, 2)
        vwap = round(sec.turnover / max(1, sec.volume), 2)
        now_iso = datetime.now(timezone.utc).isoformat()

        return MarketQuote(
            symbol=sec.symbol,
            exchange=sec.exchange,
            last_price=sec.last_price,
            change=change,
            p_change=p_change,
            open=sec.open_price,
            high=sec.high_price,
            low=sec.low_price,
            close=sec.base_price,
            volume=sec.volume,
            turnover=round(sec.turnover, 2),
            vwap=vwap,
            last_traded_quantity=random.randint(5, 100),
            last_trade_time=sec.last_trade_time,
            upper_circuit=sec.upper_circuit,
            lower_circuit=sec.lower_circuit,
            yearly_high=sec.yearly_high,
            yearly_low=sec.yearly_low,
            timestamp=now_iso
        )

    def get_all_quotes(self) -> List[MarketQuote]:
        return [self.get_quote(sym) for sym in self.securities.keys()]

    def get_order_book(self, symbol: str) -> Optional[OrderBookDepth]:
        sec = self.securities.get(symbol.upper())
        if not sec:
            return None

        ltp = sec.last_price
        bids: List[DepthLevel] = []
        asks: List[DepthLevel] = []

        total_buy_qty = 0
        total_sell_qty = 0

        # Generate 5 Best Bids (descending from ltp - 0.05)
        for i in range(1, 6):
            p = round(ltp - (i * 0.05), 2)
            qty = random.randint(150, 2500)
            orders = random.randint(2, 18)
            bids.append(DepthLevel(price=p, quantity=qty, orders=orders))
            total_buy_qty += qty

        # Generate 5 Best Asks (ascending from ltp + 0.05)
        for i in range(1, 6):
            p = round(ltp + (i * 0.05), 2)
            qty = random.randint(150, 2500)
            orders = random.randint(2, 18)
            asks.append(DepthLevel(price=p, quantity=qty, orders=orders))
            total_sell_qty += qty

        spread = round(asks[0].price - bids[0].price, 2)
        imbalance = round(total_buy_qty / max(1, total_buy_qty + total_sell_qty), 4)

        return OrderBookDepth(
            symbol=sec.symbol,
            exchange=sec.exchange,
            timestamp=datetime.now(timezone.utc).isoformat(),
            bids=bids,
            asks=asks,
            total_buy_quantity=total_buy_qty,
            total_sell_quantity=total_sell_qty,
            spread=spread,
            imbalance_ratio=imbalance
        )

    def get_candles(self, symbol: str, interval: str = "5m", count: int = 60) -> List[Candle]:
        sym = symbol.upper()
        sec = self.securities.get(sym)
        if not sec:
            return []

        interval_minutes = 5
        if interval == "1m":
            interval_minutes = 1
        elif interval == "15m":
            interval_minutes = 15
        elif interval == "1h":
            interval_minutes = 60
        elif interval == "1d":
            interval_minutes = 1440

        now = datetime.now(timezone.utc)

        # Check if we already have persistent history for this symbol and interval
        if sym not in self.candle_history:
            self.candle_history[sym] = {}

        if interval not in self.candle_history[sym]:
            # Seed deterministic persistent history once
            current_price = sec.last_price
            temp_prices = [current_price]
            for _ in range(count):
                prev = temp_prices[-1] * (1 - (random.random() - 0.49) * 0.006)
                temp_prices.append(prev)

            temp_prices.reverse()
            candles: List[Candle] = []
            for i in range(count):
                c_time = now - timedelta(minutes=interval_minutes * (count - i))
                c_open = round(temp_prices[i], 2)
                c_close = round(temp_prices[i + 1] if i + 1 < len(temp_prices) else sec.last_price, 2)
                high_diff = abs(c_open - c_close) * random.uniform(0.1, 0.5)
                low_diff = abs(c_open - c_close) * random.uniform(0.1, 0.5)
                c_high = round(max(c_open, c_close) + high_diff + 0.05, 2)
                c_low = round(min(c_open, c_close) - low_diff - 0.05, 2)
                c_vol = random.randint(1500, 45000)

                candles.append(Candle(
                    timestamp=c_time.isoformat(),
                    open=c_open,
                    high=c_high,
                    low=c_low,
                    close=c_close,
                    volume=c_vol
                ))
            self.candle_history[sym][interval] = candles

        existing = self.candle_history[sym][interval]
        if existing:
            # Update the latest candle in place with current market price
            last = existing[-1]
            last.close = sec.last_price
            last.high = max(last.high, sec.last_price)
            last.low = min(last.low, sec.last_price)

            # Check if interval has rolled over
            try:
                last_time = datetime.fromisoformat(last.timestamp)
                if (now - last_time).total_seconds() >= (interval_minutes * 60):
                    # Append new candle smoothly without wiping previous history
                    new_candle = Candle(
                        timestamp=now.isoformat(),
                        open=last.close,
                        high=sec.last_price,
                        low=sec.last_price,
                        close=sec.last_price,
                        volume=random.randint(500, 5000)
                    )
                    existing.append(new_candle)
                    if len(existing) > count * 2:
                        existing.pop(0)
            except Exception:
                pass

        return list(existing[-count:])
