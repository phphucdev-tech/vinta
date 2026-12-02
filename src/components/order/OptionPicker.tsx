"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatVnd } from "@/lib/money";

export interface OrderFormOption {
  key: string;
  kind: "tier" | "quantity" | "addon";
  label: string;
  help: string;
  unitPrice: number;
  included: number;
  minQty: number;
  maxQty: number;
  choices: { key: string; label: string; priceDelta: number }[];
}

interface OptionPickerProps {
  option: OrderFormOption;
  value: string | boolean | undefined;
  onChange: (key: string, value: string | boolean) => void;
}

const FIELD_PREFIX = "opt_";

function TierPicker({ option, value, onChange }: OptionPickerProps) {
  const t = useTranslations("order");
  const locale = useLocale();
  return (
    <fieldset className="field">
      <legend>{option.label}</legend>
      <div className="choice-grid">
        {option.choices.map((choice) => (
          <label key={choice.key} className="choice">
            <input
              type="radio"
              name={`${FIELD_PREFIX}${option.key}`}
              value={choice.key}
              checked={value === choice.key}
              onChange={() => onChange(option.key, choice.key)}
            />
            <span>{choice.label}</span>
            <span className="num">{choice.priceDelta > 0 ? formatVnd(choice.priceDelta, locale) : t("quoteExtra")}</span>
          </label>
        ))}
      </div>
      {option.help ? <p className="hint">{option.help}</p> : null}
    </fieldset>
  );
}

function QuantityPicker({ option, value, onChange }: OptionPickerProps) {
  const t = useTranslations("order");
  const locale = useLocale();
  const id = `field-${option.key}`;
  const priceHint = option.unitPrice > 0 ? t("perUnit", { price: formatVnd(option.unitPrice, locale) }) : t("quoteExtra");
  const includedHint = option.included > 0 ? `${t("included", { count: option.included })} · ` : "";
  return (
    <div className="field">
      <label htmlFor={id}>{option.label}</label>
      <input
        id={id}
        className="input input-qty"
        type="number"
        inputMode="numeric"
        name={`${FIELD_PREFIX}${option.key}`}
        min={option.minQty}
        max={option.maxQty > 0 ? option.maxQty : undefined}
        step={1}
        value={typeof value === "string" ? value : String(option.minQty)}
        onChange={(event) => onChange(option.key, event.target.value)}
      />
      <p className="hint">
        {includedHint}
        {priceHint}
        {option.help ? ` · ${option.help}` : ""}
      </p>
    </div>
  );
}

function AddonPicker({ option, value, onChange }: OptionPickerProps) {
  const t = useTranslations("order");
  const locale = useLocale();
  return (
    <label className="choice">
      <input
        type="checkbox"
        name={`${FIELD_PREFIX}${option.key}`}
        value="true"
        checked={value === true}
        onChange={(event) => onChange(option.key, event.target.checked)}
      />
      <span>{option.label}</span>
      <span className="num">{option.unitPrice > 0 ? t("addonPrice", { price: formatVnd(option.unitPrice, locale) }) : t("quoteExtra")}</span>
    </label>
  );
}

export function OptionPicker(props: OptionPickerProps) {
  const { option } = props;
  if (option.kind === "tier") return <TierPicker {...props} />;
  if (option.kind === "quantity") return <QuantityPicker {...props} />;
  return <AddonPicker {...props} />;
}
