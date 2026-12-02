import type { Env } from "../env";

/**
 * Bus d'événements interne. Un module publie (emit), d'autres réagissent (on) sans dépendre de lui.
 * Les gestionnaires tournent après la réponse (waitUntil) ; une erreur est journalisée, jamais propagée.
 * Événements connus (ajoutez les vôtres ici, en commentaire) :
 *  - record.saved    {club_id, coll, id, data, previous|null, user_id}
 *  - record.deleted  {club_id, coll, id, previous, user_id}
 *  - user.signed_up  {user_id, email, via:'password'|'google'}
 *  - member.invited  {club_id, email, role, invitation_url, inviter_name}
 *  - invoice.issued  {club_id, invoice_id}
 *  - invoice.paid    {club_id, invoice_id, amount_cents, method, stripe_ref?, payment_id?}
 *  - payment.refunded {club_id, invoice_id, amount_cents, stripe_ref, payment_id}
 *  - subscription.paid {club_id, stripe_invoice_id, number, amount_cents, tax_cents, period_start, period_end, plan}
 *  - trial.ending    {club_id, days_left}
 *  - mandate.revoked {club_id, mandate_id, person_ref}
 *  - payment.failed  {club_id, invoice_id|null, reason}
 *  - club.created    {club_id, user_id}
 *  - subscription.changed {club_id, plan, status}
 */
export type PiaffeEvent = { type: string; [k: string]: unknown };
type Handler = (env: Env, e: PiaffeEvent) => Promise<void> | void;
const handlers: Record<string, Handler[]> = {};

export function on(type: string, h: Handler) { (handlers[type] ||= []).push(h); }

/**
 * strict : pour l'argent reçu par webhook (invoice.paid, payment.refunded). Tous les gestionnaires tournent, puis la
 * première erreur technique (pas un refus métier 4xx) est relancée : le webhook répond 500 et Stripe renvoie
 * l'événement, au lieu de perdre en silence l'encaissement en comptabilité.
 */
export function emit(env: Env, ctx: { waitUntil(p: Promise<unknown>): void } | null, e: PiaffeEvent, opts: { strict?: boolean } = {}): Promise<void> {
  const p = (async () => {
    let first: unknown = null;
    for (const h of handlers[e.type] || []) {
      try { await h(env, e); } catch (err) {
        console.error("Gestionnaire " + e.type, err);
        const st = (err as { status?: number })?.status;
        if (opts.strict && first === null && !(typeof st === "number" && st >= 400 && st < 500)) first = err;
      }
    }
    if (first !== null) throw first;
  })();
  if (ctx && !opts.strict) ctx.waitUntil(p);
  return p;
}
