import os
import django
from datetime import date
from decimal import Decimal

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'back.settings')
django.setup()

from stock.models import Stock, StockFinancialStatement


def seed():
    # 1. Ensure Stocks exist
    reliance, _ = Stock.objects.get_or_create(
        name="Reliance Industries (RELIANCE)",
        defaults={"price": 2950, "market_cap": "19.9T"}
    )
    hdfc, _ = Stock.objects.get_or_create(
        name="HDFC Bank (HDFCBANK)",
        defaults={"price": 1510, "market_cap": "11.5T"}
    )
    adani, _ = Stock.objects.get_or_create(
        name="Adani Enterprises (ADANIENT)",
        defaults={"price": 2840, "market_cap": "3.24T"}
    )
    tcs, _ = Stock.objects.get_or_create(
        name="Tata Consultancy (TCS)",
        defaults={"price": 3820, "market_cap": "13.8T"}
    )

    data = [
        # RELIANCE Quarterly
        {
            "stock": reliance, "period_type": "QUARTERLY", "period": "Jun 2024", "period_date": date(2024, 6, 30),
            "sales": Decimal("231784"), "expenses": Decimal("193019"), "operating_profit": Decimal("38765"),
            "opm_percent": Decimal("16.72"), "other_income": Decimal("3840"), "interest": Decimal("5910"),
            "depreciation": Decimal("12430"), "profit_before_tax": Decimal("24265"), "tax_percent": Decimal("28.1"),
            "net_profit": Decimal("17445"), "eps": Decimal("25.79"), "roce_percent": Decimal("9.8"),
            "borrowings": Decimal("324500"), "reserves": Decimal("720400")
        },
        {
            "stock": reliance, "period_type": "QUARTERLY", "period": "Sep 2024", "period_date": date(2024, 9, 30),
            "sales": Decimal("235481"), "expenses": Decimal("196423"), "operating_profit": Decimal("39058"),
            "opm_percent": Decimal("16.59"), "other_income": Decimal("4120"), "interest": Decimal("6050"),
            "depreciation": Decimal("12890"), "profit_before_tax": Decimal("24238"), "tax_percent": Decimal("20.2"),
            "net_profit": Decimal("19323"), "eps": Decimal("28.56"), "roce_percent": Decimal("9.8"),
            "borrowings": Decimal("322100"), "reserves": Decimal("735000")
        },
        {
            "stock": reliance, "period_type": "QUARTERLY", "period": "Dec 2024", "period_date": date(2024, 12, 31),
            "sales": Decimal("243150"), "expenses": Decimal("202494"), "operating_profit": Decimal("40656"),
            "opm_percent": Decimal("16.72"), "other_income": Decimal("4350"), "interest": Decimal("6120"),
            "depreciation": Decimal("13200"), "profit_before_tax": Decimal("25686"), "tax_percent": Decimal("22.7"),
            "net_profit": Decimal("19850"), "eps": Decimal("29.34"), "roce_percent": Decimal("10.1"),
            "borrowings": Decimal("319400"), "reserves": Decimal("751000")
        },
        {
            "stock": reliance, "period_type": "QUARTERLY", "period": "Mar 2025", "period_date": date(2025, 3, 31),
            "sales": Decimal("251320"), "expenses": Decimal("208810"), "operating_profit": Decimal("42510"),
            "opm_percent": Decimal("16.92"), "other_income": Decimal("4600"), "interest": Decimal("6250"),
            "depreciation": Decimal("13550"), "profit_before_tax": Decimal("27310"), "tax_percent": Decimal("22.2"),
            "net_profit": Decimal("21240"), "eps": Decimal("31.40"), "roce_percent": Decimal("10.4"),
            "borrowings": Decimal("315000"), "reserves": Decimal("770000")
        },
        # RELIANCE Annual
        {
            "stock": reliance, "period_type": "ANNUAL", "period": "FY2025", "period_date": date(2025, 3, 31),
            "sales": Decimal("961735"), "expenses": Decimal("800746"), "operating_profit": Decimal("160989"),
            "opm_percent": Decimal("16.74"), "other_income": Decimal("16910"), "interest": Decimal("24330"),
            "depreciation": Decimal("52070"), "profit_before_tax": Decimal("101499"), "tax_percent": Decimal("23.2"),
            "net_profit": Decimal("77858"), "eps": Decimal("115.09"), "roce_percent": Decimal("10.2"),
            "roe_percent": Decimal("11.5"), "borrowings": Decimal("315000"), "reserves": Decimal("770000")
        },

        # HDFC BANK Quarterly
        {
            "stock": hdfc, "period_type": "QUARTERLY", "period": "Jun 2024", "period_date": date(2024, 6, 30),
            "sales": Decimal("73420"), "expenses": Decimal("49580"), "operating_profit": Decimal("23840"),
            "opm_percent": Decimal("32.47"), "other_income": Decimal("11200"), "interest": Decimal("3410"),
            "depreciation": Decimal("1420"), "profit_before_tax": Decimal("30210"), "tax_percent": Decimal("46.4"),
            "net_profit": Decimal("16175"), "eps": Decimal("21.28"), "roce_percent": Decimal("16.4"),
            "borrowings": Decimal("720000"), "reserves": Decimal("410000")
        },
        {
            "stock": hdfc, "period_type": "QUARTERLY", "period": "Sep 2024", "period_date": date(2024, 9, 30),
            "sales": Decimal("76850"), "expenses": Decimal("51890"), "operating_profit": Decimal("24960"),
            "opm_percent": Decimal("32.48"), "other_income": Decimal("11850"), "interest": Decimal("3520"),
            "depreciation": Decimal("1460"), "profit_before_tax": Decimal("31830"), "tax_percent": Decimal("47.1"),
            "net_profit": Decimal("16821"), "eps": Decimal("22.13"), "roce_percent": Decimal("16.5"),
            "borrowings": Decimal("718000"), "reserves": Decimal("425000")
        },
        {
            "stock": hdfc, "period_type": "QUARTERLY", "period": "Dec 2024", "period_date": date(2024, 12, 31),
            "sales": Decimal("81200"), "expenses": Decimal("54750"), "operating_profit": Decimal("26450"),
            "opm_percent": Decimal("32.57"), "other_income": Decimal("12400"), "interest": Decimal("3600"),
            "depreciation": Decimal("1510"), "profit_before_tax": Decimal("33740"), "tax_percent": Decimal("47.4"),
            "net_profit": Decimal("17720"), "eps": Decimal("23.31"), "roce_percent": Decimal("16.8"),
            "borrowings": Decimal("715000"), "reserves": Decimal("441000")
        },
        {
            "stock": hdfc, "period_type": "QUARTERLY", "period": "Mar 2025", "period_date": date(2025, 3, 31),
            "sales": Decimal("85900"), "expenses": Decimal("57790"), "operating_profit": Decimal("28110"),
            "opm_percent": Decimal("32.72"), "other_income": Decimal("13100"), "interest": Decimal("3720"),
            "depreciation": Decimal("1580"), "profit_before_tax": Decimal("35910"), "tax_percent": Decimal("47.3"),
            "net_profit": Decimal("18900"), "eps": Decimal("24.86"), "roce_percent": Decimal("17.1"),
            "borrowings": Decimal("712000"), "reserves": Decimal("458000")
        },

        # ADANI ENTERPRISES Quarterly
        {
            "stock": adani, "period_type": "QUARTERLY", "period": "Jun 2024", "period_date": date(2024, 6, 30),
            "sales": Decimal("25472"), "expenses": Decimal("21172"), "operating_profit": Decimal("4300"),
            "opm_percent": Decimal("16.88"), "other_income": Decimal("580"), "interest": Decimal("1420"),
            "depreciation": Decimal("1180"), "profit_before_tax": Decimal("2280"), "tax_percent": Decimal("36.0"),
            "net_profit": Decimal("1458"), "eps": Decimal("12.79"), "roce_percent": Decimal("11.2"),
            "borrowings": Decimal("59800"), "reserves": Decimal("38500")
        },
        {
            "stock": adani, "period_type": "QUARTERLY", "period": "Sep 2024", "period_date": date(2024, 9, 30),
            "sales": Decimal("22608"), "expenses": Decimal("18254"), "operating_profit": Decimal("4354"),
            "opm_percent": Decimal("19.26"), "other_income": Decimal("640"), "interest": Decimal("1460"),
            "depreciation": Decimal("1210"), "profit_before_tax": Decimal("2324"), "tax_percent": Decimal("25.0"),
            "net_profit": Decimal("1741"), "eps": Decimal("15.27"), "roce_percent": Decimal("11.5"),
            "borrowings": Decimal("59200"), "reserves": Decimal("40100")
        },
        {
            "stock": adani, "period_type": "QUARTERLY", "period": "Dec 2024", "period_date": date(2024, 12, 31),
            "sales": Decimal("28340"), "expenses": Decimal("23220"), "operating_profit": Decimal("5120"),
            "opm_percent": Decimal("18.06"), "other_income": Decimal("710"), "interest": Decimal("1510"),
            "depreciation": Decimal("1260"), "profit_before_tax": Decimal("3060"), "tax_percent": Decimal("29.7"),
            "net_profit": Decimal("2150"), "eps": Decimal("18.86"), "roce_percent": Decimal("12.1"),
            "borrowings": Decimal("58900"), "reserves": Decimal("42100")
        },
        {
            "stock": adani, "period_type": "QUARTERLY", "period": "Mar 2025", "period_date": date(2025, 3, 31),
            "sales": Decimal("31500"), "expenses": Decimal("25610"), "operating_profit": Decimal("5890"),
            "opm_percent": Decimal("18.70"), "other_income": Decimal("780"), "interest": Decimal("1550"),
            "depreciation": Decimal("1310"), "profit_before_tax": Decimal("3810"), "tax_percent": Decimal("29.6"),
            "net_profit": Decimal("2680"), "eps": Decimal("23.51"), "roce_percent": Decimal("12.6"),
            "borrowings": Decimal("58400"), "reserves": Decimal("44500")
        },
    ]

    for item in data:
        StockFinancialStatement.objects.update_or_create(
            stock=item["stock"],
            period_type=item["period_type"],
            period=item["period"],
            defaults=item
        )
    print(f"Successfully seeded {len(data)} Screener financial records across {len(set(d['stock'] for d in data))} stocks!")


if __name__ == '__main__':
    seed()
