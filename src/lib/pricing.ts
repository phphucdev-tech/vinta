/**
 * Price estimation shared by the order form (client preview) and the server (authoritative total).
 * All amounts are integer VND.
 */

export type PricingOptionKind = "tier" | "quantity" | "addon";

export interface PricingChoice {
  key: string;
  priceDelta: number;
}

export interface PricingOption {
  key: string;
  kind: PricingOptionKind;
  unitPrice: number;
  included: number;
  minQty: number;
  maxQty: number;
  choices: readonly PricingChoice[];
}

export interface PricingService {
  basePrice: number | null;
  depositPercent: number | null;
  requiresFullPayment: boolean;
  options: readonly PricingOption[];
}

export type SelectionValue = string | number | boolean;
export type Selection = Readonly<Record<string, SelectionValue | undefined>>;

export interface PriceLine {
  optionKey: string;
  value: SelectionValue;
  amount: number;
}

export type EstimateResult =
  | { ok: true; quoteOnly: boolean; total: number | null; lines: PriceLine[] }
  | { ok: false; error: string; optionKey: string };

const DEPOSIT_ROUNDING_STEP = 1000;
export const DEFAULT_DEPOSIT_PERCENT = 30;

function priceTier(option: PricingOption, raw: SelectionValue | undefined): PriceLine | string {
  const choiceKey = typeof raw === "string" && raw !== "" ? raw : option.choices[0]?.key;
  const choice = option.choices.find((c) => c.key === choiceKey);
  if (!choice) return "invalid_choice";
  return { optionKey: option.key, value: choice.key, amount: choice.priceDelta };
}

function priceQuantity(option: PricingOption, raw: SelectionValue | undefined): PriceLine | string {
  const qty = raw === undefined || raw === "" ? option.minQty : Number(raw);
  if (!Number.isInteger(qty)) return "invalid_quantity";
  if (qty < option.minQty || (option.maxQty > 0 && qty > option.maxQty)) return "quantity_out_of_range";
  const billable = Math.max(0, qty - option.included);
  return { optionKey: option.key, value: qty, amount: billable * option.unitPrice };
}

function priceAddon(option: PricingOption, raw: SelectionValue | undefined): PriceLine {
  const isChecked = raw === true || raw === "true" || raw === "on" || raw === 1;
  return { optionKey: option.key, value: isChecked, amount: isChecked ? option.unitPrice : 0 };
}

function priceOption(option: PricingOption, raw: SelectionValue | undefined): PriceLine | string {
  switch (option.kind) {
    case "tier":
      return priceTier(option, raw);
    case "quantity":
      return priceQuantity(option, raw);
    case "addon":
      return priceAddon(option, raw);
  }
}

/** Unknown selection keys are ignored; every known option resolves to a line (defaults applied). */
export function calculateEstimate(service: PricingService, selection: Selection): EstimateResult {
  const lines: PriceLine[] = [];
  for (const option of service.options) {
    const priced = priceOption(option, selection[option.key]);
    if (typeof priced === "string") return { ok: false, error: priced, optionKey: option.key };
    lines.push(priced);
  }
  if (service.basePrice === null) return { ok: true, quoteOnly: true, total: null, lines };
  const total = lines.reduce((sum, line) => sum + line.amount, service.basePrice);
  return { ok: true, quoteOnly: false, total, lines };
}

export function resolveDepositPercent(
  service: Pick<PricingService, "depositPercent" | "requiresFullPayment">,
  defaultPercent: number = DEFAULT_DEPOSIT_PERCENT,
): number {
  if (service.requiresFullPayment) return 100;
  return service.depositPercent ?? defaultPercent;
}

/** Rounded up to the nearest 1,000đ so the customer never underpays the stated percent. */
export function calculateDeposit(total: number, percent: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  if (percent <= 0) return 0;
  if (percent >= 100) return total;
  const raw = (total * percent) / 100;
  return Math.min(total, Math.ceil(raw / DEPOSIT_ROUNDING_STEP) * DEPOSIT_ROUNDING_STEP);
}

/** Remaining amount after a final quote; never negative. */
export function calculateBalance(quotedPrice: number, paidAmount: number): number {
  return Math.max(0, quotedPrice - paidAmount);
}
