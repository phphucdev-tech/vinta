import { describe, expect, it } from "vitest";
import { generateOrderCode, generatePayosOrderCode, isOrderCode, normalizeOrderCode } from "@/lib/order-code";

describe("generateOrderCode", () => {
  it("formats VT-YYMMDD-XXXX using Vietnam time", () => {
    // 2026-12-01 18:30 UTC is already 2 Dec in Ho Chi Minh City.
    const code = generateOrderCode(new Date("2026-12-01T18:30:00Z"), () => 0);
    expect(code).toBe("VT-261202-2222");
  });

  it("only uses unambiguous characters", () => {
    for (let i = 0; i < 200; i += 1) {
      const code = generateOrderCode();
      expect(isOrderCode(code)).toBe(true);
      expect(code.slice(10)).not.toMatch(/[01OI]/);
    }
  });

  it("normalizes user input before matching", () => {
    expect(normalizeOrderCode(" vt-261202-ab3k ")).toBe("VT-261202-AB3K");
    expect(isOrderCode("VT-261202-AB1K")).toBe(false);
  });
});

describe("generatePayosOrderCode", () => {
  it("produces a safe positive integer that grows with time", () => {
    const first = generatePayosOrderCode(1_764_633_600_000, () => 999);
    const later = generatePayosOrderCode(1_764_633_601_000, () => 0);
    expect(Number.isSafeInteger(first)).toBe(true);
    expect(later).toBeGreaterThan(first);
  });
});
