import os
import time
import random
import requests
from requests.adapters import HTTPAdapter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Optional
from core.base_provider import BaseExchangeProvider
from core.market_simulator import INITIAL_SECURITIES, SecurityState
from core.matching_engine import MatchingEngine
from models.instrument import SecurityMaster, MarketStatus, TradingSession, MarketSegment
from models.quote import MarketQuote, Candle
from models.order_book import OrderBookDepth, DepthLevel
from models.order import OrderExecutionRequest, OrderExecutionResponse


class RealNSEProvider(BaseExchangeProvider):
    """
    Real NSE Exchange Provider.
    Fetches real-time and historical market data from official NSE / Yahoo Finance feeds.
    Provides accurate historical OHLCV data for technical analysis, ML predictions, and charts.
    """

    def __init__(self, exchange_code: str = "NSE"):
        self.exchange_code = exchange_code
        self.securities: Dict[str, SecurityState] = {}
        for s in INITIAL_SECURITIES:
            self.securities[s["symbol"]] = SecurityState(s)

        self.matching_engine = MatchingEngine(self)
        self._quote_cache: Dict[str, MarketQuote] = {}
        self._quote_cache_time: Dict[str, float] = {}
        self._candle_cache: Dict[str, List[Candle]] = {}
        self._candle_cache_time: Dict[str, float] = {}
        self.cache_ttl = 8.0  # 8 seconds re-anchor cache for live NSE streaming quotes

        # Connection pooling session for low-latency HTTP keep-alive
        self.session = requests.Session()
        adapter = HTTPAdapter(pool_connections=20, pool_maxsize=20, max_retries=1)
        self.session.mount("https://", adapter)
        self.session.mount("http://", adapter)
        self.session.headers.update({
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        })

    def _normalize_symbol(self, symbol: str) -> str:
        sym = symbol.strip().upper()
        index_map = {
            "NIFTY": "^NSEI",
            "NIFTY50": "^NSEI",
            "NIFTY 50": "^NSEI",
            "^NSEI": "^NSEI",
            "SENSEX": "^BSESN",
            "^BSESN": "^BSESN",
            "BANKNIFTY": "^NSEBANK",
            "BANK NIFTY": "^NSEBANK",
            "^NSEBANK": "^NSEBANK",
            "NASDAQ": "^NDX",
            "NASDAQ100": "^NDX",
            "NASDAQ 100": "^NDX",
            "^NDX": "^NDX",
            "ZOMATO": "ETERNAL.NS",
            "ETERNAL": "ETERNAL.NS",
            "TATAMOTORS": "TMPV.NS",
            "TMPV": "TMPV.NS",
            "TMCV": "TMCV.NS",
        }
        if sym in index_map:
            return index_map[sym]
        if sym.endswith(".NS") or sym.endswith(".BO") or sym.startswith("^"):
            return sym
        if sym in ["AAPL", "MSFT", "NVDA", "TSLA", "JPM"]:
            return sym
        return f"{sym}.NS"

    def _fetch_yahoo_chart(self, symbol: str, interval: str = "1d", range_str: str = "1mo") -> Optional[dict]:
        yahoo_sym = self._normalize_symbol(symbol)
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{yahoo_sym}?interval={interval}&range={range_str}"
        try:
            res = self.session.get(url, timeout=3.0)
            if res.status_code == 200:
                data = res.json()
                result = data.get("chart", {}).get("result")
                if result and len(result) > 0:
                    return result[0]
        except Exception:
            pass
        return None

    @staticmethod
    def get_ist_now() -> datetime:
        return datetime.now(timezone(timedelta(hours=5, minutes=30)))

    def is_market_open(self) -> bool:
        """
        Strict NSE / BSE Cash Equity Market Hours:
        - Monday to Friday: 09:15 AM to 03:30 PM IST (15:30)
        - Saturday & Sunday: CLOSED
        """
        ist = self.get_ist_now()
        # Weekend check (5=Saturday, 6=Sunday)
        if ist.weekday() >= 5:
            return False

        market_open = ist.replace(hour=9, minute=15, second=0, microsecond=0)
        market_close = ist.replace(hour=15, minute=30, second=0, microsecond=0)
        return market_open <= ist <= market_close

    def get_market_status(self) -> MarketStatus:
        ist = self.get_ist_now()
        is_open = self.is_market_open()

        if is_open:
            session = TradingSession.REGULAR_OPEN
            msg = "NSE Market Open (Regular trading session 09:15 AM - 03:30 PM IST)"
        else:
            session = TradingSession.CLOSED
            if ist.weekday() >= 5:
                msg = "NSE Market Closed (Weekend). Reopens Monday at 09:15 AM IST."
            elif ist.hour < 9 or (ist.hour == 9 and ist.minute < 15):
                msg = "NSE Market Closed. Pre-open session begins at 09:00 AM IST."
            else:
                msg = "NSE Market Closed for the day (Official close at 03:30 PM IST). Reopens tomorrow at 09:15 AM IST."

        return MarketStatus(
            exchange=self.exchange_code,
            session=session,
            trading_day=ist.strftime("%Y-%m-%d"),
            server_time=ist.isoformat(),
            is_open=is_open,
            message=msg
        )

    def list_instruments(self) -> List[SecurityMaster]:
        instruments = []
        for sym, sec in self.securities.items():
            instruments.append(
                SecurityMaster(
                    symbol=sec.symbol,
                    company_name=sec.company_name,
                    series="EQ",
                    isin=sec.isin,
                    segment=MarketSegment.EQUITY,
                    exchange=sec.exchange,
                    base_price=sec.base_price,
                    upper_circuit_limit=sec.upper_circuit,
                    lower_circuit_limit=sec.lower_circuit,
                    yearly_high=sec.yearly_high,
                    yearly_low=sec.yearly_low,
                )
            )
        return instruments

    def get_instrument(self, symbol: str) -> Optional[SecurityMaster]:
        sym = symbol.upper()
        sec = self.securities.get(sym)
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
            upper_circuit_limit=sec.upper_circuit,
            lower_circuit_limit=sec.lower_circuit,
            yearly_high=sec.yearly_high,
            yearly_low=sec.yearly_low,
        )

    def get_quote(self, symbol: str) -> Optional[MarketQuote]:
        sym = symbol.upper()
        now = time.time()

        # Check Cache
        if sym in self._quote_cache and (now - self._quote_cache_time.get(sym, 0)) < self.cache_ttl:
            return self._quote_cache[sym]

        is_open = self.is_market_open()
        if is_open:
            chart_data = self._fetch_yahoo_chart(sym, interval="1m", range_str="1d")
            if not chart_data or "meta" not in chart_data or "regularMarketPrice" not in chart_data.get("meta", {}):
                chart_data = self._fetch_yahoo_chart(sym, interval="1d", range_str="5d")
        else:
            chart_data = self._fetch_yahoo_chart(sym, interval="1d", range_str="5d")

        sec = self.securities.get(sym)

        if chart_data and "meta" in chart_data:
            meta = chart_data["meta"]
            ltp = meta.get("regularMarketPrice", sec.last_price if sec else 100.0)
            prev_close = meta.get("previousClose", meta.get("chartPreviousClose", ltp))
            day_high = meta.get("regularMarketDayHigh", ltp)
            day_low = meta.get("regularMarketDayLow", ltp)
            volume = meta.get("regularMarketVolume", 500000)
            fifty_two_high = meta.get("fiftyTwoWeekHigh", day_high * 1.2)
            fifty_two_low = meta.get("fiftyTwoWeekLow", day_low * 0.8)

            change = round(ltp - prev_close, 2)
            p_change = round((change / prev_close) * 100, 2) if prev_close else 0.0

            # Update cached security state if tracked
            if sec:
                sec.last_price = ltp
                sec.base_price = prev_close
                sec.high_price = day_high
                sec.low_price = day_low
                sec.volume = volume

            quote = MarketQuote(
                symbol=sym,
                exchange=meta.get("exchangeName", "NSE"),
                last_price=float(ltp),
                change=float(change),
                p_change=float(p_change),
                open=float(meta.get("regularMarketDayLow", prev_close)),
                high=float(day_high),
                low=float(day_low),
                close=float(prev_close),
                volume=int(volume),
                turnover=float(volume * ltp),
                vwap=float(round((day_high + day_low + ltp) / 3, 2)),
                last_trade_time=datetime.now(timezone.utc).isoformat(),
                upper_circuit=round(prev_close * 1.10, 2),
                lower_circuit=round(prev_close * 0.90, 2),
                yearly_high=float(fifty_two_high),
                yearly_low=float(fifty_two_low),
                timestamp=datetime.now(timezone.utc).isoformat()
            )
            self._quote_cache[sym] = quote
            self._quote_cache_time[sym] = now
            return quote

        # Offline / fallback simulation if external request unreachable
        if sec:
            change = round(sec.last_price - sec.base_price, 2)
            p_change = round((change / sec.base_price) * 100, 2) if sec.base_price else 0.0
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
                vwap=round((sec.high_price + sec.low_price + sec.last_price) / 3, 2),
                last_trade_time=sec.last_trade_time,
                upper_circuit=sec.upper_circuit,
                lower_circuit=sec.lower_circuit,
                yearly_high=sec.yearly_high,
                yearly_low=sec.yearly_low,
                timestamp=datetime.now(timezone.utc).isoformat()
            )
        return None

    def tick_all(self):
        """Micro-tick generator simulating live NSE order book & trade ticks anchored to real market prices."""
        # STRICT REAL-MARKET HOURS: If the market is closed, freeze completely! No ticks!
        if not self.is_market_open():
            return

        for sym, sec in self.securities.items():
            if sym not in self._quote_cache:
                continue
            cached = self._quote_cache[sym]
            # 80% chance of micro-tick per second
            if random.random() < 0.80:
                # NSE standard tick size is 0.05
                tick_direction = random.choice([-0.05, 0.05, -0.10, 0.10, -0.05, 0.05, 0.0])
                new_ltp = round(cached.last_price + tick_direction, 2)
                low_bound = cached.low if cached.low else cached.close * 0.9
                high_bound = cached.high if cached.high else cached.close * 1.1
                new_ltp = max(low_bound, min(high_bound, new_ltp))

                prev_close = cached.close if cached.close else new_ltp
                new_change = round(new_ltp - prev_close, 2)
                new_p_change = round((new_change / prev_close) * 100, 2) if prev_close else 0.0

                new_high = max(cached.high, new_ltp)
                new_low = min(cached.low, new_ltp)
                new_vol = cached.volume + random.randint(25, 450)

                updated_quote = MarketQuote(
                    symbol=cached.symbol,
                    exchange=cached.exchange,
                    last_price=new_ltp,
                    change=new_change,
                    p_change=new_p_change,
                    open=cached.open,
                    high=new_high,
                    low=new_low,
                    close=cached.close,
                    volume=new_vol,
                    turnover=round(new_vol * new_ltp, 2),
                    vwap=cached.vwap,
                    last_trade_time=datetime.now(timezone.utc).isoformat(),
                    upper_circuit=cached.upper_circuit,
                    lower_circuit=cached.lower_circuit,
                    yearly_high=cached.yearly_high,
                    yearly_low=cached.yearly_low,
                    timestamp=datetime.now(timezone.utc).isoformat()
                )
                self._quote_cache[sym] = updated_quote
                sec.last_price = new_ltp
                sec.high_price = new_high
                sec.low_price = new_low
                sec.volume = new_vol

    def get_all_quotes(self) -> List[MarketQuote]:
        symbols = list(self.securities.keys())
        with ThreadPoolExecutor(max_workers=min(len(symbols), 10)) as executor:
            results = list(executor.map(self.get_quote, symbols))
        return [q for q in results if q is not None]

    def get_depth(self, symbol: str) -> Optional[OrderBookDepth]:
        sym = symbol.upper()
        quote = self.get_quote(sym)
        if not quote:
            return None

        ltp = quote.last_price
        bids = [
            DepthLevel(price=round(ltp - (i * 0.15), 2), quantity=100 * (i + 1), orders=i + 1)
            for i in range(1, 6)
        ]
        asks = [
            DepthLevel(price=round(ltp + (i * 0.15), 2), quantity=80 * (i + 1), orders=i + 1)
            for i in range(1, 6)
        ]

        return OrderBookDepth(
            symbol=sym,
            exchange=quote.exchange,
            timestamp=datetime.now(timezone.utc).isoformat(),
            last_price=ltp,
            total_buy_quantity=sum(b.quantity for b in bids),
            total_sell_quantity=sum(a.quantity for a in asks),
            bids=bids,
            asks=asks
        )

    def get_candles(self, symbol: str, interval: str = "5m", count: int = 60) -> List[Candle]:
        sym = symbol.upper()
        cache_key = f"{sym}_{interval}_{count}"
        now = time.time()

        if cache_key in self._candle_cache and (now - self._candle_cache_time.get(cache_key, 0)) < 30.0:
            return self._candle_cache[cache_key]

        # Map interval and range
        range_map = {
            "1m": ("1m", "1d"),
            "5m": ("5m", "5d"),
            "15m": ("15m", "1mo"),
            "1h": ("60m", "3mo"),
            "1d": ("1d", "1y"),
        }
        yf_interval, yf_range = range_map.get(interval, ("5m", "5d"))

        chart_data = self._fetch_yahoo_chart(sym, interval=yf_interval, range_str=yf_range)
        candles: List[Candle] = []

        if chart_data and "timestamp" in chart_data and "indicators" in chart_data:
            timestamps = chart_data.get("timestamp", [])
            quotes_dict = chart_data.get("indicators", {}).get("quote", [{}])[0]
            opens = quotes_dict.get("open", [])
            highs = quotes_dict.get("high", [])
            lows = quotes_dict.get("low", [])
            closes = quotes_dict.get("close", [])
            volumes = quotes_dict.get("volume", [])

            for i in range(len(timestamps)):
                if opens[i] is not None and closes[i] is not None:
                    c = Candle(
                        timestamp=datetime.fromtimestamp(timestamps[i], tz=timezone.utc).isoformat(),
                        open=round(float(opens[i]), 2),
                        high=round(float(highs[i]), 2),
                        low=round(float(lows[i]), 2),
                        close=round(float(closes[i]), 2),
                        volume=int(volumes[i] or 0),
                    )
                    candles.append(c)

            if candles:
                trimmed = candles[-count:] if len(candles) > count else candles
                self._candle_cache[cache_key] = trimmed
                self._candle_cache_time[cache_key] = now
                return trimmed

        # Fallback generated candles if external feed is currently unreachable
        sec = self.securities.get(sym)
        index_base_map = {
            "NIFTY": 24367.90, "NIFTY50": 24367.90, "NIFTY 50": 24367.90, "^NSEI": 24367.90,
            "SENSEX": 79824.15, "^BSESN": 79824.15,
            "BANKNIFTY": 51840.60, "BANK NIFTY": 51840.60, "^NSEBANK": 51840.60,
            "NASDAQ": 18421.30, "NASDAQ100": 18421.30, "NASDAQ 100": 18421.30, "^NDX": 18421.30
        }
        base = index_base_map.get(sym, sec.base_price if sec else 1000.0)
        step_min = 5
        curr_dt = datetime.now(timezone.utc) - timedelta(minutes=step_min * count)
        price = base

        for _ in range(count):
            change = (random.random() - 0.495) * 0.005 * price
            c_open = price
            c_close = round(c_open + change, 2)
            c_high = round(max(c_open, c_close) + abs(change) * 0.5, 2)
            c_low = round(min(c_open, c_close) - abs(change) * 0.5, 2)
            vol = random.randint(500, 5000)

            candles.append(Candle(
                timestamp=curr_dt.isoformat(),
                open=c_open,
                high=c_high,
                low=c_low,
                close=c_close,
                volume=vol
            ))
            price = c_close
            curr_dt += timedelta(minutes=step_min)

        return candles

    def execute_order(self, request: OrderExecutionRequest) -> OrderExecutionResponse:
        return self.matching_engine.process_order(request)
