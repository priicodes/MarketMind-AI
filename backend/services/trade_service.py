"""Import/export analytics from user-provided trade records."""

from collections import defaultdict


def analyze_trade_records(records):
    if not records:
        raise ValueError("No trade records provided.")

    total_imports = 0.0
    total_exports = 0.0

    country_summary = defaultdict(
        lambda: {"imports": 0.0, "exports": 0.0}
    )

    commodity_summary = defaultdict(
        lambda: {"imports": 0.0, "exports": 0.0}
    )

    for record in records:
        flow = str(record.get("flow", "")).strip().lower()
        country = str(record.get("country", "Unknown")).strip()
        commodity = str(record.get("commodity", "Unknown")).strip()

        try:
            value = float(record.get("value", 0))
        except (TypeError, ValueError):
            continue

        if value < 0:
            continue

        if flow not in ("import", "export"):
            continue

        if flow == "import":
            total_imports += value
            country_summary[country]["imports"] += value
            commodity_summary[commodity]["imports"] += value

        else:
            total_exports += value
            country_summary[country]["exports"] += value
            commodity_summary[commodity]["exports"] += value

    if total_imports == 0 and total_exports == 0:
        raise ValueError("No valid import/export values were found.")

    countries = []

    for country, values in country_summary.items():
        countries.append({
            "country": country,
            "imports": round(values["imports"], 2),
            "exports": round(values["exports"], 2),
            "trade_balance": round(
                values["exports"] - values["imports"], 2
            )
        })

    commodities = []

    for commodity, values in commodity_summary.items():
        commodities.append({
            "commodity": commodity,
            "imports": round(values["imports"], 2),
            "exports": round(values["exports"], 2),
            "total_trade": round(
                values["imports"] + values["exports"], 2
            )
        })

    countries.sort(
        key=lambda x: x["imports"] + x["exports"],
        reverse=True
    )

    commodities.sort(
        key=lambda x: x["total_trade"],
        reverse=True
    )

    return {
        "total_imports": round(total_imports, 2),
        "total_exports": round(total_exports, 2),
        "trade_balance": round(
            total_exports - total_imports, 2
        ),
        "total_records": len(records),
        "countries": countries,
        "commodities": commodities,
        "data_status": "USER_PROVIDED",
        "note": "Analysis is based on the trade records supplied by the user."
    }