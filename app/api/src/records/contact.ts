/*
 * À qui écrire pour un cavalier : sa propre adresse, sinon celle d'un responsable de sa famille.
 * Un enfant n'a souvent pas d'adresse sur sa fiche : la confirmation de réservation, le rappel de la veille et la facture
 * doivent alors partir au parent (fiche adulte du même foyer « fam », ou compte Stabl relié à la fiche par person_ref).
 */
import { all, json } from "../lib/db";
import { isEmail } from "../lib/http";

type Row = Record<string, any>;
export interface Contact { email: string; first: string; via: "self" | "family" | "account" }

const mail = (v: unknown) => (typeof v === "string" && isEmail(v.trim()) ? v.trim() : null);
const adult = (m: Row) => m.minor === false || (typeof m.age === "number" && m.age >= 18);

/** members : liste des fiches du club si l'appelant l'a déjà (évite une requête par cavalier). */
export async function contactFor(db: D1Database, clubId: string, m: Row | null, members?: Row[]): Promise<Contact | null> {
  if (!m) return null;
  const own = mail(m.email);
  if (own) return { email: own, first: String(m.first || ""), via: "self" };
  if (m.fam) {
    const fam = members ? members.filter((x) => x.fam === m.fam)
      : (await all<{ id: string; data: string }>(db, "SELECT id, data FROM records WHERE club_id = ? AND coll = 'members' AND deleted = 0 AND json_extract(data, '$.fam') = ? LIMIT 50", clubId, String(m.fam)))
        .map((r): Row => ({ ...json<Row>(r.data, {}), id: r.id }));
    const withMail = fam.filter((x) => x.id !== m.id && mail(x.email));
    const p = withMail.find(adult) || withMail[0];
    if (p) return { email: mail(p.email)!, first: String(p.first || ""), via: "family" };
  }
  // compte relié à la fiche (parent invité avec person_ref « m1,m2,m3 »)
  const acc = await all<{ email: string; first: string | null; person_ref: string | null }>(db,
    `SELECT u.email, u.first, m.person_ref FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.club_id = ? AND m.status = 'active' AND m.role = 'member' AND instr(',' || REPLACE(m.person_ref, ' ', '') || ',', ?) > 0 LIMIT 1`, clubId, "," + String(m.id) + ",");
  if (acc[0] && mail(acc[0].email)) return { email: acc[0].email, first: acc[0].first || "", via: "account" };
  return null;
}
