from main import company
from stress import (
    break_even,
    sensitivity_analysis,
    failure_thresholds,
    optimize_workforce
)


def main():
    print("=" * 65)
    print("AFTERBRANCH - DECISION STRESS TESTING")
    print("Version 0.4")
    print("=" * 65)

    print("\n--- BREAK-EVEN ANALYSIS ---")

    results = break_even(company)

    for key, value in results.items():
        print(f"{key}: {value}")

    print("\n--- FAILURE THRESHOLDS ---")

    thresholds = failure_thresholds(company)

    for key, value in thresholds.items():
        if value is None:
            print(f"{key}: Unavailable")
        elif isinstance(value, float):
            print(f"{key}: {value:,.2f}")
        else:
            print(f"{key}: {value:,}")

    print("\n--- TOP 10 SENSITIVITY RESULTS ---")

    for result in sensitivity_analysis(company)[:10]:
        print(
            f"{result['variable']:<22}"
            f"{result['change_percent']:>+6.0f}%"
            f"  Profit: ${result['profit']:>10,.2f}"
            f"  Change: ${result['profit_change']:>+10,.2f}"
        )

    print("\n--- WORKFORCE OPTIMIZATION ---")

    for result in optimize_workforce(company)[:5]:
        print(
            f"Employees: {result['employees']:<3}"
            f"  Profit: ${result['profit']:>10,.2f}"
            f"  Production: {result['production']:,}"
        )


if __name__ == "__main__":
    main()