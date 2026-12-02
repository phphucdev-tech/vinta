import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  optionChoices,
  serviceOptions,
  services,
  type OptionChoice,
  type Service,
  type ServiceOption,
} from "@/server/db/schema";
import type { PricingService } from "@/lib/pricing";

export interface ServiceOptionWithChoices extends ServiceOption {
  choices: OptionChoice[];
}

export interface ServiceWithOptions extends Service {
  options: ServiceOptionWithChoices[];
}

export function listActiveServices(): Service[] {
  return getDb()
    .select()
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(asc(services.sortOrder), asc(services.id))
    .all();
}

export function listAllServices(): Service[] {
  return getDb().select().from(services).orderBy(asc(services.sortOrder), asc(services.id)).all();
}

function attachOptions(service: Service): ServiceWithOptions {
  const db = getDb();
  const options = db
    .select()
    .from(serviceOptions)
    .where(eq(serviceOptions.serviceId, service.id))
    .orderBy(asc(serviceOptions.sortOrder), asc(serviceOptions.id))
    .all();
  const optionIds = options.map((o) => o.id);
  const choices = optionIds.length
    ? db
        .select()
        .from(optionChoices)
        .where(inArray(optionChoices.optionId, optionIds))
        .orderBy(asc(optionChoices.sortOrder), asc(optionChoices.id))
        .all()
    : [];
  return {
    ...service,
    options: options.map((option) => ({ ...option, choices: choices.filter((c) => c.optionId === option.id) })),
  };
}

/** Active services with options and choices, loaded in three queries regardless of catalog size. */
export function listActiveServicesWithOptions(): ServiceWithOptions[] {
  const db = getDb();
  const activeServices = listActiveServices();
  if (activeServices.length === 0) return [];
  const options = db
    .select()
    .from(serviceOptions)
    .where(inArray(serviceOptions.serviceId, activeServices.map((s) => s.id)))
    .orderBy(asc(serviceOptions.sortOrder), asc(serviceOptions.id))
    .all();
  const choices = options.length
    ? db
        .select()
        .from(optionChoices)
        .where(inArray(optionChoices.optionId, options.map((o) => o.id)))
        .orderBy(asc(optionChoices.sortOrder), asc(optionChoices.id))
        .all()
    : [];
  return activeServices.map((service) => ({
    ...service,
    options: options
      .filter((option) => option.serviceId === service.id)
      .map((option) => ({ ...option, choices: choices.filter((c) => c.optionId === option.id) })),
  }));
}

export function getActiveServiceBySlug(slug: string): ServiceWithOptions | null {
  const service = getDb()
    .select()
    .from(services)
    .where(and(eq(services.slug, slug), eq(services.isActive, true)))
    .get();
  return service ? attachOptions(service) : null;
}

export function getServiceById(id: number): ServiceWithOptions | null {
  const service = getDb().select().from(services).where(eq(services.id, id)).get();
  return service ? attachOptions(service) : null;
}

export function toPricingService(service: ServiceWithOptions): PricingService {
  return {
    basePrice: service.basePrice,
    depositPercent: service.depositPercent,
    requiresFullPayment: service.requiresFullPayment,
    options: service.options.map((option) => ({
      key: option.key,
      kind: option.kind,
      unitPrice: option.unitPrice,
      included: option.included,
      minQty: option.minQty,
      maxQty: option.maxQty,
      choices: option.choices.map((choice) => ({ key: choice.key, priceDelta: choice.priceDelta })),
    })),
  };
}

/** Lowest reachable total: base plus the cheapest tier choice and the minimum billable quantity. */
export function startingPrice(service: ServiceWithOptions): number | null {
  if (service.basePrice === null) return null;
  return service.options.reduce((sum, option) => {
    if (option.kind === "tier" && option.choices.length > 0) {
      return sum + Math.min(...option.choices.map((choice) => choice.priceDelta));
    }
    if (option.kind === "quantity") return sum + Math.max(0, option.minQty - option.included) * option.unitPrice;
    return sum;
  }, service.basePrice);
}
