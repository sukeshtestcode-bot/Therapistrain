import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

type PlanTier = "free" | "pro_quarterly" | "pro_yearly" | "pro_lifetime";
type EntitlementStatus =
  | "active"
  | "trialing"
  | "grace_period"
  | "expired"
  | "revoked";

function mapProductToTier(productId: string | undefined): PlanTier {
  const normalized = (productId ?? "").toLowerCase();
  if (normalized.includes("lifetime")) return "pro_lifetime";
  if (normalized.includes("yearly") || normalized.includes("annual")) {
    return "pro_yearly";
  }
  if (normalized.includes("quarterly")) return "pro_quarterly";
  return "pro_yearly";
}

function mapEventToStatus(
  eventType: string,
  periodType?: string
): EntitlementStatus {
  switch (eventType.toUpperCase()) {
    case "INITIAL_PURCHASE":
    case "RENEWAL":
    case "NON_RENEWING_PURCHASE":
    case "UNCANCELLATION":
    case "PRODUCT_CHANGE":
      return periodType?.toUpperCase() === "TRIAL" ? "trialing" : "active";
    case "BILLING_ISSUE":
      return "grace_period";
    case "EXPIRATION":
      return "expired";
    case "CANCELLATION":
      return "active"; // Active until expiration_at_ms
    default:
      return "active";
  }
}

function timingSafeEquals(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

/**
 * TherapiStrain — RevenueCat StoreKit 2 Webhook Handler
 * Synchronizes iOS/Android In-App Purchase entitlements into user_entitlements.
 */
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const expectedSecret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET")?.trim();
  if (!expectedSecret) {
    return new Response(
      JSON.stringify({ error: "REVENUECAT_WEBHOOK_SECRET is not configured" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const providedAuth = (req.headers.get("Authorization") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();

  if (!providedAuth || !timingSafeEquals(providedAuth, expectedSecret)) {
    return new Response(JSON.stringify({ error: "Unauthorized webhook" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const payload = (await req.json().catch(() => null)) as {
    event?: {
      type?: string;
      app_user_id?: string;
      original_app_user_id?: string;
      product_id?: string;
      store?: string;
      period_type?: string;
      expiration_at_ms?: number | null;
      original_transaction_id?: string;
      transaction_id?: string;
      id?: string;
    };
  } | null;

  const ev = payload?.event;
  if (!ev || !ev.type) {
    return new Response(JSON.stringify({ error: "Missing event payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (ev.type.toUpperCase() === "TEST") {
    return new Response(JSON.stringify({ ok: true, test: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = ev.app_user_id ?? ev.original_app_user_id;
  if (!userId) {
    return new Response(JSON.stringify({ error: "Missing app_user_id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const tier = mapProductToTier(ev.product_id);
  const status = mapEventToStatus(ev.type, ev.period_type);
  const source =
    ev.store?.toUpperCase() === "PLAY_STORE"
      ? "revenuecat_android"
      : "revenuecat_ios";
  const expiresAt =
    tier === "pro_lifetime" || !ev.expiration_at_ms
      ? null
      : new Date(ev.expiration_at_ms).toISOString();
  const externalSubId =
    ev.original_transaction_id ??
    ev.transaction_id ??
    ev.id ??
    `rc_${userId}_${tier}`;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await adminClient.from("user_entitlements").upsert(
    {
      user_id: userId,
      source,
      plan_tier: tier,
      status,
      external_customer_id: userId,
      external_subscription_id: externalSubId,
      is_trial: ev.period_type?.toUpperCase() === "TRIAL",
      expires_at: expiresAt,
      notes: `RevenueCat ${ev.type} (${ev.product_id ?? tier})`,
    },
    { onConflict: "external_subscription_id" }
  );

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({ ok: true, userId, plan_tier: tier, status }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
});
