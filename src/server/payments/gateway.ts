import "server-only";
import { PayOS, APIError, type PaymentLinkStatus } from "@payos/node";
import { getEnv, isPayosConfigured } from "@/server/env";

export interface CreateLinkInput {
  orderCode: number;
  amount: number;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  itemName: string;
  expiresAt: Date;
}

export interface CreatedLink {
  checkoutUrl: string;
  paymentLinkId: string;
}

export interface LinkStatus {
  status: PaymentLinkStatus;
  amountPaid: number;
  reference: string | null;
  paidAt: Date | null;
}

export interface PaymentGateway {
  readonly mode: "live" | "mock";
  createLink(input: CreateLinkInput): Promise<CreatedLink>;
  getLinkStatus(orderCode: number): Promise<LinkStatus>;
}

export class PaymentGatewayError extends Error {
  constructor(
    message: string,
    readonly code: string | null = null,
  ) {
    super(message);
    this.name = "PaymentGatewayError";
  }
}

/** PayOS rejects descriptions over 25 characters for non-linked accounts. */
export const PAYOS_DESCRIPTION_MAX = 25;

function toGatewayError(error: unknown): PaymentGatewayError {
  if (error instanceof APIError) {
    return new PaymentGatewayError(error.desc ?? error.message, error.code ?? null);
  }
  return new PaymentGatewayError(error instanceof Error ? error.message : "Unknown PayOS error");
}

class LivePayosGateway implements PaymentGateway {
  readonly mode = "live" as const;
  constructor(private readonly client: PayOS) {}

  async createLink(input: CreateLinkInput): Promise<CreatedLink> {
    try {
      const link = await this.client.paymentRequests.create({
        orderCode: input.orderCode,
        amount: input.amount,
        description: input.description.slice(0, PAYOS_DESCRIPTION_MAX),
        returnUrl: input.returnUrl,
        cancelUrl: input.cancelUrl,
        buyerName: input.buyerName,
        buyerEmail: input.buyerEmail,
        buyerPhone: input.buyerPhone,
        items: [{ name: input.itemName.slice(0, 100), quantity: 1, price: input.amount }],
        expiredAt: Math.floor(input.expiresAt.getTime() / 1000),
      });
      return { checkoutUrl: link.checkoutUrl, paymentLinkId: link.paymentLinkId };
    } catch (error: unknown) {
      throw toGatewayError(error);
    }
  }

  async getLinkStatus(orderCode: number): Promise<LinkStatus> {
    try {
      const link = await this.client.paymentRequests.get(orderCode);
      const lastTransaction = link.transactions.at(-1);
      return {
        status: link.status,
        amountPaid: link.amountPaid,
        reference: lastTransaction?.reference ?? null,
        paidAt: lastTransaction ? new Date(lastTransaction.transactionDateTime) : null,
      };
    } catch (error: unknown) {
      throw toGatewayError(error);
    }
  }
}

/**
 * Local stand-in used in development and automated tests. Links open /payos-mock, which
 * posts a webhook signed with the configured checksum key, so the real verification path runs.
 */
export class MockPayosGateway implements PaymentGateway {
  readonly mode = "mock" as const;
  private readonly settled = new Map<number, LinkStatus>();

  constructor(private readonly siteUrl: string) {}

  async createLink(input: CreateLinkInput): Promise<CreatedLink> {
    const url = new URL("/payos-mock", this.siteUrl);
    url.searchParams.set("orderCode", String(input.orderCode));
    return { checkoutUrl: url.toString(), paymentLinkId: `mock-${input.orderCode}` };
  }

  async getLinkStatus(orderCode: number): Promise<LinkStatus> {
    return this.settled.get(orderCode) ?? { status: "PENDING", amountPaid: 0, reference: null, paidAt: null };
  }

  /** Lets tests drive the reconcile job without a webhook. */
  settle(orderCode: number, status: LinkStatus): void {
    this.settled.set(orderCode, status);
  }
}

const globalForGateway = globalThis as unknown as { __vintaGateway?: PaymentGateway };

export function getPaymentGateway(): PaymentGateway {
  if (globalForGateway.__vintaGateway) return globalForGateway.__vintaGateway;
  const env = getEnv();
  if (env.PAYOS_MODE === "mock") {
    globalForGateway.__vintaGateway = new MockPayosGateway(env.SITE_URL);
  } else {
    if (!isPayosConfigured(env)) throw new PaymentGatewayError("PayOS credentials are not configured");
    const client = new PayOS({
      clientId: env.PAYOS_CLIENT_ID,
      apiKey: env.PAYOS_API_KEY,
      checksumKey: env.PAYOS_CHECKSUM_KEY,
    });
    globalForGateway.__vintaGateway = new LivePayosGateway(client);
  }
  return globalForGateway.__vintaGateway;
}

export function setPaymentGateway(gateway: PaymentGateway | undefined): void {
  globalForGateway.__vintaGateway = gateway;
}
