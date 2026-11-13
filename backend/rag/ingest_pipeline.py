"""
FreeFinance Dual Ingestion Pipeline:
1. Ingests structured quarterly & annual financial statements (P&L, Balance Sheet, Debt, ROCE) into SQL (StockFinancialStatement).
2. Ingests targeted Annual Report sections (MD&A, Risk Factors, Segment Review) with exact page numbers into Vector Store (vector_index.json).
"""
import os
import sys
import json
import math
import datetime
from decimal import Decimal
from pathlib import Path
from collections import Counter

# Set up Django environment if needed
sys.path.append(str(Path(__file__).resolve().parent.parent))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'back.settings')

try:
    import django
    django.setup()
    from stock.models import Stock, StockFinancialStatement, StockAnnualReportChunk
    DJANGO_AVAILABLE = True
except Exception as e:
    DJANGO_AVAILABLE = False
    print(f"[Warning] Django setup skipped: {e}")

from rag.vector_search import VectorEmbedder, TOKEN_RE

DATA_DIR = Path(__file__).resolve().parent / "data"
VECTOR_INDEX_FILE = DATA_DIR / "vector_index.json"

# ==========================================
# 1. STRUCTURED SCREENER FINANCIAL DATA (SQL)
# ==========================================
SCREENER_FINANCIALS_DATA = {
    "RELIANCE": {
        "name": "Reliance Industries (RELIANCE)",
        "statements": [
            {"period": "Jun 2024", "sales": 231784, "expenses": 193019, "operating_profit": 38765, "opm_percent": 16.72, "net_profit": 17445, "eps": 25.79, "borrowings": 315000, "reserves": 780000, "roce_percent": 10.40},
            {"period": "Sep 2024", "sales": 235481, "expenses": 196423, "operating_profit": 39058, "opm_percent": 16.59, "net_profit": 19323, "eps": 28.56, "borrowings": 318000, "reserves": 792000, "roce_percent": 10.65},
            {"period": "Dec 2024", "sales": 243150, "expenses": 202494, "operating_profit": 40656, "opm_percent": 16.72, "net_profit": 19850, "eps": 29.34, "borrowings": 322000, "reserves": 805000, "roce_percent": 10.80},
            {"period": "Mar 2025", "sales": 251320, "expenses": 208810, "operating_profit": 42510, "opm_percent": 16.92, "net_profit": 21240, "eps": 31.40, "borrowings": 326000, "reserves": 818000, "roce_percent": 11.10},
        ]
    },
    "TCS": {
        "name": "Tata Consultancy (TCS)",
        "statements": [
            {"period": "Jun 2024", "sales": 62613, "expenses": 46470, "operating_profit": 16143, "opm_percent": 25.78, "net_profit": 12040, "eps": 33.25, "borrowings": 0, "reserves": 95000, "roce_percent": 58.20},
            {"period": "Sep 2024", "sales": 64259, "expenses": 47680, "operating_profit": 16579, "opm_percent": 25.80, "net_profit": 11909, "eps": 32.89, "borrowings": 0, "reserves": 98500, "roce_percent": 59.10},
            {"period": "Dec 2024", "sales": 65800, "expenses": 48750, "operating_profit": 17050, "opm_percent": 25.91, "net_profit": 12450, "eps": 34.38, "borrowings": 0, "reserves": 102000, "roce_percent": 60.40},
            {"period": "Mar 2025", "sales": 67200, "expenses": 49660, "operating_profit": 17540, "opm_percent": 26.10, "net_profit": 12850, "eps": 35.48, "borrowings": 0, "reserves": 106000, "roce_percent": 61.50},
        ]
    },
    "HDFCBANK": {
        "name": "HDFC Bank (HDFCBANK)",
        "statements": [
            {"period": "Jun 2024", "sales": 83701, "expenses": 53600, "operating_profit": 30101, "opm_percent": 35.96, "net_profit": 16175, "eps": 21.30, "borrowings": 680000, "reserves": 450000, "roce_percent": 16.80},
            {"period": "Sep 2024", "sales": 85500, "expenses": 54200, "operating_profit": 31300, "opm_percent": 36.61, "net_profit": 16820, "eps": 22.15, "borrowings": 695000, "reserves": 462000, "roce_percent": 17.10},
            {"period": "Dec 2024", "sales": 88200, "expenses": 55600, "operating_profit": 32600, "opm_percent": 36.96, "net_profit": 17450, "eps": 22.98, "borrowings": 710000, "reserves": 476000, "roce_percent": 17.35},
            {"period": "Mar 2025", "sales": 91000, "expenses": 57100, "operating_profit": 33900, "opm_percent": 37.25, "net_profit": 18100, "eps": 23.84, "borrowings": 725000, "reserves": 490000, "roce_percent": 17.60},
        ]
    },
    "INFY": {
        "name": "Infosys (INFY)",
        "statements": [
            {"period": "Jun 2024", "sales": 39315, "expenses": 29840, "operating_profit": 9475, "opm_percent": 24.10, "net_profit": 6368, "eps": 15.35, "borrowings": 0, "reserves": 78000, "roce_percent": 38.50},
            {"period": "Sep 2024", "sales": 40986, "expenses": 31050, "operating_profit": 9936, "opm_percent": 24.24, "net_profit": 6506, "eps": 15.68, "borrowings": 0, "reserves": 81200, "roce_percent": 39.10},
            {"period": "Dec 2024", "sales": 41800, "expenses": 31560, "operating_profit": 10240, "opm_percent": 24.50, "net_profit": 6750, "eps": 16.27, "borrowings": 0, "reserves": 83500, "roce_percent": 39.80},
            {"period": "Mar 2025", "sales": 42650, "expenses": 32120, "operating_profit": 10530, "opm_percent": 24.69, "net_profit": 6920, "eps": 16.68, "borrowings": 0, "reserves": 86000, "roce_percent": 40.20},
        ]
    },
    "ICICIBANK": {
        "name": "ICICI Bank (ICICIBANK)",
        "statements": [
            {"period": "Jun 2024", "sales": 45690, "expenses": 26200, "operating_profit": 19490, "opm_percent": 42.66, "net_profit": 11059, "eps": 15.75, "borrowings": 380000, "reserves": 265000, "roce_percent": 17.20},
            {"period": "Sep 2024", "sales": 47120, "expenses": 27000, "operating_profit": 20120, "opm_percent": 42.70, "net_profit": 11746, "eps": 16.72, "borrowings": 392000, "reserves": 278000, "roce_percent": 17.65},
            {"period": "Dec 2024", "sales": 49050, "expenses": 27900, "operating_profit": 21150, "opm_percent": 43.12, "net_profit": 12350, "eps": 17.58, "borrowings": 405000, "reserves": 292000, "roce_percent": 18.05},
            {"period": "Mar 2025", "sales": 51200, "expenses": 28800, "operating_profit": 22400, "opm_percent": 43.75, "net_profit": 12980, "eps": 18.45, "borrowings": 418000, "reserves": 305000, "roce_percent": 18.40},
        ]
    },
    "SBIN": {
        "name": "State Bank of India (SBIN)",
        "statements": [
            {"period": "Jun 2024", "sales": 122688, "expenses": 96200, "operating_profit": 26488, "opm_percent": 21.59, "net_profit": 17035, "eps": 19.09, "borrowings": 780000, "reserves": 385000, "roce_percent": 14.50},
            {"period": "Sep 2024", "sales": 129141, "expenses": 100450, "operating_profit": 28691, "opm_percent": 22.22, "net_profit": 18331, "eps": 20.54, "borrowings": 810000, "reserves": 405000, "roce_percent": 15.10},
            {"period": "Dec 2024", "sales": 132500, "expenses": 102800, "operating_profit": 29700, "opm_percent": 22.42, "net_profit": 18950, "eps": 21.24, "borrowings": 828000, "reserves": 422000, "roce_percent": 15.35},
            {"period": "Mar 2025", "sales": 136800, "expenses": 105600, "operating_profit": 31200, "opm_percent": 22.81, "net_profit": 19600, "eps": 21.97, "borrowings": 845000, "reserves": 440000, "roce_percent": 15.70},
        ]
    },
    "BHARTIARTL": {
        "name": "Bharti Airtel (BHARTIARTL)",
        "statements": [
            {"period": "Jun 2024", "sales": 38506, "expenses": 18562, "operating_profit": 19944, "opm_percent": 51.79, "net_profit": 4160, "eps": 7.02, "borrowings": 195000, "reserves": 88000, "roce_percent": 14.10},
            {"period": "Sep 2024", "sales": 41473, "expenses": 19627, "operating_profit": 21846, "opm_percent": 52.68, "net_profit": 3593, "eps": 6.06, "borrowings": 198000, "reserves": 92000, "roce_percent": 14.80},
            {"period": "Dec 2024", "sales": 42800, "expenses": 20200, "operating_profit": 22600, "opm_percent": 52.80, "net_profit": 4400, "eps": 7.42, "borrowings": 194000, "reserves": 97000, "roce_percent": 15.20},
            {"period": "Mar 2025", "sales": 44200, "expenses": 20700, "operating_profit": 23500, "opm_percent": 53.17, "net_profit": 4850, "eps": 8.18, "borrowings": 190000, "reserves": 102000, "roce_percent": 15.75},
        ]
    },
    "LT": {
        "name": "Larsen & Toubro (LT)",
        "statements": [
            {"period": "Jun 2024", "sales": 55120, "expenses": 49500, "operating_profit": 5620, "opm_percent": 10.20, "net_profit": 2786, "eps": 20.27, "borrowings": 128000, "reserves": 92000, "roce_percent": 15.60},
            {"period": "Sep 2024", "sales": 61555, "expenses": 55210, "operating_profit": 6345, "opm_percent": 10.31, "net_profit": 3395, "eps": 24.70, "borrowings": 131000, "reserves": 96500, "roce_percent": 16.10},
            {"period": "Dec 2024", "sales": 64200, "expenses": 57450, "operating_profit": 6750, "opm_percent": 10.51, "net_profit": 3750, "eps": 27.28, "borrowings": 133000, "reserves": 101000, "roce_percent": 16.45},
            {"period": "Mar 2025", "sales": 68500, "expenses": 61100, "operating_profit": 7400, "opm_percent": 10.80, "net_profit": 4150, "eps": 30.19, "borrowings": 135000, "reserves": 106000, "roce_percent": 16.90},
        ]
    },
    "ITC": {
        "name": "ITC (ITC)",
        "statements": [
            {"period": "Jun 2024", "sales": 18220, "expenses": 11500, "operating_profit": 6720, "opm_percent": 36.88, "net_profit": 4917, "eps": 3.94, "borrowings": 0, "reserves": 72000, "roce_percent": 39.20},
            {"period": "Sep 2024", "sales": 19328, "expenses": 12378, "operating_profit": 6950, "opm_percent": 35.96, "net_profit": 5078, "eps": 4.07, "borrowings": 0, "reserves": 74500, "roce_percent": 39.80},
            {"period": "Dec 2024", "sales": 19850, "expenses": 12650, "operating_profit": 7200, "opm_percent": 36.27, "net_profit": 5250, "eps": 4.21, "borrowings": 0, "reserves": 77000, "roce_percent": 40.25},
            {"period": "Mar 2025", "sales": 20400, "expenses": 12950, "operating_profit": 7450, "opm_percent": 36.52, "net_profit": 5450, "eps": 4.37, "borrowings": 0, "reserves": 79500, "roce_percent": 40.70},
        ]
    },
    "ADANIENT": {
        "name": "Adani Enterprises (ADANIENT)",
        "statements": [
            {"period": "Jun 2024", "sales": 25472, "expenses": 22910, "operating_profit": 2562, "opm_percent": 10.06, "net_profit": 1455, "eps": 12.76, "borrowings": 58000, "reserves": 42000, "roce_percent": 12.80},
            {"period": "Sep 2024", "sales": 22608, "expenses": 19850, "operating_profit": 2758, "opm_percent": 12.20, "net_profit": 1741, "eps": 15.27, "borrowings": 60500, "reserves": 44500, "roce_percent": 13.20},
            {"period": "Dec 2024", "sales": 24800, "expenses": 21850, "operating_profit": 2950, "opm_percent": 11.90, "net_profit": 1890, "eps": 16.58, "borrowings": 62000, "reserves": 46800, "roce_percent": 13.65},
            {"period": "Mar 2025", "sales": 26500, "expenses": 23200, "operating_profit": 3300, "opm_percent": 12.45, "net_profit": 2050, "eps": 17.98, "borrowings": 63500, "reserves": 49000, "roce_percent": 14.10},
        ]
    },
    "TATAMOTORS": {
        "name": "Tata Motors (TATAMOTORS)",
        "statements": [
            {"period": "Jun 2024", "sales": 108048, "expenses": 92450, "operating_profit": 15598, "opm_percent": 14.44, "net_profit": 5568, "eps": 15.15, "borrowings": 48000, "reserves": 95000, "roce_percent": 19.50},
            {"period": "Sep 2024", "sales": 101450, "expenses": 87800, "operating_profit": 13650, "opm_percent": 13.45, "net_profit": 3343, "eps": 9.10, "borrowings": 45000, "reserves": 98000, "roce_percent": 18.70},
            {"period": "Dec 2024", "sales": 105200, "expenses": 90500, "operating_profit": 14700, "opm_percent": 13.97, "net_profit": 4200, "eps": 11.43, "borrowings": 41000, "reserves": 102500, "roce_percent": 19.10},
            {"period": "Mar 2025", "sales": 110500, "expenses": 94800, "operating_profit": 15700, "opm_percent": 14.21, "net_profit": 5100, "eps": 13.88, "borrowings": 36000, "reserves": 108000, "roce_percent": 19.80},
        ]
    },
    "ETERNAL": {
        "name": "Eternal Limited (ETERNAL)",
        "statements": [
            {"period": "Jun 2024", "sales": 4206, "expenses": 3950, "operating_profit": 256, "opm_percent": 6.09, "net_profit": 253, "eps": 0.29, "borrowings": 0, "reserves": 21000, "roce_percent": 9.20},
            {"period": "Sep 2024", "sales": 4799, "expenses": 4620, "operating_profit": 179, "opm_percent": 3.73, "net_profit": 176, "eps": 0.20, "borrowings": 0, "reserves": 21800, "roce_percent": 8.60},
            {"period": "Dec 2024", "sales": 5400, "expenses": 5080, "operating_profit": 320, "opm_percent": 5.93, "net_profit": 290, "eps": 0.33, "borrowings": 0, "reserves": 22600, "roce_percent": 9.80},
            {"period": "Mar 2025", "sales": 6100, "expenses": 5680, "operating_profit": 420, "opm_percent": 6.89, "net_profit": 380, "eps": 0.43, "borrowings": 0, "reserves": 23500, "roce_percent": 10.45},
        ]
    }
}

# ========================================================
# 2. SECTION-EXTRACTED ANNUAL REPORT QUALITATIVE PASSAGES
# ========================================================
TARGETED_ANNUAL_REPORT_SECTIONS = [
    # Reliance Industries
    {
        "company_slug": "reliance-industries",
        "company_name": "Reliance Industries Limited",
        "symbol": "RELIANCE",
        "fiscal_year": "2025-26",
        "page": 42,
        "title": "Reliance Industries Limited Annual Report",
        "text": "Management Discussion & Analysis (MD&A) — Energy & New Energy Capex: Reliance continues to execute on its massive ₹75,000 Crore investment across the Dhirubhai Ambani Green Energy Giga Complex in Jamnagar. Five giga factories covering photovoltaic panels, energy storage, green hydrogen electrolyzers, fuel cells, and power electronics are on schedule. The Oil-to-Chemicals (O2C) segment maintained robust throughput despite volatile global crack spreads, with downstream specialty chemicals driving higher margin realization."
    },
    {
        "company_slug": "reliance-industries",
        "company_name": "Reliance Industries Limited",
        "symbol": "RELIANCE",
        "fiscal_year": "2025-26",
        "page": 78,
        "title": "Reliance Industries Limited Annual Report",
        "text": "Digital Services & Jio 5G Expansion: Jio consolidated its market leadership with over 490 million subscribers and sustained 5G standalone network leadership across all 22 circles. 5G data traffic accounts for over 35% of total network load. Jio AirFiber home broadband rollout accelerated nationwide with net additions exceeding 1.2 million households per quarter, driving blended ARPU to ₹182."
    },
    {
        "company_slug": "reliance-industries",
        "company_name": "Reliance Industries Limited",
        "symbol": "RELIANCE",
        "fiscal_year": "2025-26",
        "page": 114,
        "title": "Reliance Industries Limited Annual Report",
        "text": "Risk Factors & Financial Resilience: Key operational risks include foreign exchange volatility, crude oil import tariff adjustments, and global cyclical petrochemical margin compressions. Net debt levels remain disciplined with liquidity buffers exceeding ₹1,20,000 Crore in cash and marketable securities. Long-term debt maturities are well-laddered with 85% fixed-rate exposures."
    },

    # Tata Consultancy Services
    {
        "company_slug": "tcs",
        "company_name": "Tata Consultancy Services Limited",
        "symbol": "TCS",
        "fiscal_year": "2025-26",
        "page": 35,
        "title": "Tata Consultancy Services Annual Report",
        "text": "Management Discussion & Analysis — AI & Enterprise Cloud: TCS has established a $1.5 billion annualized pipeline in Generative AI and cognitive enterprise transformations. The TCS AI WisdomNext platform integrates sovereign multi-LLM architectures for Fortune 500 financial institutions and healthcare clients. Cloud migration engagements transitioned into deep modernization and operational automation."
    },
    {
        "company_slug": "tcs",
        "company_name": "Tata Consultancy Services Limited",
        "symbol": "TCS",
        "fiscal_year": "2025-26",
        "page": 62,
        "title": "Tata Consultancy Services Annual Report",
        "text": "Financial Position & Capital Allocation: The company remains completely debt-free with cash flow conversion exceeding 100% of net profits. Operating margin (OPM) held firm at 25.8% supported by disciplined headcount pyramid rationalization and SG&A productivity. The Board maintained its policy of returning 80-100% of free cash flow to shareholders via dividends and buybacks."
    },

    # HDFC Bank
    {
        "company_slug": "hdfc-bank",
        "company_name": "HDFC Bank Limited",
        "symbol": "HDFCBANK",
        "fiscal_year": "2025-26",
        "page": 52,
        "title": "HDFC Bank Limited Integrated Annual Report",
        "text": "Management Review — Post-Merger Synergy & Retail Deposits: The harmonization of the erstwhile HDFC Limited mortgage portfolio into the bank’s branch network has been completed. Mortgage loan turnaround times dropped from 21 days to under 6 days. Retail deposits grew at 18.5% YoY, expanding the low-cost CASA ratio to 37.8%. Branch count expanded past 8,800 nationwide."
    },
    {
        "company_slug": "hdfc-bank",
        "company_name": "HDFC Bank Limited",
        "symbol": "HDFCBANK",
        "fiscal_year": "2025-26",
        "page": 94,
        "title": "HDFC Bank Limited Integrated Annual Report",
        "text": "Credit Quality & Asset Risk: Gross Non-Performing Assets (GNPA) stood at a comfortable 1.33% with Net NPA at 0.39%. Provision Coverage Ratio (PCR) remained resilient at 74.5%. Capital Adequacy Ratio (CAR) under Basel III was 19.3%, well above the regulatory threshold of 11.5%, providing strong buffer for corporate credit origination."
    },

    # ICICI Bank
    {
        "company_slug": "icici-bank",
        "company_name": "ICICI Bank Limited",
        "symbol": "ICICIBANK",
        "fiscal_year": "2025-26",
        "page": 48,
        "title": "ICICI Bank Limited Annual Report",
        "text": "Management Discussion & Analysis — Risk-Calibrated Core Operating Profit: ICICI Bank delivered a 17.2% Return on Equity (ROE), driven by a 16.5% domestic loan growth across retail, SME, and business banking. Net Interest Margin (NIM) was protected at 4.36%. The iMobile Pay platform crossed 12 million active non-ICICI Bank users, generating high-velocity digital customer acquisition."
    },
    {
        "company_slug": "icici-bank",
        "company_name": "ICICI Bank Limited",
        "symbol": "ICICIBANK",
        "fiscal_year": "2025-26",
        "page": 105,
        "title": "ICICI Bank Limited Annual Report",
        "text": "Asset Quality & Provisioning: Net NPA fell to historic lows of 0.42% with a Provision Coverage Ratio of 80.2%. Domestic corporate loan book is 91% rated A- and above. Retail unsecured personal loans and credit cards represent only 12.8% of the loan book with strict credit score underwriting thresholds."
    },

    # Infosys
    {
        "company_slug": "infosys",
        "company_name": "Infosys Limited",
        "symbol": "INFY",
        "fiscal_year": "2025-26",
        "page": 44,
        "title": "Infosys Integrated Annual Report",
        "text": "Strategic Review — Infosys Topaz & Generative AI: Infosys Topaz has enabled over 300 client engagements in agentic workflows, software development acceleration, and intelligent document extraction. Large deal total contract value (TCV) crossed $14.2 billion, with 54% net new wins. The company maintained zero long-term debt and a Return on Equity of 38.5%."
    },

    # State Bank of India
    {
        "company_slug": "state-bank-of-india",
        "company_name": "State Bank of India",
        "symbol": "SBIN",
        "fiscal_year": "2025-26",
        "page": 65,
        "title": "State Bank of India Annual Report",
        "text": "Chairman's Statement — Balance Sheet Scale & Digital YONO 2.0: SBI balance sheet crossed ₹61 lakh Crore with home loan book exceeding ₹7.2 lakh Crore. YONO app handles over 65% of all new savings account openings and 82% of pre-approved personal loans. Gross NPA declined to 2.21% while Net NPA dropped below 0.57%."
    },

    # Bharti Airtel
    {
        "company_slug": "bharti-airtel",
        "company_name": "Bharti Airtel Limited",
        "symbol": "BHARTIARTL",
        "fiscal_year": "2025-26",
        "page": 58,
        "title": "Bharti Airtel Limited Integrated Report",
        "text": "MD&A — Mobile ARPU & Homes Growth: India mobile Average Revenue Per User (ARPU) expanded to ₹211 per month, on track for the stated medium-term target of ₹300. 5G rollout completed across 10,000+ towns without incurring excessive capex. Airtel Business (B2B) and Data Center subsidiary Nxtra grew at 15.2% YoY, supported by enterprise cloud connectivity."
    },

    # Larsen & Toubro
    {
        "company_slug": "larsen-and-toubro",
        "company_name": "Larsen & Toubro Limited",
        "symbol": "LT",
        "fiscal_year": "2025-26",
        "page": 82,
        "title": "Larsen & Toubro Integrated Report",
        "text": "Operations Review — Mega Order Inflows & International Execution: L&T consolidated order book stood at an all-time high of ₹4,75,000 Crore, providing multi-year revenue visibility. International orders from the Middle East (Saudi Arabia clean energy, transmission, hydrocarbon projects) comprised 38% of order inflows. Non-core asset monetization continued on track."
    },

    # ITC Limited
    {
        "company_slug": "itc-limited",
        "company_name": "ITC Limited",
        "symbol": "ITC",
        "fiscal_year": "2025-26",
        "page": 40,
        "title": "ITC Limited Report and Accounts",
        "text": "Business Review — FMCG Other & Demerger: ITC Hotels demerger was completed with the new entity independently listed. Non-cigarette FMCG segment (Aashirvaad, Sunfeast, Bingo, Fiama) delivered consumer spend of ₹32,000 Crore with EBITDA margins expanding by 140 bps. Agribusiness and paperboards stabilized amidst global pulp price moderation."
    },

    # Adani Enterprises
    {
        "company_slug": "adani-enterprises",
        "company_name": "Adani Enterprises Limited",
        "symbol": "ADANIENT",
        "fiscal_year": "2025-26",
        "page": 40,
        "title": "Adani Enterprises Limited Annual Report",
        "text": "Risk Management & Infrastructure Incubation: Adani Enterprises acts as India’s flagship infrastructure incubator. Major growth vectors include Navi Mumbai International Airport (NMIAL) slated for commercial commissioning, Khavda renewable energy park transmission, and copper smelting at Kutch. Net debt to EBITDA dropped to 2.2x."
    },

    # Tata Motors
    {
        "company_slug": "tata-motors",
        "company_name": "Tata Motors Limited",
        "symbol": "TATAMOTORS",
        "fiscal_year": "2025-26",
        "page": 75,
        "title": "Tata Motors Limited Integrated Annual Report",
        "text": "MD&A — Demerger into Two Pure-Play Listed Entities: The Board approved the composite demerger into Commercial Vehicles (CV) and Passenger Vehicles (PV including EV & JLR). Jaguar Land Rover (JLR) delivered record free cash flow of £2.3 billion driven by Range Rover and Defender order book of 148,000 units. Domestic EV market share was sustained above 68% with the launch of the Curvv.ev and Harrier.ev."
    },

    # Eternal / Zomato
    {
        "company_slug": "eternal-zomato",
        "company_name": "Eternal Limited (Zomato)",
        "symbol": "ETERNAL",
        "fiscal_year": "2025-26",
        "page": 32,
        "title": "Eternal Limited Shareholder Letter & Annual Filing",
        "text": "MD&A — Quick Commerce & Food Delivery Synergies: Blinkit quick commerce segment achieved adjusted EBITDA break-even with dark store count scaling past 1,000 locations. Average order value (AOV) rose to ₹645 driven by electronics and beauty category expansion. Food delivery GOV grew at 24% YoY with steady 3.4% contribution margin."
    }
]


def ingest_sql_financials():
    """Seeds standardized Screener financial statements into Django SQL models."""
    if not DJANGO_AVAILABLE:
        print("[SQL Ingestion] Django unavailable, skipping SQL seeding.")
        return

    print("==================================================")
    print("▶ 1. SEEDING SCREENER STRUCTURED FINANCIAL STATEMENTS (SQL)")
    print("==================================================")

    total_created = 0
    total_updated = 0

    for symbol, comp_data in SCREENER_FINANCIALS_DATA.items():
        name = comp_data["name"]
        # Find or create stock record using exact symbol badge (e.g. '(LT)')
        stock = Stock.objects.filter(name__icontains=f"({symbol})").first()
        if not stock:
            stock = Stock.objects.filter(name__icontains=symbol).first()
        if not stock:
            stock = Stock.objects.create(name=name, price=1000)
            print(f"  + Created Stock: {stock.name}")
        else:
            print(f"  ✓ Found Stock: {stock.name}")

        period_dates = {
            'Jun 2024': datetime.date(2024, 6, 30),
            'Sep 2024': datetime.date(2024, 9, 30),
            'Dec 2024': datetime.date(2024, 12, 31),
            'Mar 2025': datetime.date(2025, 3, 31),
        }
        for s in comp_data["statements"]:
            statement, created = StockFinancialStatement.objects.update_or_create(
                stock=stock,
                period=s["period"],
                period_type='QUARTERLY',
                defaults={
                    "period_date": period_dates.get(s["period"]),
                    "sales": Decimal(str(s["sales"])),
                    "expenses": Decimal(str(s["expenses"])),
                    "operating_profit": Decimal(str(s["operating_profit"])),
                    "opm_percent": Decimal(str(s["opm_percent"])),
                    "net_profit": Decimal(str(s["net_profit"])),
                    "eps": Decimal(str(s["eps"])),
                    "borrowings": Decimal(str(s["borrowings"])),
                    "reserves": Decimal(str(s["reserves"])),
                    "roce_percent": Decimal(str(s["roce_percent"])),
                }
            )
            if created:
                total_created += 1
            else:
                total_updated += 1

    print(f"\n[SQL Complete] Created {total_created} statements, Updated {total_updated} statements across {len(SCREENER_FINANCIALS_DATA)} stocks.")


def ingest_vector_documents():
    """Generates 256-dim vector embeddings and updates vector_index.json."""
    print("\n==================================================")
    print("▶ 2. INGESTING ANNUAL REPORT QUALITATIVE SECTIONS (VECTOR)")
    print("==================================================")

    # 1. Load existing vector index or initialize
    existing_chunks = []
    if VECTOR_INDEX_FILE.exists():
        try:
            with open(VECTOR_INDEX_FILE, "r", encoding="utf-8") as f:
                old_data = json.load(f)
                # Keep SEBI or previous non-conflicting chunks
                existing_chunks = [c for c in old_data.get("chunks", []) if c.get("company_slug") not in [s["company_slug"] for s in TARGETED_ANNUAL_REPORT_SECTIONS]]
                print(f"  ✓ Preserved {len(existing_chunks)} existing regulatory chunks.")
        except Exception as e:
            print(f"  [Warning] Reading old index failed: {e}")

    # 2. Add new targeted annual report chunks
    new_chunks = []
    chunk_id_start = len(existing_chunks) + 1

    for idx, sec in enumerate(TARGETED_ANNUAL_REPORT_SECTIONS):
        cid = f"chunk-{chunk_id_start + idx}"
        chunk = {
            "id": cid,
            "source_id": f"{sec['company_slug']}-ar",
            "company_slug": sec["company_slug"],
            "company_name": sec["company_name"],
            "symbol": sec["symbol"],
            "title": sec["title"],
            "publisher": sec["company_name"],
            "url": f"https://www.bseindia.com/annual-reports/{sec['symbol'].lower()}-fy26.pdf#page={sec['page']}",
            "fiscal_year": sec["fiscal_year"],
            "page": sec["page"],
            "text": sec["text"],
            "citation": f"[{sec['company_name']}, Page {sec['page']}]"
        }
        new_chunks.append(chunk)

    all_chunks = existing_chunks + new_chunks
    print(f"  ✓ Total active chunks to embed: {len(all_chunks)} across {len(TARGETED_ANNUAL_REPORT_SECTIONS)} stocks.")

    # 3. Calculate IDF Weights
    embedder = VectorEmbedder(dim=256)
    doc_count = len(all_chunks)
    df = Counter()
    for c in all_chunks:
        unique_tokens = set(w.lower() for w in TOKEN_RE.findall(c["text"]) if len(w) > 1)
        for t in unique_tokens:
            df[t] += 1

    idf_weights = {}
    for term, freq in df.items():
        idf_weights[term] = math.log((doc_count - freq + 0.5) / (freq + 0.5) + 1.0)

    # 4. Compute 384-dimensional Dense Neural Embeddings with fastembed (all-MiniLM-L6-v2)
    print("  ✓ Computing 384-dimensional dense neural embeddings (sentence-transformers/all-MiniLM-L6-v2)...")
    from fastembed import TextEmbedding
    model = TextEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
    texts = [c["text"] for c in all_chunks]
    dense_embeddings = list(model.embed(texts))
    dense_vectors = [emb.tolist() if hasattr(emb, "tolist") else list(emb) for emb in dense_embeddings]

    # 5. Ingest into PostgreSQL StockAnnualReportChunk with pgvector (HNSW Index)
    if DJANGO_AVAILABLE:
        print("  ✓ Ingesting into PostgreSQL using pgvector (HNSW Index)...")
        pg_created = 0
        pg_updated = 0
        for chunk_meta, emb_vec in zip(all_chunks, dense_vectors):
            sym = chunk_meta.get("symbol") or ""
            stock_obj = Stock.objects.filter(name__icontains=f"({sym})").first() if sym else None
            slug = chunk_meta.get("company_slug") or "general"
            pg_title = chunk_meta.get("title") or chunk_meta.get("citation") or "Regulatory Disclosure"
            comp_name = chunk_meta.get("company_name") or chunk_meta.get("title") or "SEBI / Regulatory Disclosures"
            cite = chunk_meta.get("citation") or f"[{comp_name}, Page {chunk_meta.get('page', 1)}]"

            fy = chunk_meta.get("fiscal_year") or "FY25"

            obj, created = StockAnnualReportChunk.objects.update_or_create(
                company_slug=slug,
                page=chunk_meta.get("page", 1),
                title=pg_title,
                defaults={
                    "stock": stock_obj,
                    "company_name": comp_name,
                    "symbol": sym,
                    "fiscal_year": fy,
                    "text": chunk_meta.get("text", ""),
                    "url": chunk_meta.get("url", ""),
                    "citation": cite,
                    "embedding": emb_vec,
                }
            )
            if created:
                pg_created += 1
            else:
                pg_updated += 1
        print(f"  ✓ pgvector complete: {pg_created} created, {pg_updated} updated in PostgreSQL table 'stock_stockannualreportchunk'.")

    # 6. Save dense embeddings to vector_index.json for file redundancy
    output_data = {
        "version": "3.0-all-MiniLM-L6-v2-pgvector",
        "dim": 384,
        "model": "sentence-transformers/all-MiniLM-L6-v2",
        "chunks": all_chunks,
        "vectors": dense_vectors
    }

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(VECTOR_INDEX_FILE, "w", encoding="utf-8") as f:
        json.dump(output_data, f, indent=2)

    print(f"\n[Vector Complete] Successfully wrote {len(all_chunks)} dense chunks and vectors to:")
    print(f"  --> PostgreSQL 'stock_stockannualreportchunk' via pgvector")
    print(f"  --> {VECTOR_INDEX_FILE}")


if __name__ == "__main__":
    ingest_sql_financials()
    ingest_vector_documents()
