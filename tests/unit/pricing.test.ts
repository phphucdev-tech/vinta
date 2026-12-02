import { describe, expect, it } from "vitest";
import { calculateBalance, calculateDeposit, calculateEstimate, resolveDepositPercent, type PricingService } from "@/lib/pricing";

const website: PricingService = {
  basePrice: 3_080_000,
  depositPercent: null,
  requiresFullPayment: false,
  options: [
    {
      key: "type",
      kind: "tier",
      unitPrice: 0,
      included: 0,
      minQty: 0,
      maxQty: 0,
      choices: [
        { key: "landing", priceDelta: 0 },
        { key: "company", priceDelta: 2_410_000 },
      ],
    },
    { key: "pages", kind: "quantity", unitPrice: 500_000, included: 5, minQty: 1, maxQty: 30, choices: [] },
    { key: "seo", kind: "addon", unitPrice: 1_000_000, included: 0, minQty: 0, maxQty: 0, choices: [] },
  ],
};

describe("calculateEstimate", () => {
  it("uses defaults when nothing is selected", () => {
    const result = calculateEstimate(website, {});
    expect(result).toMatchObject({ ok: true, quoteOnly: false, total: 3_080_000 });
  });

  it("adds tier delta, billable quantity above included, and checked add-ons", () => {
    const result = calculateEstimate(website, { type: "company", pages: 8, seo: "on" });
    expect(result.ok && result.total).toBe(3_080_000 + 2_410_000 + 3 * 500_000 + 1_000_000);
  });

  it("rejects an unknown tier choice", () => {
    expect(calculateEstimate(website, { type: "castle" })).toEqual({ ok: false, error: "invalid_choice", optionKey: "type" });
  });

  it("rejects quantities outside the allowed range", () => {
    expect(calculateEstimate(website, { pages: 31 })).toMatchObject({ ok: false, error: "quantity_out_of_range" });
    expect(calculateEstimate(website, { pages: 2.5 })).toMatchObject({ ok: false, error: "invalid_quantity" });
  });

  it("returns quote-only when the service has no base price", () => {
    const result = calculateEstimate({ ...website, basePrice: null }, { type: "company" });
    expect(result).toMatchObject({ ok: true, quoteOnly: true, total: null });
  });

  it("ignores selection keys that are not options", () => {
    expect(calculateEstimate(website, { injected: 999_999 })).toMatchObject({ ok: true, total: 3_080_000 });
  });
});

describe("deposit", () => {
  it("rounds 30% up to the nearest 1,000đ", () => {
    expect(calculateDeposit(3_080_000, 30)).toBe(924_000);
    expect(calculateDeposit(5_490_001, 30)).toBe(1_648_000);
  });

  it("charges the full amount at 100% and nothing for zero totals", () => {
    expect(calculateDeposit(495_000, 100)).toBe(495_000);
    expect(calculateDeposit(0, 30)).toBe(0);
  });

  it("forces 100% for infrastructure items and falls back to the site default", () => {
    expect(resolveDepositPercent({ depositPercent: 30, requiresFullPayment: true })).toBe(100);
    expect(resolveDepositPercent({ depositPercent: null, requiresFullPayment: false }, 40)).toBe(40);
    expect(resolveDepositPercent({ depositPercent: 50, requiresFullPayment: false }, 40)).toBe(50);
  });

  it("never returns a negative balance", () => {
    expect(calculateBalance(10_000_000, 3_000_000)).toBe(7_000_000);
    expect(calculateBalance(1_000_000, 3_000_000)).toBe(0);
  });
});
