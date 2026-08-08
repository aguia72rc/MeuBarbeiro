import Stripe from "stripe";

const secret = process.env.STRIPE_SECRET_KEY;

/** Quando nao ha chave do Stripe, o app opera em "modo demonstracao". */
export const isDemoMode = !secret;

export const stripe = secret
  ? new Stripe(secret, { apiVersion: "2024-06-20" })
  : null;

export function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}
