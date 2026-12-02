import { describe, it, expect, afterEach } from "vitest";
import { env, call, setupClub, issued, lessonLines, SIREN_PRO, SIREN_CLUB } from "./invoicing.helpers";
import { submitPending, pullStatuses, pullIncoming, runEreporting, periodOf, pushPaymentStatuses, seal, unseal, einvoiceTick } from "../src/invoicing/einvoice";
import { superpdp, setProvider } from "../src/invoicing/pa";
import { setFetch } from "../src/invoicing/pa/types";
import { addDays, parisToday } from "../src/invoicing/invoices";

/*
 * Plateforme SUPER PDP simulée d'après sa documentation publique (OpenAPI 1.10.0.beta : /oauth2/token,
 * /v1.beta/companies/me, /v1.beta/invoices, /v1.beta/invoice_events, /v1.beta/directory_entries, erreurs http_ko)
 * et le comportement observé par les intégrations publiques (dépôt du Factur-X en application/pdf avec external_id
 * et processing_rule, détail reported_data de fr:212).
 */
type Call = { method: string; url: URL; headers: Headers; body: any };
function fakeSuperPdp(o: { me?: any; events?: any[][]; incoming?: { id: number; pdf: Uint8Array }[]; invoiceStatus?: number; invoiceError?: any; expiredOnce?: boolean; directory?: any[] } = {}) {
  const calls: Call[] = [];
  let nextId = 4242; let expired = !!o.expiredOnce;
  setFetch((async (input: any, init: RequestInit = {}) => {
    const url = new URL(String(input)); const method = (init.method || "GET").toUpperCase();
    const headers = new Headers(init.headers);
    const body = init.body instanceof Uint8Array ? init.body : typeof init.body === "string" ? init.body : init.body ?? null;
    calls.push({ method, url, headers, body });
    const p = url.pathname;
    if (p === "/oauth2/token") return Response.json({ access_token: "at_" + calls.length, refresh_token: "rt_" + calls.length, expires_in: 3600, token_type: "bearer" });
    if (!/^Bearer at_/.test(headers.get("authorization") || "")) return Response.json({ http_status_code: 401, message: "unauthorized" }, { status: 401 });
    if (expired && p.startsWith("/v1.beta/")) { expired = false; return Response.json({ http_status_code: 401, message: "token expired" }, { status: 401 }); }
    if (p === "/v1.beta/companies/me") return Response.json(o.me || { id: 77, number: SIREN_CLUB, number_scheme: "fr_siren", env: "production", formal_name: "ECURIE DES TILLEULS", trade_name: "", address: "", postcode: "", city: "", country: "FR", created_at: "2026-11-01T00:00:00Z" });
    if (p === "/v1.beta/directory_entries" && method === "GET") return Response.json({ data: o.directory || [] });
    if (p === "/v1.beta/directory_entries" && method === "POST") return Response.json({ id: 5, directory: "ppf", identifier: JSON.parse(String(body)).identifier, status: "pending", created_at: "2026-12-01T00:00:00Z", company: {} });
    if (p === "/v1.beta/invoices" && method === "POST") {
      if (o.invoiceStatus) return Response.json(o.invoiceError || { code: 1, http_status_code: o.invoiceStatus, message: "invalid" }, { status: o.invoiceStatus });
      const id = nextId++;
      return Response.json({ id, company_id: 77, direction: "out", created_at: "2026-12-02T10:00:00Z", events: [{ id: 1, invoice_id: id, status_code: "api:uploaded", status_text: "Uploaded", created_at: "2026-12-02T10:00:00Z" }] });
    }
    if (p === "/v1.beta/invoice_events" && method === "GET") {
      // pagination documentée : événements d'id strictement supérieur à starting_after_id, has_after s'il en reste
      const pages = o.events || [[]];
      const after = Number(url.searchParams.get("starting_after_id") || 0);
      const i = pages.findIndex((pg) => pg.some((e) => e.id > after));
      const data = i < 0 ? [] : pages[i].filter((e) => e.id > after);
      return Response.json({ data, has_after: i >= 0 && i < pages.length - 1 });
    }
    if (p === "/v1.beta/invoice_events" && method === "POST") return Response.json({ id: 900 + calls.length, invoice_id: JSON.parse(String(body)).invoice_id, status_code: JSON.parse(String(body)).status_code, status_text: "ok", created_at: "2026-12-02T10:00:00Z" });
    if (p === "/v1.beta/invoices" && method === "GET") {
      const after = Number(url.searchParams.get("starting_after_id") || 0);
      const data = (o.incoming || []).filter((x) => x.id > after).map((x) => ({ id: x.id, company_id: 77, direction: "in", created_at: "2026-12-01T09:00:00Z" }));
      return Response.json({ data, count: data.length, has_before: false, has_after: false });
    }
    const dl = /^\/v1\.beta\/invoices\/(\d+)\/download$/.exec(p);
    if (dl) { const x = (o.incoming || []).find((y) => String(y.id) === dl[1]); return x ? new Response(x.pdf, { headers: { "content-type": "application/pdf" } }) : Response.json({ message: "not found" }, { status: 404 }); }
    return Response.json({ message: "not found" }, { status: 404 });
  }) as any);
  return calls;
}

const E2 = () => ({ ...env, EINVOICE_PROVIDER: "superpdp", EINVOICE_API_KEY: "cid:csecret" } as any);
async function connected(clubId: string, cred: Record<string, unknown> = {}) {
  await env.DB.prepare("INSERT INTO einvoice_accounts (club_id, provider, status, credentials, connected_at) VALUES (?, 'superpdp', 'connected', ?, ?)")
    .bind(clubId, await seal(env, { access_token: "at_0", refresh_token: "rt_0", expires_at: Date.now() + 3600_000, ...cred }), new Date(Date.now() - 60_000).toISOString()).run();
}
const pro = (extra: Record<string, unknown> = {}) => ({
  customer_type: "business", customer_name: "SARL Haras du Bocage", customer_siren: SIREN_PRO,
  customer_address: { line1: "1 route du Haras", zip: "61000", city: "Alençon" }, price_mode: "ht", lines: [lessonLines[0]], ...extra,
});
const particulier = (extra: Record<string, unknown> = {}) => ({ customer_type: "individual", customer_name: "Léa Martin", customer_email: "lea.martin@exemple.fr", lines: [lessonLines[0]], ...extra });
const row = (id: string) => env.DB.prepare("SELECT einvoice_status, einvoice_ref, einvoice_error FROM invoices WHERE id = ?").bind(id).first<any>();

afterEach(() => { setProvider(null); setFetch(); });

describe("SUPER PDP : raccordement OAuth", () => {
  it("autorisation, vérification du SIREN, inscription à l'annuaire 0225:SIREN", async () => {
    const o = await setupClub();
    const calls = fakeSuperPdp();
    setProvider(superpdp);
    const c = await call("/api/einvoicing/connect", { method: "POST", token: o.token });
    const j: any = await c.json();
    expect(c.status).toBe(200);
    expect(j.status).toBe("pending");
    const u = new URL(j.authorize_url);
    expect(u.origin + u.pathname).toBe("https://api.superpdp.tech/oauth2/authorize");
    expect(u.searchParams.get("response_type")).toBe("code");
    expect(u.searchParams.get("client_id")).toBe("cid");
    const state = u.searchParams.get("state")!;
    const cb = await call(`/api/einvoicing/callback?code=abc&state=${state}`, { redirect: "manual" });
    if (cb.status !== 302) throw new Error(cb.status + " " + await cb.text());
    expect(cb.headers.get("location")).toContain("/reglages/facture-electronique?ok=1");
    const tok = calls.find((x) => x.url.pathname === "/oauth2/token")!;
    const form = new URLSearchParams(String(tok.body));
    expect(form.get("grant_type")).toBe("authorization_code");
    expect(form.get("code")).toBe("abc");
    expect(form.get("client_secret")).toBe("csecret");
    const dir = calls.find((x) => x.url.pathname === "/v1.beta/directory_entries" && x.method === "POST")!;
    expect(JSON.parse(String(dir.body))).toEqual({ directory: "ppf", identifier: "0225:" + SIREN_CLUB });
    const st: any = await (await call("/api/einvoicing", { token: o.token })).json();
    expect(st.account.status).toBe("connected");
    expect(st.account.siren).toBe(SIREN_CLUB);
    expect(st.account.directory).toBe("pending");
    expect(st.ereporting).toBe("per_invoice");
  });

  it("refuse un compte SUPER PDP d'une autre entreprise", async () => {
    const o = await setupClub();
    fakeSuperPdp({ me: { id: 1, number: "443061841", env: "production", formal_name: "AUTRE SAS" } });
    setProvider(superpdp);
    const j: any = await (await call("/api/einvoicing/connect", { method: "POST", token: o.token })).json();
    const state = new URL(j.authorize_url).searchParams.get("state")!;
    const cb = await call(`/api/einvoicing/callback?code=abc&state=${state}`, { redirect: "manual" });
    expect(cb.headers.get("location")).toContain("erreur=autorisation");
    const acc = await env.DB.prepare("SELECT status, error FROM einvoice_accounts WHERE club_id = ?").bind(o.clubId).first<any>();
    expect(acc.status).toBe("error");
    expect(acc.error).toContain("443061841");
  });
});

describe("SUPER PDP : émission et cycle de vie", () => {
  it("dépose la facture B2B (PDF Factur-X, external_id, processing_rule=B2B) puis suit les statuts, motif compris", async () => {
    const o = await setupClub();
    const calls = fakeSuperPdp({ events: [
      [{ id: 10, invoice_id: 4242, status_code: "api:uploaded", status_text: "Uploaded", created_at: "2026-12-02T10:00:00Z" },
       { id: 11, invoice_id: 4242, status_code: "fr:200", status_text: "Déposée", created_at: "2026-12-02T10:01:00Z" }],
      [{ id: 12, invoice_id: 4242, status_code: "api:sent", status_text: "Sent", created_at: "2026-12-02T10:02:00Z" },
       { id: 13, invoice_id: 4242, status_code: "fr:210", status_text: "Refusée", details: [{ reason: "Commande inconnue" }], created_at: "2026-12-03T08:00:00Z" }],
    ] });
    setProvider(superpdp);
    await connected(o.clubId);
    const inv = await issued(o.token, pro());
    await submitPending(E2());
    const dep = calls.find((c) => c.method === "POST" && c.url.pathname === "/v1.beta/invoices")!;
    expect(dep.url.searchParams.get("external_id")).toBe(inv.id);
    expect(dep.url.searchParams.get("processing_rule")).toBe("B2B");
    expect(dep.headers.get("content-type")).toBe("application/pdf");
    expect(dep.headers.get("authorization")).toBe("Bearer at_0");
    expect(new TextDecoder().decode((dep.body as Uint8Array).slice(0, 5))).toBe("%PDF-");
    expect(await row(inv.id)).toMatchObject({ einvoice_status: "submitted", einvoice_ref: "4242" });
    await pullStatuses(E2());
    const r = await row(inv.id);
    expect(r.einvoice_status).toBe("rejected");
    expect(r.einvoice_error).toBe("Commande inconnue");
    // pagination par starting_after_id, curseur enregistré
    const pages = calls.filter((c) => c.method === "GET" && c.url.pathname === "/v1.beta/invoice_events");
    expect(pages[1].url.searchParams.get("starting_after_id")).toBe("11");
    expect((await env.DB.prepare("SELECT cursor_events FROM einvoice_accounts WHERE club_id = ?").bind(o.clubId).first<any>()).cursor_events).toBe("13");
    const d: any = await (await call(`/api/invoices/${inv.id}`, { token: o.token })).json();
    expect(d.invoice.einvoice_events.map((e: any) => e.code)).toEqual(["api:uploaded", "200", "api:sent", "210"]);
    expect(d.invoice.einvoice.label).toContain("Refusée");
  });

  it("les étapes techniques n'écrasent pas un statut officiel ; api:invalid est un échec", async () => {
    const o = await setupClub();
    fakeSuperPdp({ events: [[
      { id: 20, invoice_id: 4242, status_code: "fr:205", status_text: "Approuvée", created_at: "2026-12-02T10:00:00Z" },
      { id: 21, invoice_id: 4242, status_code: "api:acknowledged", status_text: "Ack", created_at: "2026-12-02T10:01:00Z" },
      { id: 22, invoice_id: 4243, status_code: "api:invalid", status_text: "BR-FR-12 : SIREN du client absent", created_at: "2026-12-02T10:02:00Z" },
    ]] });
    setProvider(superpdp);
    await connected(o.clubId);
    const a = await issued(o.token, pro());
    const b = await issued(o.token, pro());
    await submitPending(E2());
    await pullStatuses(E2());
    expect((await row(a.id)).einvoice_status).toBe("205");
    expect(await row(b.id)).toMatchObject({ einvoice_status: "rejected", einvoice_error: "BR-FR-12 : SIREN du client absent" });
  });

  it("un refus de format (400) garde le message de la plateforme et n'est pas renvoyé en boucle", async () => {
    const o = await setupClub();
    fakeSuperPdp({ invoiceStatus: 400, invoiceError: { code: 12, http_status_code: 400, message: "invalid factur-x: missing BT-49" } });
    setProvider(superpdp);
    await connected(o.clubId);
    const inv = await issued(o.token, pro());
    await submitPending(E2());
    const r = await row(inv.id);
    expect(r.einvoice_status).toBe("rejected");
    expect(r.einvoice_error).toContain("missing BT-49");
  });

  it("jeton révoqué : un renouvellement, puis l'appel repart ; la rotation est enregistrée", async () => {
    const o = await setupClub();
    const calls = fakeSuperPdp({ expiredOnce: true });
    setProvider(superpdp);
    await connected(o.clubId);
    const inv = await issued(o.token, pro());
    await submitPending(E2());
    expect((await row(inv.id)).einvoice_status).toBe("submitted");
    expect(calls.filter((c) => c.url.pathname === "/oauth2/token")).toHaveLength(1);
    const acc = await env.DB.prepare("SELECT status, credentials FROM einvoice_accounts WHERE club_id = ?").bind(o.clubId).first<any>();
    expect(acc.status).toBe("connected");
    expect((await unseal(env, acc.credentials)).refresh_token).toMatch(/^rt_/);
    expect((await unseal(env, acc.credentials)).refresh_token).not.toBe("rt_0");
  });
});

describe("SUPER PDP : e-reporting par facture et encaissements", () => {
  it("vente à un particulier : déposée en B2C (note BAR), jamais d'appel d'e-reporting séparé", async () => {
    const o = await setupClub();
    const calls = fakeSuperPdp();
    setProvider(superpdp);
    await connected(o.clubId);
    const inv = await issued(o.token, particulier());
    expect(inv.einvoice.channel).toBe("b2c");
    await submitPending(E2());
    const dep = calls.find((c) => c.method === "POST" && c.url.pathname === "/v1.beta/invoices")!;
    expect(dep.url.searchParams.get("processing_rule")).toBe("B2C");
    expect((await row(inv.id)).einvoice_status).toBe("submitted");
    const xml = await (await call(`/api/invoices/${inv.id}/facturx.xml`, { token: o.token })).text();
    expect(xml).toContain("<ram:Content>B2C</ram:Content><ram:SubjectCode>BAR</ram:SubjectCode>");
    expect(xml).toContain('<ram:URIID schemeID="EM">lea.martin@exemple.fr</ram:URIID>');
    // e-reporting du mois : tenu pour information, déclaré par la plateforme
    await runEreporting(E2(), addDays(periodOf(parisToday(), "monthly").end, 1)); // lendemain de la fin du mois
    expect(calls.some((c) => /e_report/.test(c.url.pathname))).toBe(false);
    const rep = await env.DB.prepare("SELECT status FROM einvoice_reports WHERE club_id = ? AND kind = 'transactions' AND status != 'empty'").bind(o.clubId).first<any>();
    expect(rep.status).toBe("per_invoice");
  });

  it("encaissement : fr:212 sans détail quand la facture est soldée, détail TTC par taux sinon", async () => {
    const o = await setupClub();
    const calls = fakeSuperPdp();
    setProvider(superpdp);
    await connected(o.clubId);
    const mixed = [{ label: "Cours", category: "lesson", quantity: 1, unit_price: 10550 }, { label: "Pension", category: "boarding_std", quantity: 1, unit_price: 12000 }];
    const a = await issued(o.token, pro({ price_mode: "ttc", lines: mixed }));
    const b = await issued(o.token, particulier({ lines: mixed }));
    await submitPending(E2());
    await call(`/api/invoices/${a.id}/payments`, { method: "POST", token: o.token, json: { amount: a.total_ttc, method: "transfer" } });
    await call(`/api/invoices/${b.id}/payments`, { method: "POST", token: o.token, json: { amount: 5000, method: "card" } });
    expect(await pushPaymentStatuses(E2())).toBe(2);
    const posts = calls.filter((c) => c.method === "POST" && c.url.pathname === "/v1.beta/invoice_events").map((c) => JSON.parse(String(c.body)));
    const full = posts.find((x) => x.invoice_id === 4242)!;
    expect(full).toEqual({ invoice_id: 4242, status_code: "fr:212" });
    const part = posts.find((x) => x.invoice_id === 4243)!;
    expect(part.status_code).toBe("fr:212");
    const data = part.details[0].reported_data;
    expect(data.map((d: any) => d.value_percent).sort()).toEqual(["20.00", "5.50"]);
    expect(data.reduce((s: number, d: any) => s + Math.round(Number(d.amount) * 100), 0)).toBe(5000);
    expect(data.every((d: any) => d.type_code === "MEN" && d.currency_code === "EUR" && /^\d{4}-\d{2}-\d{2}$/.test(d.date))).toBe(true);
    expect(await pushPaymentStatuses(E2())).toBe(0); // jamais deux fois
  });
});

describe("SUPER PDP : factures fournisseurs reçues", () => {
  it("relève les factures reçues (direction=in), lit le Factur-X, renvoie la décision du club au fournisseur", async () => {
    const supplier = await setupClub();
    const sold = await issued(supplier.token, pro({ customer_name: "Écurie cliente", lines: [{ label: "Foin, 48 balles", category: "goods", quantity: 48, unit_price: 8000 }] }));
    const pdf = new Uint8Array(await (await call(`/api/invoices/${sold.id}/pdf`, { token: supplier.token })).arrayBuffer());
    const o = await setupClub();
    const calls = fakeSuperPdp({ incoming: [{ id: 501, pdf }] });
    setProvider(superpdp);
    await connected(o.clubId);
    await pullIncoming(E2());
    const list = calls.find((c) => c.method === "GET" && c.url.pathname === "/v1.beta/invoices")!;
    expect(list.url.searchParams.get("direction")).toBe("in");
    const pur: any = await (await call("/api/accounting/purchases", { token: o.token })).json();
    expect(pur.purchases).toHaveLength(1);
    expect(pur.purchases[0]).toMatchObject({ supplier_name: "Écurie des Tilleuls", number: sold.number, total_ttc: sold.total_ttc, has_pdf: true });
    await pullIncoming(E2()); // curseur et unicité : pas de doublon
    expect(((await (await call("/api/accounting/purchases", { token: o.token })).json()) as any).purchases).toHaveLength(1);
    const r = await call(`/api/accounting/purchases/${pur.purchases[0].id}`, { method: "PATCH", token: o.token, json: { status: "refused", reason: "Livraison incomplète" } });
    const j: any = await r.json();
    expect(j.platform).toEqual({ sent: true, code: "210", label: "Refusée" });
    const ev = calls.filter((c) => c.method === "POST" && c.url.pathname === "/v1.beta/invoice_events").map((c) => JSON.parse(String(c.body)));
    expect(ev[0]).toEqual({ invoice_id: 501, status_code: "fr:210", details: [{ reason: "Livraison incomplète" }] });
    const pur2: any = await (await call("/api/accounting/purchases", { token: o.token })).json();
    expect(pur2.purchases[0].platform_status).toBe("Refusée");
  });

  it("dépôt manuel d'une facture fournisseur (PDF Factur-X ou XML), refus d'un PDF sans données", async () => {
    const supplier = await setupClub();
    const sold = await issued(supplier.token, pro({ customer_name: "Écurie cliente" }));
    const pdf = new Uint8Array(await (await call(`/api/invoices/${sold.id}/pdf`, { token: supplier.token })).arrayBuffer());
    const xml = await (await call(`/api/invoices/${sold.id}/facturx.xml`, { token: supplier.token })).text();
    const o = await setupClub();
    const up = (data: ArrayBuffer | Uint8Array | string, name: string) => { const f = new FormData(); f.append("file", new File([data], name)); return call("/api/accounting/purchases/upload", { method: "POST", token: o.token, body: f }); };
    const r1 = await up(pdf, "facture.pdf");
    if (r1.status !== 201) throw new Error(await r1.text());
    expect(((await r1.json()) as any).purchase.number).toBe(sold.number);
    expect((await up(pdf, "facture.pdf")).status).toBe(409);
    expect((await up(xml.replace(sold.number, sold.number + "-B"), "f.xml")).status).toBe(201);
    const bad = await up(new TextEncoder().encode("%PDF-1.4\n%%EOF"), "scan.pdf");
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as any).error.message).toContain("Factur-X");
  });
});

describe("changement de plateforme", () => {
  it("un raccordement du mode essai ne sert pas pour SUPER PDP : la structure doit se raccorder à nouveau", async () => {
    const o = await setupClub();
    await call("/api/einvoicing/connect", { method: "POST", token: o.token }); // sandbox
    const calls = fakeSuperPdp();
    setProvider(superpdp);
    const st: any = await (await call("/api/einvoicing", { token: o.token })).json();
    expect(st.account.status).toBe("other_provider");
    await einvoiceTick(E2());
    void calls;
    const acc = await env.DB.prepare("SELECT status, error FROM einvoice_accounts WHERE club_id = ?").bind(o.clubId).first<any>();
    expect(acc.status).toBe("error");
    expect(acc.error).toContain("raccordez à nouveau");
  });
});

describe("conformité Factur-X (règles relevées par le validateur Mustang, EN 16931 + BR-FR)", () => {
  const settle = (xml: string) => xml.slice(xml.indexOf("<ram:ApplicableHeaderTradeSettlement>"));
  it("une seule ventilation exonérée (BR-E-01) quand débours, cotisation et exonération se mélangent", async () => {
    const o = await setupClub({ regime: "association_exoneree" });
    const inv = await issued(o.token, particulier({ lines: [{ label: "Cotisation 2027", category: "membership", quantity: 1, unit_price: 3000 }, { label: "Cours", category: "lesson", quantity: 1, unit_price: 18000 }, { label: "Licence FFE", category: "disbursement", quantity: 1, unit_price: 3600 }] }));
    const xml = await (await call(`/api/invoices/${inv.id}/facturx.xml`, { token: o.token })).text();
    const s = settle(xml);
    expect(s.match(/<ram:CategoryCode>E<\/ram:CategoryCode>/g)).toHaveLength(1);
    expect(s).toContain("<ram:BasisAmount>246.00</ram:BasisAmount>");
    expect(s).toContain("<ram:ExemptionReasonCode>VATEX-EU-132</ram:ExemptionReasonCode>");
  });
  it("avoir : pas de virement sans IBAN (BR-61) ; notes PMD, PMT, AAB présentes (BR-FR-05) ; date de prestation (BT-72)", async () => {
    const o = await setupClub();
    await call("/api/invoicing/settings", { method: "PUT", token: o.token, json: { iban: "FR7630006000011234567890189" } });
    const inv = await issued(o.token, pro());
    const cn: any = await (await call(`/api/invoices/${inv.id}/credit-note`, { method: "POST", token: o.token, json: { reason: "Transport annulé" } })).json();
    if (!cn.credit_note.number) await call(`/api/invoices/${cn.credit_note.id}/issue`, { method: "POST", token: o.token, json: { send: false } });
    const xml = await (await call(`/api/invoices/${cn.credit_note.id}/facturx.xml`, { token: o.token })).text();
    expect(xml).toContain("<ram:TypeCode>381</ram:TypeCode>");
    expect(xml).toMatch(/<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>1<\/ram:TypeCode><\/ram:SpecifiedTradeSettlementPaymentMeans>/);
    for (const c of ["PMD", "PMT", "AAB"]) expect(xml).toContain(`<ram:SubjectCode>${c}</ram:SubjectCode>`);
    expect(xml).toContain("<ram:ActualDeliverySupplyChainEvent>");
    const b2c = await issued(o.token, particulier());
    const x2 = await (await call(`/api/invoices/${b2c.id}/facturx.xml`, { token: o.token })).text();
    expect(x2).toContain("sans objet (client non professionnel)</ram:Content><ram:SubjectCode>PMD</ram:SubjectCode>");
  });
});
