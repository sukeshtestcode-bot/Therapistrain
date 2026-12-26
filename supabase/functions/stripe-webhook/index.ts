import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

type PlanTier = "free" | "pro_quarterly" | "pro_yearly" | "pro_lifetime";
type EntitlementStatus =
  | "active"
  | "trialing"
  | "grace_period"
  | "expired"
  | "revoked";

function normalizePlanTier(raw: string | undefined): PlanTier {
  const v = (raw ?? "").toLowerCase();
  if (v === "pro_lifetime" || v.includes("lifetime")) return "pro_lifetime";
  if (v === "pro_quarterly" || v.includes("quarterly")) return "pro_quarterly";
  if (v === "pro_yearly" || v.includes("yearly") || v.includes("annual")) {
    return "pro_yearly";
  }
  return "pro_yearly";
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

async function verifyStripeSignature(
  rawBody: string,
  sigHeader: string,
  secret: string
): Promise<boolean> {
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const idx = kv.indexOf("=");
      return idx === -1 ? [kv.trim(), ""] : [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
    })
  );
  const timestamp = parts["t"];
  const signature = parts["v1"];
  if (!timestamp || !signature) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) {
    return false;
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signedPayload = `${timestamp}.${rawBody}`;
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signedPayload)
  );
  const computedHex = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return timingSafeEquals(computedHex, signature);
}

/**
 * TherapiStrain — Stripe Web Checkout Webhook Handler
 * Verifies Stripe-Signature HMAC-SHA256 and syncs Pro entitlements
 * into public.user_entitlements (unlocking Web, Android, and iOS).
 */
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET")?.trim();
  if (!webhookSecret) {
    return new Response(
      JSON.stringify({ error: "STRIPE_WEBHOOK_SECRET is not configured" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const sigHeader = req.headers.get("stripe-signature") ?? "";
  const rawBody = await req.text();
  const valid = await verifyStripeSignature(rawBody, sigHeader, webhookSecret);
  if (!valid) {
    return new Response(JSON.stringify({ error: "Invalid Stripe signature" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const event = JSON.parse(rawBody) as {
    id: string;
    type: string;
    data?: {
      object?: {
        id?: string;
        customer?: string;
        subscription?: string;
        client_reference_id?: string;
        status?: string;
        current_period_end?: number;
        metadata?: Record<string, string>;
      };
    };
  };

  const obj = event.data?.object;
  if (!obj) {
    return new Response(JSON.stringify({ ok: true, ignored: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  if (event.type === "checkout.session.completed") {
    const userId = obj.metadata?.user_id ?? obj.client_reference_id;
    if (!userId) {
      return new Response(JSON.stringify({ ok: true, skipped: "no user_id" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    const tier = normalizePlanTier(obj.metadata?.plan_tier);
    const externalSubId = obj.subscription ?? obj.id ?? `stripe_${event.id}`;
    const expiresAt =
      tier === "pro_lifetime"
        ? null
        : new Date(
            Date.now() +
              (tier === "pro_quarterly" ? 95 : 370) * 24 * 60 * 60 * 1000
          ).toISOString();

    const { error } = await adminClient.from("user_entitlements").upsert(
      {
        user_id: userId,
        source: "stripe_web",
        plan_tier: tier,
        status: "active",
        external_customer_id: obj.customer ?? userId,
        external_subscription_id: externalSubId,
        is_trial: false,
        expires_at: expiresAt,
        notes: `Stripe checkout.session.completed (${tier})`,
      },
      { onConflict: "external_subscription_id" }
    );

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ ok: true, userId, tier }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const subId = obj.id;
    if (!subId) {
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    let status: EntitlementStatus = "active";
    if (event.type === "customer.subscription.deleted") {
      status = "expired";
    } else if (obj.status === "trialing") {
      status = "trialing";
    } else if (obj.status === "past_due" || obj.status === "unpaid") {
      status = "grace_period";
    } else if (obj.status === "canceled" || obj.status === "incomplete_expired") {
      status = "expired";
    }

    const expiresAt = obj.current_period_end
      ? new Date(obj.current_period_end * 1000).toISOString()
      : null;

    const { error } = await adminClient
      .from("user_entitlements")
      .update({
        status,
        expires_at: expiresAt,
        notes: `Stripe ${event.type} (${obj.status ?? status})`,
      })
      .eq("external_subscription_id", subId);

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  return new Response(JSON.stringify({ ok: true, event: event.type }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
