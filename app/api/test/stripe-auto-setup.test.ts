/* Mise en route automatique de Stripe : webhooks et catalogue créés par l'appli, secrets gardés en base. */
import { describe, it, expect, afterEach } from "vitest";
import { env } from "./helpers";
import { fakeStripe } from "./billing-helpers";
import { signPayload } from "../src/billing/stripe";
import { stripeAutoSetup, webhookSecrets } from "../src/billing/auto-setup";
import { processWebhook } from "../src/billing/webhooks";

const LIVE = { ...env, STRIPE_SECRET_KEY: "sk_live_faux", STRIPE_WEBHOOK_SECRET: "", STRIPE_CONNECT_WEBHOOK_SECRET: "", APP_URL: "https://app.stablapp.fr" } as any;

describe("Stripe : mise en route automatique", () => {
  let fake: ReturnType<typeof fakeStripe> | null = null;
  afterEach(() => { fake?.restore(); fake = null; });

  it("crée les deux webhooks, garde leurs secrets, crée le catalogue, puis ne refait rien", async () => {
    await env.DB.prepare("DELETE FROM server_secrets WHERE name LIKE 'stripe_%'").run();
    let k = 0;
    fake = fakeStripe({
      "GET /v1/webhook_endpoints": () => ({ data: [] }),
      "POST /v1/webhook_endpoints": () => ({ id: "we_" + (++k), secret: "whsec_auto_" + k }),
      "GET /v1/products/*": () => { throw Object.assign(new Error("No such product"), { status: 404 }); },
      "POST /v1/products": (c) => ({ id: c.params.id, name: c.params.name }),
      "GET /v1/prices": () => ({ data: [] }),
      "POST /v1/prices": (c) => ({ id: "price_" + c.params.lookup_key }),
      "GET /v1/coupons/*": () => { throw Object.assign(new Error("No such coupon"), { status: 404 }); },
      "POST /v1/coupons": (c) => ({ id: c.params.id }),
      "GET /v1/tax_rates": () => ({ data: [] }),
      "POST /v1/tax_rates": () => ({ id: "txr_1" }),
    });
    const r = await stripeAutoSetup(LIVE);
    expect(r?.error).toBeUndefined();
    expect(r?.done).toBe(true);
    const hooks = fake.find("POST", "/v1/webhook_endpoints");
    expect(hooks.length).toBe(2);
    expect(hooks[0].params.url).toBe("https://app.stablapp.fr/webhooks/stripe");
    expect(hooks[1].params.url).toBe("https://app.stablapp.fr/webhooks/stripe-connect");
    expect(hooks[1].params.connect).toBe("true");
    expect(hooks[0].params.connect).toBeUndefined();
    expect(fake.find("POST", "/v1/prices").length).toBeGreaterThan(0);
    expect(await webhookSecrets(LIVE, "platform")).toBe("whsec_auto_1");
    expect(await webhookSecrets(LIVE, "connect")).toBe("whsec_auto_2");

    /* un événement signé avec le secret créé est accepté */
    const raw = JSON.stringify({ id: "evt_auto_1", type: "customer.created", data: { object: {} } });
    const ok = await processWebhook(LIVE, null, "platform", raw, await signPayload(raw, "whsec_auto_1"));
    expect(ok.status).toBe(200);
    const ko = await processWebhook(LIVE, null, "platform", raw, await signPayload(raw, "whsec_autre"));
    expect(ko.status).toBe(400);

    /* deuxième passage : rien n'est rappelé */
    const before = fake.calls.length;
    expect((await stripeAutoSetup(LIVE))?.done).toBe(true);
    expect(fake.calls.length).toBe(before);
  });

  it("ne recrée pas un webhook qui existe déjà, et réessaie au plus une fois par heure après un échec", async () => {
    await env.DB.prepare("DELETE FROM server_secrets WHERE name LIKE 'stripe_%'").run();
    const TEST = { ...LIVE, STRIPE_SECRET_KEY: "sk_test_faux", STRIPE_WEBHOOK_SECRET: "whsec_cloudflare" };
    fake = fakeStripe({ "GET /v1/webhook_endpoints": () => { throw Object.assign(new Error("boom"), { status: 500 }); } });
    const t0 = Date.now();
    expect((await stripeAutoSetup(TEST, { now: t0 }))?.done).toBe(false);
    const n = fake.calls.length;
    expect((await stripeAutoSetup(TEST, { now: t0 + 60e3 }))?.error).toBe("réessai plus tard");
    expect(fake.calls.length).toBe(n);
    fake.restore();
    fake = fakeStripe({
      "GET /v1/webhook_endpoints": () => ({ data: [{ id: "we_old", url: "https://app.stablapp.fr/webhooks/stripe", status: "enabled" }] }),
      "POST /v1/webhook_endpoints/we_old": () => ({ id: "we_old" }),
      "POST /v1/webhook_endpoints": () => ({ id: "we_c", secret: "whsec_connect" }),
      "GET /v1/products/*": (c) => ({ id: c.path.split("/").pop(), name: "x", active: true }),
      "POST /v1/products/*": (c) => ({ id: c.path.split("/").pop() }),
      "POST /v1/prices": (c) => ({ id: "price_" + c.params.lookup_key }),
      "GET /v1/prices": () => ({ data: [] }),
      "GET /v1/coupons/*": (c) => ({ id: c.path.split("/").pop() }),
      "GET /v1/tax_rates": () => ({ data: [] }),
      "POST /v1/tax_rates": () => ({ id: "txr_1" }),
    });
    const r = await stripeAutoSetup(TEST, { now: t0 + 3700e3 });
    expect(r?.error).toBeUndefined();
    expect(fake.find("POST", "/v1/webhook_endpoints").length).toBe(1);
    expect(await webhookSecrets(TEST, "platform")).toBe("whsec_cloudflare");
    expect(await webhookSecrets(TEST, "connect")).toBe("whsec_connect");
  });

  it("sans clé Stripe : ne fait rien", async () => {
    expect(await stripeAutoSetup({ ...env, STRIPE_SECRET_KEY: "" } as any)).toBeNull();
  });
});
