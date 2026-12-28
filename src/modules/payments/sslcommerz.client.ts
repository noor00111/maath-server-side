import SSLCommerzPayment from "sslcommerz-lts";
import { env } from "../../config/env.ts";
import { AppError } from "../../shared/errors/AppError.ts";

export type Validation = {
  status: string;
  tranId: string;
  valId: string;
  amount: number;
  currency: string;
  method: string | null;
};

type Session = {
  tranId: string;
  amount: number;
  productName: string;
  customer: { name: string; email: string; phone: string | null };
};

function gateway() {
  if (!env.SSLC_STORE_ID || !env.SSLC_STORE_PASS) throw new AppError(503, "Online payment is not set up yet");
  return new SSLCommerzPayment(env.SSLC_STORE_ID, env.SSLC_STORE_PASS, env.SSLC_IS_LIVE);
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

export async function createSession({ tranId, amount, productName, customer }: Session) {
  const callback = (path: string) => `${env.SERVER_URL}/api/payments/${path}`;

  const reply = await gateway().init({
    tran_id: tranId,
    total_amount: amount,
    currency: "BDT",
    success_url: callback(`success/${tranId}`),
    fail_url: callback(`fail/${tranId}`),
    cancel_url: callback(`cancel/${tranId}`),
    ipn_url: callback("ipn"),
    shipping_method: "NO",
    product_name: productName,
    product_category: "Turf booking",
    product_profile: "non-physical-goods",
    cus_name: customer.name,
    cus_email: customer.email,
    cus_phone: customer.phone ?? "N/A",
    cus_add1: "Chittagong",
    cus_city: "Chittagong",
    cus_country: "Bangladesh",
  });

  const url = reply instanceof Error ? "" : text(reply.GatewayPageURL);
  if (reply instanceof Error || reply.status !== "SUCCESS" || !url) {
    console.error("SSLCommerz session failed:", reply instanceof Error ? reply.message : reply.failedreason);
    throw new AppError(502, "The payment gateway didn't answer. Please try again.");
  }

  return url;
}

export async function validate(valId: string): Promise<Validation | null> {
  const reply = await gateway().validate({ val_id: encodeURIComponent(valId) });

  if (reply instanceof Error || typeof reply.status !== "string") {
    console.error("SSLCommerz validation failed:", reply instanceof Error ? reply.message : reply);
    return null;
  }

  return {
    status: reply.status,
    tranId: text(reply.tran_id),
    valId: text(reply.val_id),
    amount: Number(reply.currency_amount),
    currency: text(reply.currency_type),
    method: text(reply.card_type) || null,
  };
}
