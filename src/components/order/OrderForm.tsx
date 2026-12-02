"use client";

import { useActionState, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { placeOrderAction } from "@/app/actions/order";
import { Link } from "@/i18n/navigation";
import { IDLE_STATE } from "@/lib/action-state";
import { formatVnd } from "@/lib/money";
import { calculateDeposit, calculateEstimate, type PricingService, type Selection } from "@/lib/pricing";
import { Field, Honeypot } from "@/components/forms/Field";
import { OptionPicker, type OrderFormOption } from "./OptionPicker";
import { OrderSummary } from "./OrderSummary";

export interface OrderFormService {
  slug: string;
  name: string;
  unit: string;
  basePrice: number | null;
  depositPercent: number;
  requiresFullPayment: boolean;
  options: OrderFormOption[];
}

interface OrderFormProps {
  service: OrderFormService;
  prefill: { name: string; email: string; phone: string };
}

type SelectionState = Record<string, string | boolean>;

function initialSelection(options: OrderFormOption[]): SelectionState {
  return Object.fromEntries(
    options.map((option) => {
      if (option.kind === "tier") return [option.key, option.choices[0]?.key ?? ""];
      if (option.kind === "quantity") return [option.key, String(option.minQty)];
      return [option.key, false];
    }),
  );
}

function toPricing(service: OrderFormService): PricingService {
  return {
    basePrice: service.basePrice,
    depositPercent: service.depositPercent,
    requiresFullPayment: service.requiresFullPayment,
    options: service.options.map(({ key, kind, unitPrice, included, minQty, maxQty, choices }) => ({
      key,
      kind,
      unitPrice,
      included,
      minQty,
      maxQty,
      choices: choices.map((choice) => ({ key: choice.key, priceDelta: choice.priceDelta })),
    })),
  };
}

function CreatedNotice({ code }: { code: string }) {
  const t = useTranslations("order");
  const pt = useTranslations("payment");
  return (
    <div className="panel stack" role="status">
      <h2>{t("createdTitle")}</h2>
      <p className="eyebrow">{pt("orderCode")}</p>
      <p className="order-code">{code}</p>
      <p>{t("createdBody")}</p>
      <div>
        <Link href={`/order-lookup?code=${code}`} className="btn btn-primary">
          {pt("trackOrder")}
        </Link>
      </div>
    </div>
  );
}

export function OrderForm({ service, prefill }: OrderFormProps) {
  const t = useTranslations("order");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [state, formAction, isPending] = useActionState(placeOrderAction, IDLE_STATE);
  const [selection, setSelection] = useState<SelectionState>(() => initialSelection(service.options));
  const [needsInvoice, setNeedsInvoice] = useState(false);

  const pricing = useMemo(() => toPricing(service), [service]);
  const estimate = calculateEstimate(pricing, selection as Selection);
  const total = estimate.ok ? estimate.total : null;
  const dueToday = total === null ? 0 : calculateDeposit(total, service.depositPercent);
  const errorFor = (field: string) => (state.fieldErrors?.[field] ? te(state.fieldErrors[field]) : undefined);
  const valueOf = (field: string, fallback = "") => state.values?.[field] ?? fallback;
  const updateSelection = (key: string, value: string | boolean) => setSelection((current) => ({ ...current, [key]: value }));

  if (state.status === "success" && state.result?.code) return <CreatedNotice code={state.result.code} />;

  const amountLabel = formatVnd(dueToday, locale);
  let submitLabel = t("submitQuote");
  if (dueToday > 0) submitLabel = service.depositPercent >= 100 ? t("submitFull", { amount: amountLabel }) : t("submitDeposit", { amount: amountLabel });

  return (
    <form action={formAction} className="split-wide" noValidate>
      <div className="stack-lg">
        <input type="hidden" name="serviceSlug" value={service.slug} />
        {state.error ? (
          <p className="form-alert" role="alert">
            {te(state.error)}
            {state.result?.code ? <strong className="mono"> {state.result.code}</strong> : null}
          </p>
        ) : null}

        {service.options.length > 0 ? (
          <fieldset className="form-section">
            <legend className="group-title">{t("stepOptions")}</legend>
            {service.options.map((option) => (
              <OptionPicker key={option.key} option={option} value={selection[option.key]} onChange={updateSelection} />
            ))}
          </fieldset>
        ) : null}

        <fieldset className="form-section form">
          <legend className="group-title">{t("stepInfo")}</legend>
          <div className="form-row">
            <Field name="name" label={t("name")} autoComplete="name" required maxLength={120} defaultValue={valueOf("name", prefill.name)} error={errorFor("name")} />
            <Field name="phone" label={t("phone")} type="tel" inputMode="tel" autoComplete="tel" required defaultValue={valueOf("phone", prefill.phone)} error={errorFor("phone")} />
          </div>
          <Field name="email" label={t("email")} type="email" autoComplete="email" required defaultValue={valueOf("email", prefill.email)} hint={t("emailHint")} error={errorFor("email")} />
          <Field name="company" label={t("company")} autoComplete="organization" maxLength={200} defaultValue={valueOf("company")} error={errorFor("company")} />
          <Field name="requirements" label={t("requirements")} hint={t("requirementsHint")} multiline maxLength={3000} defaultValue={valueOf("requirements")} error={errorFor("requirements")} />

          <label className="check">
            <input type="checkbox" name="needsInvoice" value="on" checked={needsInvoice} onChange={(event) => setNeedsInvoice(event.target.checked)} />
            <span>{t("needsInvoice")}</span>
          </label>
          {needsInvoice ? (
            <div className="form invoice-box">
              <Field name="invoiceCompany" label={t("invoiceCompany")} maxLength={200} required defaultValue={valueOf("invoiceCompany")} error={errorFor("invoiceCompany")} />
              <div className="form-row">
                <Field name="invoiceTaxCode" label={t("invoiceTaxCode")} inputMode="numeric" maxLength={20} required defaultValue={valueOf("invoiceTaxCode")} error={errorFor("invoiceTaxCode")} />
                <Field name="invoiceEmail" label={t("invoiceEmail")} type="email" required defaultValue={valueOf("invoiceEmail")} error={errorFor("invoiceEmail")} />
              </div>
              <Field name="invoiceAddress" label={t("invoiceAddress")} maxLength={300} required defaultValue={valueOf("invoiceAddress")} error={errorFor("invoiceAddress")} />
            </div>
          ) : null}

          <label className="check">
            <input type="checkbox" name="acceptTerms" value="on" required defaultChecked={valueOf("acceptTerms") === "on"} aria-invalid={state.fieldErrors?.acceptTerms ? true : undefined} />
            <span>
              {t.rich("acceptTerms", {
                terms: (chunks) => (
                  <Link href="/policies/terms" className="text-link" target="_blank">
                    {chunks}
                  </Link>
                ),
                refund: (chunks) => (
                  <Link href="/policies/refund" className="text-link" target="_blank">
                    {chunks}
                  </Link>
                ),
              })}
            </span>
          </label>
          {errorFor("acceptTerms") ? <p className="field-error">{errorFor("acceptTerms")}</p> : null}
          <Honeypot />
        </fieldset>
      </div>

      <OrderSummary service={service} estimate={estimate} dueToday={dueToday} submitLabel={isPending ? t("submitting") : submitLabel} isPending={isPending} />
    </form>
  );
}
