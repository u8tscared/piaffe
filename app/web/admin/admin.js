/* Stabl · espace admin (page autonome servie par le Worker sur /admin, API /admin/api/*) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var NB = ' ';

  /* ---------- Formats ---------- */
  function eur(c, cents) {
    var v = (c || 0) / 100;
    return v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: cents || (v % 1) ? 2 : 0, maximumFractionDigits: cents || (v % 1) ? 2 : 0 });
  }
  function num(n) { return (n || 0).toLocaleString('fr-FR'); }
  function day(iso) { return iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; }
  function dayShort(iso) { return iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'; }
  function dt(iso) { return iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'; }
  function ago(iso) {
    if (!iso) return 'jamais';
    var s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 0) return 'dans ' + until(iso);
    if (s < 90) return 'à l’instant';
    if (s < 3600) return 'il y a ' + Math.round(s / 60) + NB + 'min';
    if (s < 86400) return 'il y a ' + Math.round(s / 3600) + NB + 'h';
    var d = Math.round(s / 86400);
    return d < 45 ? 'il y a ' + d + NB + 'j' : day(iso);
  }
  function until(iso) {
    var d = Math.ceil((Date.parse(iso) - Date.now()) / 864e5);
    if (d <= 0) return 'terminé';
    return d === 1 ? '1 jour' : d + ' jours';
  }
  function plural(n, one, many) { return num(n) + NB + (n > 1 ? many : one); }

  /* ---------- Icônes (trait 1,8) ---------- */
  var P = {
    home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
    clubs: '<path d="M3 20V9l9-5 9 5v11"/><path d="M9 20v-6h6v6"/><path d="M3 20h18"/>',
    migr: '<path d="M4 7h12l-3-3"/><path d="M20 17H8l3 3"/>',
    support: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    prosp: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/><path d="M11 8v6M8 11h6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
    journal: '<path d="M6 4h10l3 3v13H6z"/><path d="M9 10h7M9 13h7M9 16h4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    out: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    phone: '<path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2L15.5 12.5l4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 6a2 2 0 0 1 2-2z"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>'
  };
  function ico(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'; }

  /* ---------- API ---------- */
  function api(path, opt) {
    opt = opt || {};
    var h = { 'x-requested-with': 'piaffe' };
    if (opt.json !== undefined) h['content-type'] = 'application/json';
    return fetch(path, { method: opt.method || (opt.json !== undefined ? 'POST' : 'GET'), headers: h, credentials: 'same-origin', body: opt.json !== undefined ? JSON.stringify(opt.json) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (b) {
          if (!r.ok) { var e = new Error((b.error && b.error.message) || 'Erreur ' + r.status); e.status = r.status; e.code = b.error && b.error.code; throw e; }
          return b;
        });
      });
  }

  /* ---------- Messages, confirmation, tiroir ---------- */
  var toastT;
  function toast(msg, bad) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast on' + (bad ? ' bad' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast' + (bad ? ' bad' : ''); }, 3200);
  }
  function fail(e) { toast(e && e.message ? e.message : 'Une erreur est survenue.', true); }

  /** Fenêtre de confirmation. o = {title, text, ok, danger, input:{type,label,value,min,max,placeholder,required}} → Promise<valeur|true|null> */
  function confirmDlg(o) {
    return new Promise(function (res) {
      var d = $('#dlg');
      var inp = o.input ? '<label class="f" style="margin-top:4px">' + esc(o.input.label) + (o.input.type === 'textarea'
        ? '<textarea id="dlg-in" placeholder="' + esc(o.input.placeholder || '') + '">' + esc(o.input.value || '') + '</textarea>'
        : '<input id="dlg-in" type="' + (o.input.type || 'text') + '" value="' + esc(o.input.value == null ? '' : o.input.value) + '"' + (o.input.min != null ? ' min="' + o.input.min + '"' : '') + (o.input.max != null ? ' max="' + o.input.max + '"' : '') + ' placeholder="' + esc(o.input.placeholder || '') + '">') + '</label>' : '';
      d.innerHTML = '<form method="dialog"><h3>' + esc(o.title) + '</h3><p>' + o.text + '</p>' + inp +
        '<div class="end"><button class="btn" value="no" type="submit">Annuler</button><button class="btn ' + (o.danger ? 'danger' : 'pri') + '" value="ok" id="dlg-ok" type="submit">' + esc(o.ok || 'Confirmer') + '</button></div></form>';
      var input = $('#dlg-in', d);
      var okB = $('#dlg-ok', d);
      if (input && o.input.required) { var chk = function () { okB.disabled = !input.value.trim(); }; input.addEventListener('input', chk); chk(); }
      d.onclose = function () {
        if (d.returnValue !== 'ok') return res(null);
        res(input ? input.value.trim() : true);
      };
      d.returnValue = '';
      d.showModal();
      (input || okB).focus();
    });
  }

  var drawerBack = null;
  function openDrawer(html, back) {
    drawerBack = back || null;
    var dr = $('#drawer');
    dr.innerHTML = html;
    dr.classList.add('on'); $('#scrim').classList.add('on');
    dr.setAttribute('aria-hidden', 'false');
    var x = $('.x', dr); if (x) { x.onclick = closeDrawer; x.focus(); }
  }
  function closeDrawer() {
    var dr = $('#drawer');
    if (!dr.classList.contains('on')) return;
    dr.classList.remove('on'); $('#scrim').classList.remove('on'); dr.setAttribute('aria-hidden', 'true');
    if (drawerBack && location.hash !== drawerBack) history.replaceState(null, '', drawerBack);
    drawerBack = null;
  }
  function drawerHead(title, sub, tag) {
    return '<header><div style="min-width:0"><h2>' + esc(title) + '</h2><p>' + (tag || '') + (sub ? ' ' + sub : '') + '</p></div><button class="x" aria-label="Fermer">' + ico('x') + '</button></header>';
  }

  /* ---------- Coque ---------- */
  var NAV = [
    ['dashboard', 'Tableau de bord', 'home'], ['clubs', 'Clubs', 'clubs'], ['migrations', 'Migrations', 'migr'],
    ['support', 'Support', 'support'], ['prospection', 'Prospection', 'prosp'], ['base', 'Base France', 'web'], ['reglages', 'Réglages', 'settings'], ['journal', 'Journal', 'journal']
  ];
  var state = { supportNew: 0 };
  function renderNav(cur) {
    $('#nav').innerHTML = NAV.map(function (n) {
      var pill = n[0] === 'support' && state.supportNew ? '<span class="pill">' + state.supportNew + '</span>' : '';
      return '<a href="#/' + n[0] + '"' + (n[0] === cur ? ' aria-current="page"' : '') + '>' + ico(n[2]) + '<span>' + n[1] + '</span>' + pill + '</a>';
    }).join('');
  }
  function head(title, sub, tools) {
    return '<div class="head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (tools ? '<div class="tools">' + tools + '</div>' : '') + '</div>';
  }
  function skeleton() { return '<div class="card"><div class="skel" style="width:40%"></div><div class="skel"></div><div class="skel" style="width:70%"></div></div>'; }
  function tag(st) { return '<span class="tag ' + esc(st.tone) + '">' + esc(st.label) + '</span>'; }
  var PLAN = { trial: 'Essai', essentiel: 'Essentiel', club: 'Club', domaine: 'Domaine' };
  var STRIPE = { active: 'Actif', trialing: 'En essai', past_due: 'Paiement en retard', unpaid: 'Impayé', canceled: 'Résilié', incomplete: 'Incomplet', paused: 'En pause' };

  /* ---------- Tableau de bord ---------- */
  function vDashboard() {
    return api('/admin/api/dashboard').then(function (d) {
      state.supportNew = d.support_new; renderNav('dashboard');
      var k = d.clubs, sign = d.signups_30d.reduce(function (a, b) { return a + b; }, 0);
      var max = Math.max.apply(null, d.signups_30d.concat([1]));
      var h = head('Tableau de bord', 'Mis à jour ' + dt(d.at).replace(',', ' à'), '<a class="btn" href="#/dashboard" data-reload>Actualiser</a>');
      h += '<div class="grid kpis fade">' +
        kpi('Clubs inscrits', num(k.total), '+' + num(sign) + ' sur 30' + NB + 'jours', 't-navy') +
        kpi('En essai', num(k.essai), plural(d.trials_ending_count, 'finit', 'finissent') + ' sous 7' + NB + 'jours', 't-tm') +
        kpi('Payants', num(k.payant), k.fondateurs ? 'dont ' + plural(k.fondateurs, 'fondateur', 'fondateurs') : 'aucun fondateur', 't-hz') +
        kpi('Revenu mensuel', eur(d.revenue.mrr_cents), 'soit ' + eur(d.revenue.arr_cents) + ' par an', 't-rd') +
        kpi('Impayés', num(d.unpaid_count), k.suspendu ? plural(k.suspendu, 'club suspendu', 'clubs suspendus') : 'aucun club suspendu', d.unpaid_count ? 't-mo' : '') +
        '</div>';
      h += '<div class="grid cols-3 fade" style="margin-top:14px">' +
        card('Essais qui finissent', '#/clubs?etat=essai', d.trials_ending.length ? '<ul class="rows">' + d.trials_ending.map(function (t) {
          return '<li><a class="nm" href="#/clubs/' + esc(t.id) + '">' + esc(t.name) + '</a><span class="r">' + tag(t.state) + '</span></li>';
        }).join('') + '</ul>' : '<p class="empty">Aucun essai ne finit dans les 7 prochains jours.</p>') +
        card('Impayés', '#/clubs?etat=impaye', d.unpaid.length ? '<ul class="rows">' + d.unpaid.map(function (t) {
          return '<li><a class="nm" href="#/clubs/' + esc(t.id) + '">' + esc(t.name) + '</a><span class="r">depuis le ' + dayShort(t.since) + '</span></li>';
        }).join('') + '</ul>' : '<p class="empty">Aucun impayé. Tout le monde est à jour.</p>') +
        card('Migrations en cours', '#/migrations', '<div class="stat-line"><span class="dot ' + (d.migrations.open ? 'warn' : 'ok') + '"></span>En cours<b>' + num(d.migrations.open) + '</b></div>' +
          '<div class="stat-line"><span class="dot ' + (d.migrations.robots_failed_7d ? 'bad' : 'ok') + '"></span>Robots en échec sur 7' + NB + 'jours<b>' + num(d.migrations.robots_failed_7d) + '</b></div>' +
          (d.migrations.recent.length ? '<ul class="rows" style="margin-top:4px">' + d.migrations.recent.slice(0, 3).map(function (m) {
            return '<li><a class="nm" href="#/migrations/' + esc(m.id) + '">' + esc(m.club_name || m.club_id) + '</a><span class="r">' + esc(soft(m.source)) + ' · ' + ago(m.created_at) + '</span></li>';
          }).join('') + '</ul>' : '')) +
        '</div>';
      var m = d.mail, hl = d.health;
      var quota = m.day_cap ? num(m.today) + ' sur ' + num(m.day_cap) + ' aujourd’hui' : num(m.today) + ' aujourd’hui';
      h += '<div class="grid cols-3 fade" style="margin-top:14px">' +
        card('E-mails envoyés', '', '<div class="kpi"><div class="val" style="font-size:26px">' + quota + '</div></div>' +
          (m.day_cap || m.month_cap ? '<div class="gauge ' + m.level + '"><i style="width:' + m.pct + '%"></i></div>' : '') +
          '<div class="stat-line" style="padding-top:2px">Ce mois-ci<b>' + num(m.month) + (m.month_cap ? ' / ' + num(m.month_cap) : '') + '</b></div>' +
          '<div class="stat-line">En attente<b>' + num(m.queued) + '</b></div>' +
          '<div class="stat-line">Échecs et rebonds sur 7' + NB + 'jours<b>' + num(m.failed_7d + m.bounced_7d) + '</b></div>' +
          '<p class="empty" style="font-size:13px;padding-top:2px">' + esc(m.label) + '</p>') +
        card('Santé du service', '', '<div class="stat-line"><span class="dot ' + hl.level + '"></span><b style="margin-left:0">' + (hl.level === 'ok' ? 'Tout fonctionne' : hl.level === 'warn' ? 'À surveiller' : 'Erreurs récentes') + '</b></div>' +
          '<div class="stat-line">Erreurs serveur sur 24' + NB + 'h<b>' + num(hl.errors_24h) + '</b></div>' +
          '<div class="stat-line">Webhooks Stripe en échec<b>' + num(hl.stripe_failed_7d) + '</b></div>' +
          '<div class="stat-line">E-mails en échec<b>' + num(hl.mail_failed_7d) + '</b></div>' +
          '<div class="stat-line">Factures électroniques en erreur<b>' + num(hl.einvoice_errors) + '</b></div>' +
          (hl.last_errors.length ? '<p class="empty mono" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(hl.last_errors[0].message || '') + '">' + esc(hl.last_errors[0].method + ' ' + hl.last_errors[0].path + ' · ' + ago(hl.last_errors[0].at)) + '</p>' : '')) +
        card('Inscriptions sur 30 jours', '', '<div class="kpi"><div class="val" style="font-size:26px">' + plural(sign, 'nouveau club', 'nouveaux clubs') + '</div></div><div class="bars" role="img" aria-label="' + sign + ' inscriptions sur 30 jours">' +
          d.signups_30d.map(function (v, i) { return '<i class="' + (v ? 'on' : '') + '" style="height:' + Math.max(4, Math.round((v / max) * 100)) + '%" title="' + v + '"></i>'; }).join('') +
          '</div><div class="legend"><span>il y a 30' + NB + 'jours</span><span>aujourd’hui</span></div>') +
        '</div>';
      return h;
    });
  }
  function kpi(l, v, s, t) { return '<div class="card kpi ' + (t || '') + '"><div class="lbl">' + l + '</div><div class="val">' + v + '</div><div class="sub">' + s + '</div></div>'; }
  function card(t, more, body) { return '<section class="card"><h2>' + esc(t) + (more ? '<a class="more" href="' + more + '">Tout voir</a>' : '') + '</h2>' + body + '</section>'; }

  /* ---------- Clubs ---------- */
  var FILTERS = [['', 'Tous'], ['essai', 'En essai'], ['payant', 'Payants'], ['impaye', 'Impayés'], ['fondateur', 'Fondateurs'], ['suspendu', 'Suspendus'], ['resilie', 'Résiliés']];
  function vClubs(arg, query) {
    var etat = query.etat || '', q = query.q || '';
    return api('/admin/api/clubs?etat=' + encodeURIComponent(etat) + '&q=' + encodeURIComponent(q)).then(function (d) {
      var h = head('Clubs', plural(d.total, 'club', 'clubs') + (etat || q ? ' pour ce filtre' : ' inscrits'));
      h += '<div class="toolbar"><label class="search">' + ico('search') + '<span class="sr">Rechercher</span><input id="q" type="search" placeholder="Nom, ville, e-mail, identifiant" value="' + esc(q) + '"></label><div class="chips">' +
        FILTERS.map(function (f) { return '<button class="chip" data-etat="' + f[0] + '" aria-pressed="' + (f[0] === etat) + '">' + f[1] + '</button>'; }).join('') + '</div></div>';
      h += '<div class="tbl-wrap fade"><table><thead><tr><th>Club</th><th>État</th><th>Offre</th><th class="num">Adhérents</th><th class="num">Chevaux</th><th>Dernière connexion</th><th>Inscrit le</th><th class="num">Mensuel</th></tr></thead><tbody>' +
        (d.clubs.length ? d.clubs.map(function (c) {
          return '<tr class="clk" data-href="#/clubs/' + esc(c.id) + '"><td><b>' + esc(c.name) + '</b><span class="s">' + esc(c.city || c.owner_email || c.slug) + '</span></td><td>' + tag(c.state) + '</td><td>' + esc(PLAN[c.plan] || c.plan) + (c.founder ? ' <span class="tag gold">Fondateur</span>' : '') + '</td><td class="num">' + num(c.members) + '</td><td class="num">' + num(c.horses) + '</td><td>' + ago(c.last_login) + '</td><td>' + day(c.created_at) + '</td><td class="num">' + (c.mrr_cents ? eur(c.mrr_cents) : '—') + '</td></tr>';
        }).join('') : '<tr><td colspan="8" class="empty" style="padding:22px 14px">Aucun club ne correspond.</td></tr>') + '</tbody></table></div>';
      return { html: h, after: function () {
        var inp = $('#q'), t;
        inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { go('clubs', null, { etat: etat, q: inp.value.trim() }, true); }, 280); });
        if (q) { inp.focus(); inp.setSelectionRange(q.length, q.length); }
        $$('.chip[data-etat]').forEach(function (b) { b.onclick = function () { go('clubs', null, { etat: b.getAttribute('data-etat'), q: inp.value.trim() }); }; });
        if (arg) openClub(arg, '#/clubs' + qs({ etat: etat, q: q }));
      } };
    });
  }

  function openClub(id, back) {
    openDrawer(drawerHead('Chargement…', '') + '<div class="body">' + skeleton() + '</div>', back);
    api('/admin/api/clubs/' + encodeURIComponent(id)).then(function (d) {
      var c = d.club, b = d.billing || {};
      var trialing = c.plan_status !== 'active';
      var h = drawerHead(c.name, esc((c.city ? c.city + ' · ' : '') + c.id), tag(c.state) + (c.founder ? ' <span class="tag gold">Fondateur</span>' : ''));
      h += '<div class="body">';
      if (c.suspended) h += '<div class="msg" style="border-color:#f3b8ae;background:var(--bad-pale)"><b>Club suspendu.</b> ' + esc(c.suspended_reason || '') + '</div>';
      h += '<div class="facts">' +
        fact('Offre', (PLAN[c.plan] || c.plan) + (c.interval ? (c.interval === 'year' ? ', annuel' : ', mensuel') : '')) +
        fact('Stripe', b.status ? (STRIPE[b.status] || b.status) : 'Pas d’abonnement') +
        fact('Fin d’essai', c.plan_status === 'trialing' || c.plan_status === 'unpaid' ? (c.trial_ends_at ? day(c.trial_ends_at) : '—') : '—') +
        fact('Adhérents', num(c.members)) + fact('Chevaux', num(c.horses)) + fact('Dernière connexion', ago(c.last_login)) +
        '</div>';
      h += '<section class="card"><h2>Actions</h2><div class="actions">' +
        (trialing ? '<button class="btn" data-act="essai">Prolonger l’essai</button>' : '') +
        '<button class="btn" data-act="fondateur">' + (c.founder ? 'Retirer l’offre fondateurs' : 'Offrir l’offre fondateurs') + '</button>' +
        '<button class="btn" data-act="vue"' + (c.suspended ? ' disabled' : '') + '>Voir en tant que gérant</button>' +
        '<button class="btn" data-act="reset">Envoyer un lien de réinitialisation</button>' +
        (c.suspended ? '<button class="btn pri" data-act="reactiver">Réactiver le club</button>' : '<button class="btn danger" data-act="suspendre">Suspendre le club</button>') +
        '</div></section>';
      h += '<section class="card"><h2>Fiche</h2><dl class="kv">' +
        kv('Gérant', c.owner_email) + kv('E-mail du club', c.email) + kv('Téléphone', c.phone) + kv('SIRET', c.siret || c.siren) +
        kv('Inscrit le', day(c.created_at)) + kv('Logiciel précédent', c.software) + kv('Revenu mensuel', c.mrr_cents ? eur(c.mrr_cents) + ' HT' : '—') +
        kv('Factures du club', d.club_invoices.count ? plural(d.club_invoices.count, 'facture émise', 'factures émises') + ', ' + eur(d.club_invoices.ttc_cents) + ' TTC' : 'Aucune facture émise') +
        kv('Client Stripe', b.stripe_customer_id ? '<span class="mono">' + esc(b.stripe_customer_id) + '</span>' : '—', true) +
        kv('Parrainage', b.referral_code ? '<span class="mono">' + esc(b.referral_code) + '</span>' : '—', true) +
        '</dl></section>';
      h += '<section class="card"><h2>Accès <span class="tag mut">' + d.users.length + '</span></h2><ul class="rows">' + d.users.map(function (u) {
        return '<li><span class="nm">' + esc([u.first, u.last].filter(Boolean).join(' ') || u.email) + '<span class="s" style="display:block;font-weight:400;color:var(--mut);font-size:13px">' + esc(u.email) + '</span></span><span class="r">' + esc(ROLE[u.role] || u.role) + (u.status !== 'active' ? ' · <span class="tag bad">suspendu</span>' : '') + ' · ' + ago(u.last_login) + '</span></li>';
      }).join('') + '</ul></section>';
      h += '<section class="card"><h2>Migrations</h2>' + (d.migrations.length ? '<ul class="rows">' + d.migrations.map(function (m) {
        return '<li><a class="nm" href="#/migrations/' + esc(m.id) + '">' + esc(soft(m.source)) + '</a><span class="r">' + jobTag(m.status) + ' · ' + (m.totals ? num(m.totals.created + m.totals.updated) + ' lignes · ' : '') + day(m.created_at) + '</span></li>';
      }).join('') + '</ul>' : '<p class="empty">Aucune migration.</p>') +
        (d.incidents.length ? '<p class="empty" style="color:var(--bad)">' + plural(d.incidents.length, 'incident signalé', 'incidents signalés') + ', dernier : ' + esc(d.incidents[0].message) + '</p>' : '') + '</section>';
      h += '<section class="card"><h2>Factures Stabl</h2>' + (d.invoices.length ? '<ul class="rows">' + d.invoices.map(function (i) {
        return '<li><span class="nm">' + esc(i.number || 'Brouillon') + '</span><span class="r">' + eur(i.total_ttc, true) + ' · ' + esc(INV[i.status] || i.status) + ' · ' + day(i.issue_date) + '</span></li>';
      }).join('') + '</ul>' : '<p class="empty">Aucune facture Stabl pour l’instant.</p>') + (b.last_invoice_url ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(b.last_invoice_url) + '">Dernière facture Stripe</a>' : '') + '</section>';
      if (d.journal.length) h += '<section class="card"><h2>Journal admin</h2><ul class="rows">' + d.journal.map(function (j) {
        return '<li><span class="nm">' + esc(ACTION[j.action] || j.action) + '</span><span class="r">' + esc(j.by || '') + ' · ' + dt(j.at) + '</span></li>';
      }).join('') + '</ul></section>';
      h += '</div>';
      openDrawer(h, back);
      $$('[data-act]', $('#drawer')).forEach(function (btn) { btn.onclick = function () { clubAction(btn.getAttribute('data-act'), c, back); }; });
    }).catch(function (e) { closeDrawer(); fail(e); });
  }
  function fact(l, v) { return '<div class="fact"><div class="lbl">' + esc(l) + '</div><div class="val" title="' + esc(v) + '">' + esc(v) + '</div></div>'; }
  function kv(k, v, raw) { return '<dt>' + esc(k) + '</dt><dd>' + (v == null || v === '' ? '—' : raw ? v : esc(v)) + '</dd>'; }
  var ROLE = { owner: 'Gérant titulaire', manager: 'Gérant', staff: 'Employé', coach: 'Coach', member: 'Adhérent', accountant: 'Comptable' };
  var INV = { draft: 'brouillon', issued: 'émise', sent: 'envoyée', partially_paid: 'en partie payée', paid: 'payée', overdue: 'en retard', cancelled: 'annulée' };

  function clubAction(act, c, back) {
    var p, done;
    var nm = '<b>' + esc(c.name) + '</b>';
    if (act === 'essai') {
      p = confirmDlg({ title: 'Prolonger l’essai', text: 'L’essai de ' + nm + ' sera prolongé à partir de sa fin actuelle (ou d’aujourd’hui s’il est fini). Les rappels de fin d’essai repartent de zéro.', ok: 'Prolonger', input: { type: 'number', label: 'Nombre de jours (1 à 90)', value: 14, min: 1, max: 90, required: true } })
        .then(function (v) { return v && api('/admin/api/clubs/' + c.id + '/essai', { json: { days: Number(v), confirm: true } }); });
      done = function (r) { return 'Essai prolongé jusqu’au ' + day(r.trial_ends_at) + '.'; };
    } else if (act === 'fondateur') {
      var on = !c.founder;
      p = confirmDlg({ title: on ? 'Offrir l’offre fondateurs' : 'Retirer l’offre fondateurs', text: on ? nm + ' aura le plan Club au prix fondateur (99' + NB + '€ HT par mois), garanti à vie, à son prochain passage en caisse.' : nm + ' perdra le prix fondateur pour ses prochains abonnements.', ok: on ? 'Offrir' : 'Retirer', danger: !on })
        .then(function (v) { return v && api('/admin/api/clubs/' + c.id + '/fondateur', { json: { founder: on, confirm: true } }); });
      done = function () { return on ? 'Offre fondateurs accordée.' : 'Offre fondateurs retirée.'; };
    } else if (act === 'vue') {
      p = confirmDlg({ title: 'Voir en tant que gérant', text: 'Vous allez ouvrir Stabl comme le gérant de ' + nm + ', en <b>lecture seule</b>, pendant une heure au plus. Un bandeau reste visible et l’accès est inscrit au journal. Votre session admin sera rouverte en quittant la vue.', ok: 'Ouvrir la vue' })
        .then(function (v) { return v && api('/admin/api/clubs/' + c.id + '/vue', { json: { confirm: true } }); });
      done = function (r) { location.href = r.url; return 'Ouverture…'; };
    } else if (act === 'reset') {
      p = confirmDlg({ title: 'Envoyer un lien de réinitialisation', text: 'Le gérant de ' + nm + ' (' + esc(c.owner_email || '') + ') recevra un e-mail pour choisir un nouveau mot de passe. Le lien est valable une heure.', ok: 'Envoyer' })
        .then(function (v) { return v && api('/admin/api/clubs/' + c.id + '/reinitialisation', { json: { confirm: true } }); });
      done = function (r) { return 'Lien envoyé à ' + r.email + '.'; };
    } else if (act === 'suspendre') {
      p = confirmDlg({ title: 'Suspendre le club', text: 'Plus personne ne pourra ouvrir ' + nm + ' (gérants, employés, adhérents), ni ses clés d’API. Les données sont gardées et tout revient à la réactivation.', ok: 'Suspendre', danger: true, input: { type: 'textarea', label: 'Raison (gardée dans le journal)', placeholder: 'Par exemple : impayé depuis 2 mois, demande du gérant…', required: true } })
        .then(function (v) { return v && api('/admin/api/clubs/' + c.id + '/suspendre', { json: { reason: v, confirm: true } }); });
      done = function (r) { return 'Club suspendu (' + plural(r.suspended_users, 'accès', 'accès') + ').'; };
    } else if (act === 'reactiver') {
      p = confirmDlg({ title: 'Réactiver le club', text: 'Les accès suspendus de ' + nm + ' seront rétablis.', ok: 'Réactiver' })
        .then(function (v) { return v && api('/admin/api/clubs/' + c.id + '/reactiver', { json: { confirm: true } }); });
      done = function (r) { return 'Club réactivé (' + plural(r.restored_users, 'accès rétabli', 'accès rétablis') + ').'; };
    }
    p.then(function (r) { if (!r) return; toast(done(r)); if (act !== 'vue') { openClub(c.id, back); refreshBehind(); } }).catch(fail);
  }

  /* ---------- Migrations ---------- */
  var JOB = { open: ['En cours', 'info'], simulated: ['Simulée, à confirmer', 'warn'], committing: ['Import en cours', 'info'], committed: ['Importée', 'ok'], failed: ['En échec', 'bad'], rolled_back: ['Annulée', 'mut'] };
  function jobTag(s) { var j = JOB[s] || [s, 'mut']; return '<span class="tag ' + j[1] + '">' + esc(j[0]) + '</span>'; }
  var migTab = 'sessions';
  function vMigrations(arg) {
    return api('/admin/api/migrations').then(function (d) {
      var failed = d.jobs.filter(function (j) { return j.status === 'failed'; }).length;
      var open = d.jobs.filter(function (j) { return ['open', 'simulated', 'committing'].indexOf(j.status) >= 0; }).length;
      var h = head('Migrations', plural(open, 'migration en cours', 'migrations en cours') + ' · ' + plural(failed, 'en échec', 'en échec') + ' · ' + plural(d.incidents.length, 'incident', 'incidents'));
      var T = [['sessions', 'Sessions', d.jobs.length], ['robot', 'Robot', d.robots.length], ['incidents', 'Incidents', d.incidents.length], ['recettes', 'Recettes par logiciel', d.recipes.length]];
      h += '<div class="tabs" role="tablist">' + T.map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (migTab === t[0]) + '">' + t[1] + ' <span class="tag mut">' + t[2] + '</span></button>'; }).join('') + '</div><div id="migpane" class="fade"></div>';
      return { html: h, after: function () {
        var pane = function () {
          var x = '';
          if (migTab === 'sessions') x = table(['Club', 'Logiciel', 'État', 'Jeux trouvés', 'Lignes trouvées', 'Importées', 'Erreurs', 'Date'], d.jobs.map(function (j) {
            var s = j.summary;
            return { href: '#/migrations/' + j.id, cells: ['<b>' + esc(j.club_name || j.club_id) + '</b>', esc(soft(j.source)), jobTag(j.status), num(s.sets), num(s.found || j.item_count), num(s.imported), s.errors || s.error ? '<span class="tag bad">' + (s.error ? 'échec' : num(s.errors)) + '</span>' : '0', dt(j.created_at)], num: [3, 4, 5, 6] };
          }), 'Aucune migration pour l’instant.');
          else if (migTab === 'robot') x = table(['Club', 'Logiciel', 'Adresse ouverte', 'Ouverte'], d.robots.map(function (r) {
            return { href: r.club_id ? '#/clubs/' + r.club_id : '', cells: ['<b>' + esc(r.club_name || r.club_id) + '</b>', esc(r.logiciel ? soft(r.logiciel) : '—'), '<span class="mono">' + esc(r.origine || '') + '</span>', dt(r.at)] };
          }), 'Aucune session du robot.');
          else if (migTab === 'incidents') x = table(['Club', 'Logiciel', 'Étape', 'Message', 'Capture', 'Date'], d.incidents.map(function (i) {
            return { href: i.club_id ? '#/clubs/' + i.club_id : '', cells: ['<b>' + esc(i.club_name || i.club_id || '—') + '</b>', esc(soft(i.software)), esc(i.step), esc(i.message), i.has_capture ? '<a class="btn sm" target="_blank" rel="noopener" href="/admin/api/incidents/' + esc(i.id) + '/capture">Voir</a>' : '—', dt(i.created_at)] };
          }), 'Aucun incident signalé.');
          else x = '<div class="grid cols-2"><section class="card"><h2>Recettes apprises</h2>' + (d.recipes.length ? '<ul class="rows">' + d.recipes.map(function (r) {
            return '<li><a class="nm" href="#" data-rcp="' + esc(r.software) + '">' + esc(soft(r.software)) + (r.name !== 'defaut' ? ' · ' + esc(r.name) : '') + '</a><span class="r">version ' + r.version + ' · ' + plural(r.clubs, 'club', 'clubs') + ' · ' + day(r.updated_at) + '</span></li>';
          }).join('') + '</ul>' : '<p class="empty">Aucune recette apprise pour l’instant.</p>') + '</section><section class="card"><h2>Par logiciel</h2>' + (d.by_software.length ? '<ul class="rows">' + d.by_software.map(function (s) {
            return '<li><span class="nm">' + esc(soft(s.source)) + '</span><span class="r">' + plural(s.jobs, 'migration', 'migrations') + ' · ' + num(s.committed) + ' importées · ' + num(s.failed) + ' en échec · ' + plural(s.incidents_30d, 'incident', 'incidents') + ' sur 30' + NB + 'j</span></li>';
          }).join('') + '</ul>' : '<p class="empty">Rien pour l’instant.</p>') + '</section></div>';
          $('#migpane').innerHTML = x;
          bindRows($('#migpane'));
          $$('[data-rcp]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); openRecipe(a.getAttribute('data-rcp')); }; });
        };
        $$('[data-tab]').forEach(function (b) { b.onclick = function () { migTab = b.getAttribute('data-tab'); $$('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); pane(); }; });
        pane();
        if (arg) openJob(arg, '#/migrations');
      } };
    });
  }
  function openJob(id, back) {
    openDrawer(drawerHead('Chargement…', '') + '<div class="body">' + skeleton() + '</div>', back);
    api('/admin/api/migrations/' + encodeURIComponent(id)).then(function (d) {
      var j = d.job, s = d.summary;
      var h = drawerHead((j.club_name || j.club_id) + ' · ' + soft(j.source), esc(j.id), jobTag(j.status));
      h += '<div class="body"><div class="facts">' + fact('Jeux trouvés', num(s.sets)) + fact('Lignes reçues', num(j.item_count)) + fact('Importées', num(s.imported)) +
        fact('Erreurs', num(s.errors)) + fact('Avertissements', num(s.warnings)) + fact('Commencée', dt(j.created_at)) + '</div>';
      var can = ['failed', 'open', 'simulated'].indexOf(j.status) >= 0 && j.item_count > 0;
      h += '<section class="card"><h2>Actions</h2><div class="actions"><button class="btn pri" id="relance"' + (can ? '' : ' disabled') + '>Relancer la simulation</button><a class="btn" href="#/clubs/' + esc(j.club_id) + '">Ouvrir le club</a></div>' +
        '<p class="empty" style="font-size:13px">La simulation recalcule le rapport sans rien écrire chez le club. Le gérant confirme ensuite l’import depuis son espace.</p></section>';
      if (d.error) h += '<section class="card"><h2>Diagnostic</h2><div class="msg mono">' + esc(d.error) + '</div></section>';
      var counts = Object.keys(d.counts);
      h += '<section class="card"><h2>Par jeu de données</h2>' + (counts.length ? '<ul class="rows">' + counts.map(function (k) {
        var c = d.counts[k]; return '<li><span class="nm">' + esc(COLL[k] || k) + '</span><span class="r">' + num(c.received) + ' reçues · ' + num(c.created) + ' créées · ' + num(c.updated) + ' mises à jour' + (c.errors ? ' · <span class="tag bad">' + plural(c.errors, 'erreur', 'erreurs') + '</span>' : '') + '</span></li>';
      }).join('') + '</ul>' : (Object.keys(d.items).length ? '<ul class="rows">' + Object.keys(d.items).map(function (k) { return '<li><span class="nm">' + esc(COLL[k] || k) + '</span><span class="r">' + num(d.items[k]) + ' lignes reçues</span></li>'; }).join('') + '</ul>' : '<p class="empty">Pas encore de données reçues.</p>')) + '</section>';
      if (d.errors.length || d.warnings.length) h += '<section class="card"><h2>Lignes à corriger</h2><ul class="rows">' + d.errors.concat(d.warnings).slice(0, 30).map(function (e) {
        return '<li><span class="nm" style="white-space:normal">' + esc(e.message) + '</span><span class="r mono">' + esc((COLL[e.coll] || e.coll) + ' ' + e.external_id) + '</span></li>';
      }).join('') + '</ul></section>';
      if (d.incidents.length) h += '<section class="card"><h2>Incidents du robot</h2><ul class="rows">' + d.incidents.map(function (i) {
        return '<li><span class="nm" style="white-space:normal">' + esc(i.step + ' : ' + i.message) + '</span><span class="r">' + (i.has_capture ? '<a target="_blank" rel="noopener" href="/admin/api/incidents/' + esc(i.id) + '/capture">capture</a> · ' : '') + dt(i.created_at) + '</span></li>';
      }).join('') + '</ul></section>';
      h += '</div>';
      openDrawer(h, back);
      var r = $('#relance');
      if (r) r.onclick = function () {
        confirmDlg({ title: 'Relancer la simulation', text: 'Le rapport de cette migration sera recalculé (rien n’est écrit chez le club). Elle passera à l’état « simulée, à confirmer ».', ok: 'Relancer' })
          .then(function (v) { return v && api('/admin/api/migrations/' + j.id + '/relancer', { json: { confirm: true } }); })
          .then(function (x) { if (!x) return; toast('Simulation relancée : ' + plural(x.summary.found, 'ligne', 'lignes') + ', ' + plural(x.summary.errors, 'erreur', 'erreurs') + '.'); openJob(j.id, back); refreshBehind(); })
          .catch(fail);
      };
    }).catch(function (e) { closeDrawer(); fail(e); });
  }
  function openRecipe(sw) {
    openDrawer(drawerHead(soft(sw), 'Recettes apprises') + '<div class="body">' + skeleton() + '</div>');
    api('/admin/api/recettes/' + encodeURIComponent(sw)).then(function (d) {
      openDrawer(drawerHead(soft(sw), plural(d.versions.length, 'version', 'versions')) + '<div class="body">' + d.versions.map(function (v) {
        return '<section class="card"><h2>' + esc(v.name) + ' <span class="tag mut">v' + v.version + '</span><span class="more" style="color:var(--mut)">' + day(v.created_at) + '</span></h2>' + (v.notes ? '<p>' + esc(v.notes) + '</p>' : '') + '<pre class="msg mono" style="max-height:260px;overflow:auto;margin:0">' + esc(JSON.stringify(v.recipe, null, 2)) + '</pre></section>';
      }).join('') + '</div>');
    }).catch(fail);
  }
  var SOFT = { csv: 'Fichier CSV', kavalog: 'Kavalog', equimondo: 'Equimondo', ffe: 'FFE' };
  function soft(s) { s = String(s || ''); return SOFT[s] || s.charAt(0).toUpperCase() + s.slice(1); }
  var COLL = { members: 'Adhérents', horses: 'Chevaux', staff: 'Équipe', coaches: 'Coachs', forfaits: 'Forfaits', lessons: 'Reprises', halfboard: 'Demi-pensions', care: 'Soins', contracts: 'Contrats', competitions: 'Concours', invoices: 'Factures', payments: 'Paiements', stock: 'Stock' };

  /* ---------- Support ---------- */
  var SUP = { nouveau: ['Nouveau', 'bad'], en_cours: ['En cours', 'warn'], traite: ['Traité', 'ok'] };
  function supTag(s) { var x = SUP[s] || [s, 'mut']; return '<span class="tag ' + x[1] + '">' + x[0] + '</span>'; }
  function vSupport(arg, query) {
    var etat = query.etat || '';
    return api('/admin/api/support?etat=' + encodeURIComponent(etat)).then(function (d) {
      state.supportNew = d.counts.nouveau || 0; renderNav('support');
      var all = (d.counts.nouveau || 0) + (d.counts.en_cours || 0) + (d.counts.traite || 0);
      var h = head('Support', 'Messages du formulaire de contact du site et de l’appli. Répondez depuis votre messagerie.');
      h += '<div class="toolbar"><div class="chips">' + [['', 'Tous', all], ['nouveau', 'Nouveaux', d.counts.nouveau], ['en_cours', 'En cours', d.counts.en_cours], ['traite', 'Traités', d.counts.traite]].map(function (f) {
        return '<button class="chip" data-etat="' + f[0] + '" aria-pressed="' + (f[0] === etat) + '">' + f[1] + '<b>' + num(f[2] || 0) + '</b></button>';
      }).join('') + '</div></div>';
      h += table(['De', 'Club', 'Message', 'Source', 'Reçu', 'Statut'], d.messages.map(function (m) {
        return { href: '#/support/' + m.id, cells: ['<b>' + esc(m.name || m.email) + '</b><span class="s">' + esc(m.email) + '</span>', esc(m.club_name || '—'), '<b>' + esc(m.subject || 'Sans objet') + '</b><span class="s" style="max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(m.message) + '</span>', m.source === 'app' ? 'Appli' : 'Site', ago(m.created_at), supTag(m.status)] };
      }), etat ? 'Aucun message dans cette catégorie.' : 'Aucun message pour l’instant. Le formulaire de contact envoie ses messages ici.');
      return { html: h, after: function () {
        $$('.chip[data-etat]').forEach(function (b) { b.onclick = function () { go('support', null, { etat: b.getAttribute('data-etat') }); }; });
        bindRows(document);
        if (arg) { var m = d.messages.filter(function (x) { return x.id === arg; })[0]; if (m) openMessage(m, '#/support' + qs({ etat: etat })); }
      } };
    });
  }
  function openMessage(m, back) {
    var subj = 'Re: ' + (m.subject || 'Votre message à Stabl');
    var h = drawerHead(m.subject || 'Sans objet', esc((m.name ? m.name + ' · ' : '') + m.email + ' · ' + dt(m.created_at)), supTag(m.status));
    h += '<div class="body"><div class="msg">' + esc(m.message) + '</div>' +
      '<dl class="kv">' + kv('Club', m.club_name) + kv('Téléphone', m.phone) + kv('Source', m.source === 'app' ? 'Appli (compte connecté)' : 'Site stablapp.fr') + '</dl>' +
      '<div class="actions"><a class="btn pri" href="mailto:' + esc(m.email) + '?subject=' + encodeURIComponent(subj) + '">Répondre par e-mail</a>' +
      (m.status !== 'en_cours' ? '<button class="btn" data-st="en_cours">Marquer en cours</button>' : '') + (m.status !== 'traite' ? '<button class="btn" data-st="traite">Marquer traité</button>' : '') + (m.status !== 'nouveau' ? '<button class="btn" data-st="nouveau">Remettre en nouveau</button>' : '') +
      (m.club_id ? '<a class="btn" href="#/clubs/' + esc(m.club_id) + '">Ouvrir le club</a>' : '') + '</div>' +
      '<label class="f">Note interne<textarea id="note" placeholder="Ce qui a été fait, à qui c’est confié…">' + esc(m.note || '') + '</textarea></label><div><button class="btn" id="savenote">Enregistrer la note</button></div></div>';
    openDrawer(h, back);
    var save = function (body, msg) { api('/admin/api/support/' + m.id, { method: 'PATCH', json: body }).then(function () { toast(msg); closeDrawer(); refreshBehind(); }).catch(fail); };
    $$('[data-st]', $('#drawer')).forEach(function (b) { b.onclick = function () { save({ status: b.getAttribute('data-st') }, 'Statut mis à jour.'); }; });
    $('#savenote').onclick = function () { save({ note: $('#note').value }, 'Note enregistrée.'); };
  }

  /* ---------- Prospection : la tournée de Lyon ---------- */
  // Statuts pensés pour le terrain : on appelle d'abord, on rappelle, puis on passe sur place.
  var PST = [['a_appeler', 'À appeler', 'info', '#3a86ef'], ['appele', 'Appelé', 'rd', '#8262f0'], ['rappeler', 'À rappeler', 'warn', '#ef9f2c'],
    ['visite_prevue', 'Visite prévue', 'gold', '#d4a20b'], ['interesse', 'Intéressé', 'ok', '#11864f'], ['pas_interesse', 'Pas intéressé', 'mut', '#b4b9c8'], ['client', 'Client', 'navy', '#0a1636']];
  function pst(s) { return PST.filter(function (p) { return p[0] === s; })[0] || [s, s, 'mut', '#b4b9c8']; }
  function pName(s) { return pst(s)[1]; }
  function pTag(s) { var p = pst(s); return '<span class="tag ' + p[2] + '">' + esc(p[1]) + '</span>'; }
  var SECT = {
    lyon: ['Lyon et première couronne', 'Dans Lyon ou juste à côté'],
    ouest: ['Ouest', 'Tassin, Lentilly, Lissieu, Pierres Dorées'],
    nord: ['Nord', 'Monts d’Or, Val de Saône, Dombes'],
    dombes: ['Nord-Est', 'Miribel, Côtière, plaine de l’Ain'],
    est: ['Est', 'Genas, Saint-Priest, Nord-Isère'],
    sud_est: ['Sud', 'Chandieu, Ozon, Vienne'],
    sud_ouest: ['Sud-Ouest', 'Vallée du Garon, Mornant, Monts du Lyonnais'],
    autre: ['Ajoutés à la main', 'Hors annuaire FFE']
  };
  var SECT_ORDER = ['lyon', 'ouest', 'nord', 'dombes', 'est', 'sud_est', 'sud_ouest', 'autre'];
  var FFE_ST = { CLAG: 'Club agréé FFE (établissement professionnel)', CLAF: 'Club affilié FFE (association)', ORAG: 'Organisateur agréé FFE', ORAF: 'Organisateur affilié FFE', EC: 'Écurie de compétition FFE' };
  var FFE_LAB = { ecole_francaise: 'École Française d’Équitation', PCF: 'Poney Club de France', CCF: 'Cheval Club de France', BEA: 'Bien-être animal', EHMENT: 'Équi Handi Mental', centre_tourisme: 'Centre de tourisme équestre' };
  function kindName(k) { return k === 'club' ? 'Club' : k === 'ecurie' ? 'Écurie' : 'À préciser'; }
  function telHref(t) { return 'tel:' + String(t || '').replace(/[^0-9+]/g, '').replace(/^0/, '+33'); }
  function mapsHref(p) {
    var dest = p.address ? [p.address, p.postcode, p.city].filter(Boolean).join(' ') : (p.lat ? p.lat + ',' + p.lng : p.city || p.name);
    return 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + encodeURIComponent(dest);
  }
  function siteName(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''); }
  /* Dates de rappel et de visite : heure de Paris, « AAAA-MM-JJTHH:MM ». */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localStr(d, withTime) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + (withTime ? 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : ''); }
  function parseLocal(s) { if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 9, m[5] ? +m[5] : 0) : null; }
  function dayDiff(d) { var a = new Date(); a.setHours(0, 0, 0, 0); var b = new Date(d); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); }
  function when(s) {
    var d = parseLocal(s); if (!d) return '';
    var n = dayDiff(d), t = /T\d/.test(s) ? ' à ' + pad(d.getHours()) + 'h' + pad(d.getMinutes()) : '';
    var w = n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 1 && n < 7 ? d.toLocaleDateString('fr-FR', { weekday: 'long' }) : d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    return w + t;
  }
  function late(s) { var d = parseLocal(s); return !!d && d.getTime() < Date.now() - 30 * 60e3; }
  function nextStep(p) {
    if (p.visit_at && p.status === 'visite_prevue') return '<span class="due' + (late(p.visit_at) ? ' late' : '') + '">Visite ' + esc(when(p.visit_at)) + '</span>';
    if (p.callback_at && p.status === 'rappeler') return '<span class="due' + (late(p.callback_at) ? ' late' : '') + '">Rappel ' + esc(when(p.callback_at)) + '</span>';
    return '';
  }
  function tomorrow10() { var d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return localStr(d, true); }

  var PROSP_VIEWS = [['tournee', 'Tournées'], ['liste', 'Liste'], ['carte', 'Carte']];
  function vProspection(arg, query) {
    var vue = query.vue || 'tournee', st = query.statut || '', typ = query.type || '', dist = query.dist || '', q = query.q || '';
    return api('/admin/api/prospects').then(function (d) {
      var all = d.prospects, ql = q.toLowerCase(), qd = q.replace(/[^0-9]/g, '');
      var c = {}; PST.forEach(function (p) { c[p[0]] = 0; }); all.forEach(function (p) { c[p.status] = (c[p.status] || 0) + 1; });
      var due = all.filter(function (p) { return (p.status === 'rappeler' && p.callback_at && dayDiff(parseLocal(p.callback_at)) <= 0) || (p.status === 'visite_prevue' && p.visit_at && dayDiff(parseLocal(p.visit_at)) <= 0); });
      var soon = all.filter(function (p) { return (p.status === 'rappeler' && p.callback_at) || (p.status === 'visite_prevue' && p.visit_at); })
        .sort(function (a, b) { return String(a.status === 'rappeler' ? a.callback_at : a.visit_at).localeCompare(String(b.status === 'rappeler' ? b.callback_at : b.visit_at)); });
      var list = all.filter(function (p) {
        if (st && p.status !== st) return false;
        if (typ && p.kind !== typ) return false;
        if (dist && !(p.km != null && p.km <= +dist)) return false;
        if (ql && !((p.name + ' ' + (p.city || '') + ' ' + (p.contact_name || '') + ' ' + (p.email || '')).toLowerCase().indexOf(ql) >= 0 || (qd.length >= 4 && String(p.phone || '').replace(/\D/g, '').indexOf(qd) >= 0))) return false;
        return true;
      });
      var contacted = all.filter(function (p) { return p.status !== 'a_appeler'; }).length;
      var ffe = all.filter(function (p) { return p.ffe_number; }).length;
      var h = head('Prospection', ffe ? 'La tournée de Lyon : ' + plural(ffe, 'structure', 'structures') + ' de l’annuaire FFE à moins de 35' + NB + 'km. On appelle d’abord, puis on passe sur place.' : 'Centres équestres à démarcher. Rien ne part tout seul : vous appelez et vous notez.',
        '<button class="btn" id="imp">Importer un CSV</button><button class="btn pri" id="add">Ajouter un centre</button>');
      h += '<div class="grid kpis fade">' +
        pk('a_appeler', 'À appeler', c.a_appeler, plural(contacted, 'déjà contacté', 'déjà contactés') + ' sur ' + num(all.length), 't-tm') +
        pk('rappeler', 'À rappeler', c.rappeler, due.filter(function (p) { return p.status === 'rappeler'; }).length ? plural(due.filter(function (p) { return p.status === 'rappeler'; }).length, 'rappel', 'rappels') + ' pour aujourd’hui' : 'rien pour aujourd’hui', 't-mo') +
        pk('visite_prevue', 'Visites prévues', c.visite_prevue, soon.filter(function (p) { return p.status === 'visite_prevue'; })[0] ? 'prochaine ' + when(soon.filter(function (p) { return p.status === 'visite_prevue'; })[0].visit_at) : 'aucune pour l’instant', 't-rd') +
        pk('interesse', 'Intéressés', c.interesse, c.client ? plural(c.client, 'client signé', 'clients signés') : 'aucun client signé pour l’instant', 't-hz') +
        pk('pas_interesse', 'Pas intéressés', c.pas_interesse, c.appele ? plural(c.appele, 'appel sans résultat noté', 'appels sans résultat noté') : 'chaque appel a un résultat', '') +
        '</div>';
      if (soon.length) {
        h += '<section class="card fade agenda" style="margin-top:14px"><h2>À faire' + (due.length ? ' <span class="tag warn">' + plural(due.length, 'pour aujourd’hui', 'pour aujourd’hui') + '</span>' : '') + '</h2><ul class="rows">' +
          soon.slice(0, 8).map(function (p) {
            return '<li><a class="nm" href="#/prospection/' + esc(p.id) + qs(query) + '">' + esc(p.name) + '</a><span class="s-city">' + esc(p.city || '') + '</span><span class="r">' + nextStep(p) +
              (p.phone ? ' <a class="btn sm" href="' + telHref(p.phone) + '">Appeler</a>' : '') + '</span></li>';
          }).join('') + '</ul>' + (soon.length > 8 ? '<p class="empty">et ' + (soon.length - 8) + ' autres : filtrez sur « À rappeler » ou « Visite prévue ».</p>' : '') + '</section>';
      }
      h += '<div class="toolbar ptool" style="margin-top:16px"><div class="seg" role="tablist" aria-label="Affichage">' + PROSP_VIEWS.map(function (v) {
        return '<button role="tab" data-vue="' + v[0] + '" aria-selected="' + (v[0] === vue) + '">' + v[1] + '</button>';
      }).join('') + '</div><label class="search">' + ico('search') + '<span class="sr">Rechercher</span><input id="q" type="search" placeholder="Nom, commune, contact, téléphone" value="' + esc(q) + '"></label></div>';
      h += '<div class="toolbar ptool"><div class="chips">' + [['', 'Tous', all.length]].concat(PST.map(function (p) { return [p[0], p[1], c[p[0]] || 0]; })).map(function (f) {
        return '<button class="chip" data-f="statut" data-v="' + f[0] + '" aria-pressed="' + (f[0] === st) + '">' + (f[0] ? '<i class="sd" style="background:' + pst(f[0])[3] + '"></i>' : '') + f[1] + '<b>' + num(f[2]) + '</b></button>';
      }).join('') + '</div></div>';
      h += '<div class="toolbar ptool"><div class="chips">' + [['', 'Clubs et écuries'], ['club', 'Clubs'], ['ecurie', 'Écuries et organisateurs']].map(function (f) {
        return '<button class="chip" data-f="type" data-v="' + f[0] + '" aria-pressed="' + (f[0] === typ) + '">' + f[1] + '</button>';
      }).join('') + '</div><div class="chips">' + [['', 'Jusqu’à 35 km'], ['25', 'Moins de 25 km'], ['15', 'Moins de 15 km']].map(function (f) {
        return '<button class="chip" data-f="dist" data-v="' + f[0] + '" aria-pressed="' + (f[0] === dist) + '">' + f[1] + '</button>';
      }).join('') + '</div></div>';
      h += '<p class="count">' + plural(list.length, 'fiche', 'fiches') + (list.length !== all.length ? ' sur ' + num(all.length) : '') + '</p>';
      if (!all.length) h += '<div class="card"><p class="empty">Aucun prospect. Importez un fichier CSV (colonnes nom, ville, e-mail, source) ou ajoutez un centre.</p></div>';
      else if (!list.length) h += '<div class="card"><p class="empty">Aucune fiche ne correspond à ces filtres.</p></div>';
      else if (vue === 'liste') h += prospList(list, query);
      else if (vue === 'carte') h += prospMap(list, all, query);
      else h += prospTours(list, all, query, !!(st || q));
      return { html: h, after: function () {
        var inp = $('#q'), t;
        var nextQ = function (k, v) { var o = { vue: vue === 'tournee' ? '' : vue, statut: st, type: typ, dist: dist, q: inp.value.trim() }; o[k] = v; if (o.vue === 'tournee') o.vue = ''; return o; };
        inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { go('prospection', null, nextQ('q', inp.value.trim()), true); }, 250); });
        if (q) { inp.focus(); inp.setSelectionRange(q.length, q.length); }
        $$('.chip[data-f]').forEach(function (b) { b.onclick = function () { var f = b.getAttribute('data-f'); go('prospection', null, nextQ(f === 'statut' ? 'statut' : f, b.getAttribute('data-v'))); }; });
        $$('.kpi[data-st]').forEach(function (b) { b.onclick = function () { go('prospection', null, nextQ('statut', b.getAttribute('data-st') === st ? '' : b.getAttribute('data-st'))); }; });
        $$('.seg [data-vue]').forEach(function (b) { b.onclick = function () { go('prospection', null, nextQ('vue', b.getAttribute('data-vue'))); }; });
        $$('.more-btn').forEach(function (b) { b.onclick = function () { var u = b.previousElementSibling; u.hidden = !u.hidden; b.textContent = u.hidden ? 'Voir les ' + u.children.length + ' autres' : 'Replier'; }; });
        $$('select[data-pst]').forEach(function (s) {
          s.onclick = function (e) { e.stopPropagation(); };
          s.onchange = function () { quickStatus(s.getAttribute('data-pst'), s.value); };
        });
        $$('[data-open]').forEach(function (el) {
          el.addEventListener('click', function (e) { if (e.target.closest('a,button,select')) return; location.hash = '#/prospection/' + el.getAttribute('data-open') + qs(query); });
          el.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); location.hash = '#/prospection/' + el.getAttribute('data-open') + qs(query); } });
        });
        bindRows(document);
        $('#add').onclick = function () { prospectForm(null); };
        $('#imp').onclick = importForm;
        if (arg) openProspect(arg, '#/prospection' + qs(query));
      } };
    });
  }
  function pk(s, l, v, sub, t) { return '<button type="button" class="card kpi ' + (t || '') + '" data-st="' + s + '"><div class="lbl">' + l + '</div><div class="val">' + num(v || 0) + '</div><div class="sub">' + esc(sub) + '</div></button>'; }
  /** Changer le statut depuis la liste ; « À rappeler » et « Visite prévue » demandent une date. */
  function quickStatus(id, s) {
    if (s === 'rappeler' || s === 'visite_prevue') { location.hash = '#/prospection/' + id + qs(parse().query); return refreshBehind(); }
    api('/admin/api/prospects/' + id + '/events', { json: { kind: 'note', status: s } }).then(function () { toast('Statut : ' + pName(s) + '.'); refreshBehind(); }).catch(fail);
  }
  function pRow(p, query) {
    return '<li class="pr" data-open="' + esc(p.id) + '" tabindex="0"><i class="sd" style="background:' + pst(p.status)[3] + '" title="' + esc(pName(p.status)) + '"></i>' +
      '<div class="who"><b>' + esc(p.name) + '</b><span>' + esc(p.city || '—') + (p.km != null ? ' · ' + String(p.km).replace('.', ',') + NB + 'km' : '') + ' · ' + kindName(p.kind) + (p.contact_name ? ' · ' + esc(p.contact_name) : '') + '</span>' + (nextStep(p) ? '<span>' + nextStep(p) + '</span>' : '') + '</div>' +
      '<div class="act">' + (p.status !== 'a_appeler' ? pTag(p.status) : '') + (p.phone ? '<a class="btn sm call" href="' + telHref(p.phone) + '" aria-label="Appeler ' + esc(p.name) + '">' + ico('phone') + '<span>Appeler</span></a>' : '<span class="tag mut">Pas de numéro</span>') + '</div></li>';
  }
  function prospTours(list, all, query, full) {
    var groups = {};
    list.forEach(function (p) { var k = SECT[p.sector] ? p.sector : 'autre'; (groups[k] = groups[k] || []).push(p); });
    return '<div class="tours fade">' + SECT_ORDER.filter(function (k) { return groups[k]; }).map(function (k) {
      var g = groups[k], whole = all.filter(function (p) { return (SECT[p.sector] ? p.sector : 'autre') === k; });
      var done = whole.filter(function (p) { return p.status !== 'a_appeler'; }).length, hot = whole.filter(function (p) { return p.status === 'interesse' || p.status === 'visite_prevue' || p.status === 'client'; }).length;
      var towns = {}; g.forEach(function (p) { if (p.city) towns[p.city] = (towns[p.city] || 0) + 1; });
      var top = Object.keys(towns).sort(function (a, b) { return towns[b] - towns[a]; }).slice(0, 4).join(', ');
      var kms = g.filter(function (p) { return p.km != null; }).map(function (p) { return p.km; });
      return '<section class="card tour"><header><div><h2>' + esc(SECT[k][0]) + '</h2><p>' + esc(top || SECT[k][1]) + (kms.length ? ' · de ' + Math.round(Math.min.apply(null, kms)) + ' à ' + Math.round(Math.max.apply(null, kms)) + NB + 'km' : '') + '</p></div>' +
        '<div class="tour-n"><b>' + num(g.length) + '</b><span>' + (g.length > 1 ? 'fiches' : 'fiche') + '</span></div></header>' +
        '<div class="prog" title="' + done + ' contactés sur ' + whole.length + '"><i style="width:' + (whole.length ? Math.round(done / whole.length * 100) : 0) + '%"></i></div>' +
        '<p class="prog-l">' + plural(done, 'contacté', 'contactés') + ' sur ' + num(whole.length) + (hot ? ' · <b>' + plural(hot, 'piste chaude', 'pistes chaudes') + '</b>' : '') + '</p>' +
        '<ul class="plist">' + g.map(function (p, i) { return (!full && i === 8 ? '</ul><ul class="plist more" hidden>' : '') + pRow(p, query); }).join('') + '</ul>' +
        (!full && g.length > 8 ? '<button type="button" class="btn sm more-btn">Voir les ' + (g.length - 8) + ' autres</button>' : '') + '</section>';
    }).join('') + '</div>';
  }
  function prospList(list, query) {
    return table(['Centre', 'Commune', 'Distance', 'Type', 'Téléphone', 'Statut', 'Prochaine étape', 'Dernier contact'], list.map(function (p) {
      return { href: '#/prospection/' + p.id + qs(query), num: [2], cells: ['<b>' + esc(p.name) + '</b>' + (p.contact_name ? '<span class="s">' + esc(p.contact_name) + '</span>' : ''), esc(p.city || '—'), p.km != null ? String(p.km).replace('.', ',') + NB + 'km' : '—', kindName(p.kind),
        p.phone ? '<a class="nw" href="' + telHref(p.phone) + '">' + esc(p.phone) + '</a>' : '—',
        '<select data-pst="' + esc(p.id) + '" aria-label="Statut de ' + esc(p.name) + '" class="sel-sm">' + PST.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === p.status ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>',
        nextStep(p) || '—', p.last_contact_at ? ago(p.last_contact_at) : '—'] };
    }), 'Aucune fiche.');
  }
  /** Carte sans fond de carte : Lyon au centre, cercles de 10, 20 et 30 km, un point par fiche. */
  function prospMap(list, all, query) {
    var C = [45.764, 4.8357], R = 36, S = 300, k = S / R, cos = Math.cos(C[0] * Math.PI / 180);
    var xy = function (p) { return [S + (p.lng - C[1]) * 111.32 * cos * k, S - (p.lat - C[0]) * 110.57 * k]; };
    var g = '<svg viewBox="0 0 ' + 2 * S + ' ' + 2 * S + '" class="pmap" role="img" aria-label="Carte des fiches autour de Lyon">';
    g += '<defs><radialGradient id="pg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e7ecff"/><stop offset="1" stop-color="#f6f7fb"/></radialGradient></defs><circle cx="' + S + '" cy="' + S + '" r="' + (S - 2) + '" fill="url(#pg)"/>';
    [10, 20, 30].forEach(function (r) { g += '<circle cx="' + S + '" cy="' + S + '" r="' + r * k + '" fill="none" stroke="#c9d2ee" stroke-dasharray="3 5"/><text x="' + (S + 4) + '" y="' + (S - r * k - 4) + '" class="ml">' + r + ' km</text>'; });
    [['N', S, 18], ['S', S, 2 * S - 8], ['O', 10, S + 5], ['E', 2 * S - 18, S + 5]].forEach(function (t) { g += '<text x="' + t[1] + '" y="' + t[2] + '" class="mc">' + t[0] + '</text>'; });
    g += '<g class="mdots">' + list.filter(function (p) { return p.lat; }).sort(function (a, b) { return a.status === 'a_appeler' ? -1 : b.status === 'a_appeler' ? 1 : 0; }).map(function (p) {
      var c = xy(p), hot = p.status !== 'a_appeler' && p.status !== 'pas_interesse';
      return '<a href="#/prospection/' + esc(p.id) + qs(query) + '"><circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (hot ? 7 : 5.5) + '" fill="' + pst(p.status)[3] + '" stroke="#fff" stroke-width="1.5"><title>' + esc(p.name + ' · ' + (p.city || '') + ' · ' + pName(p.status)) + '</title></circle></a>';
    }).join('') + '</g>';
    g += '<circle cx="' + S + '" cy="' + S + '" r="6" fill="#0a1636"/><text x="' + (S + 10) + '" y="' + (S + 4) + '" class="mlyon">Lyon</text></svg>';
    var noGeo = list.filter(function (p) { return !p.lat; }).length;
    return '<section class="card fade mapcard">' + g + '<div class="mleg">' + PST.map(function (p) { return '<span><i class="sd" style="background:' + p[3] + '"></i>' + p[1] + '</span>'; }).join('') + '</div>' +
      '<p class="empty">Touchez un point pour ouvrir la fiche. Distances à vol d’oiseau depuis la place Bellecour.' + (noGeo ? ' ' + plural(noGeo, 'fiche sans position n’apparaît', 'fiches sans position n’apparaissent') + ' pas.' : '') + '</p></section>';
  }

  /* Fiche d'un centre : appeler, noter l'appel, prévoir le rappel ou la visite, journal. */
  function openProspect(id, back) {
    api('/admin/api/prospects/' + id).then(function (d) {
      var p = d.prospect, lab = String(p.labels || '').split('|').map(function (x) { return FFE_LAB[x]; }).filter(Boolean);
      var h = drawerHead(p.name, esc([p.city, p.km != null ? String(p.km).replace('.', ',') + NB + 'km de Lyon' : ''].filter(Boolean).join(' · ')), pTag(p.status) + ' <span class="tag">' + kindName(p.kind) + '</span>');
      h += '<div class="body">';
      h += '<div class="actions big">' + (p.phone ? '<a class="btn pri" href="' + telHref(p.phone) + '">' + ico('phone') + 'Appeler ' + esc(p.phone) + '</a>' : '') + (p.phone2 ? '<a class="btn" href="' + telHref(p.phone2) + '">' + ico('phone') + esc(p.phone2) + '</a>' : '') +
        '<a class="btn" href="' + mapsHref(p) + '" target="_blank" rel="noopener">' + ico('pin') + 'Itinéraire</a>' + (p.website ? '<a class="btn" href="' + esc(p.website) + '" target="_blank" rel="noopener">' + ico('web') + 'Site</a>' : '') +
        (p.email ? '<a class="btn" href="mailto:' + esc(p.email) + '">Écrire</a>' : '') + '</div>';
      var fact = function (l, v, cls) { return '<div class="fact' + (cls ? ' ' + cls : '') + '"><div class="lbl">' + l + '</div><div class="val">' + v + '</div></div>'; };
      h += '<div class="facts">' + fact('Prochaine étape', nextStep(p) || (p.status === 'a_appeler' ? 'Premier appel' : '—')) + fact('Appels passés', num(p.calls || 0)) + fact('Dernier contact', p.last_contact_at ? ago(p.last_contact_at) : 'jamais') + '</div>';
      // Noter l'appel
      var tmpl = { kind: 'appel', status: p.status === 'a_appeler' ? '' : p.status };
      h += '<section class="card note-call"><h2>Noter</h2><div class="seg seg-sm" role="radiogroup" aria-label="Type">' + [['appel', 'Un appel'], ['visite', 'Une visite'], ['note', 'Une note']].map(function (k) {
        return '<button type="button" role="radio" data-kind="' + k[0] + '" aria-checked="' + (k[0] === tmpl.kind) + '">' + k[1] + '</button>';
      }).join('') + '</div>' +
        '<p class="lbl-s">Résultat</p><div class="outs">' + [['noresp', 'Pas de réponse', '#ef9f2c']].concat(PST.filter(function (x) { return x[0] !== 'a_appeler'; }).map(function (x) { return [x[0], x[1], x[3]]; })).map(function (o) {
          return '<button type="button" class="chip" data-out="' + o[0] + '" aria-pressed="false"><i class="sd" style="background:' + o[2] + '"></i>' + o[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="form-row" id="dates"><label class="f" id="cb-l" hidden>Rappeler le<input type="datetime-local" id="cb" value="' + esc(p.callback_at && p.callback_at.length > 10 ? p.callback_at : tomorrow10()) + '"></label>' +
        '<label class="f" id="vi-l" hidden>Visite le<input type="datetime-local" id="vi" value="' + esc(p.visit_at && p.visit_at.length > 10 ? p.visit_at : '') + '"></label></div>' +
        '<label class="f">Ce qui a été dit<textarea id="ntext" placeholder="Qui a répondu, nombre de chevaux et de cavaliers, logiciel actuel, ce qui coince…"></textarea></label>' +
        '<label class="f">Personne à demander<input type="text" id="ncontact" value="' + esc(p.contact_name || '') + '" placeholder="Prénom, rôle (gérant, moniteur…)"></label>' +
        '<div class="actions"><button class="btn pri" id="nsave" type="button">Enregistrer</button></div></section>';
      // Infos
      h += '<section class="card"><h2>Infos</h2><dl class="kv">' +
        (p.address ? kvp('Adresse', esc([p.address, [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', '))) : (p.city ? kvp('Commune', esc(p.city)) : '')) +
        (p.phone ? kvp('Téléphone', '<a href="' + telHref(p.phone) + '">' + esc(p.phone) + '</a>' + (p.phone2 ? ' · <a href="' + telHref(p.phone2) + '">' + esc(p.phone2) + '</a>' : '')) : '') +
        (p.website ? kvp('Site', '<a href="' + esc(p.website) + '" target="_blank" rel="noopener">' + esc(siteName(p.website)) + '</a>') : '') +
        (p.email ? kvp('E-mail', '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>') : '') +
        (p.ffe_status ? kvp('FFE', esc(FFE_ST[p.ffe_status] || p.ffe_status) + (p.ffe_number ? ' · n°' + NB + esc(p.ffe_number) : '')) : '') +
        (lab.length ? kvp('Labels FFE', lab.map(function (l) { return '<span class="tag">' + esc(l) + '</span>'; }).join(' ')) : '') +
        (p.source ? kvp('Source', esc(p.source)) : '') + '</dl>' +
        '<label class="f" style="margin-top:12px">Notes permanentes<textarea id="pnotes" placeholder="Ce qu’il faut savoir avant d’appeler ou d’y aller">' + esc(p.notes || '') + '</textarea></label>' +
        '<div class="actions" style="margin-top:8px"><button class="btn sm" id="psave" type="button">Enregistrer les notes</button><button class="btn sm" id="pedit" type="button">Modifier la fiche</button></div></section>';
      // Journal
      h += '<section class="card"><h2>Journal</h2>' + (d.events.length ? '<ol class="tl">' + d.events.map(function (e) {
        var k = { appel: 'Appel', visite: 'Visite', note: e.text ? 'Note' : 'Statut' }[e.kind] || e.kind;
        return '<li><i class="sd" style="background:' + pst(e.status)[3] + '"></i><div><b>' + k + '</b>' + (e.status ? ' · ' + esc(pName(e.status)) : '') + '<span class="tl-at">' + dt(e.at) + (e.by_name || e.by_email ? ' · ' + esc(e.by_name || e.by_email) : '') + '</span>' + (e.text ? '<p>' + esc(e.text) + '</p>' : '') + '</div></li>';
      }).join('') + '</ol>' : '<p class="empty">Rien pour l’instant. Le premier appel apparaîtra ici.</p>') + '</section>';
      h += '</div>';
      openDrawer(h, back);
      var dr = $('#drawer'), kind = tmpl.kind, out = '';
      var sync = function () {
        var st = out === 'noresp' ? 'rappeler' : out;
        $('#cb-l', dr).hidden = st !== 'rappeler'; $('#vi-l', dr).hidden = st !== 'visite_prevue';
        if (st === 'visite_prevue' && !$('#vi', dr).value) { var v = new Date(); v.setDate(v.getDate() + 2); v.setHours(14, 0, 0, 0); $('#vi', dr).value = localStr(v, true); }
      };
      $$('[data-kind]', dr).forEach(function (b) { b.onclick = function () { kind = b.getAttribute('data-kind'); $$('[data-kind]', dr).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); $$('[data-out=noresp]', dr)[0].hidden = kind !== 'appel'; if (kind !== 'appel' && out === 'noresp') { out = ''; $$('[data-out]', dr).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); } sync(); }; });
      $$('[data-out]', dr).forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-out'); out = out === v ? '' : v; $$('[data-out]', dr).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-out') === out)); }); sync(); }; });
      $('#nsave', dr).onclick = function () {
        var st = out === 'noresp' ? 'rappeler' : out, text = $('#ntext', dr).value.trim();
        if (out === 'noresp') text = 'Pas de réponse' + (text ? '. ' + text : '');
        if (!st && !text) return toast(kind === 'note' ? 'Écrivez une note.' : 'Choisissez un résultat ou écrivez ce qui a été dit.', true);
        var b = { kind: kind, status: st, text: text };
        if (st === 'rappeler') b.callback_at = $('#cb', dr).value;
        if (st === 'visite_prevue') b.visit_at = $('#vi', dr).value;
        var contact = $('#ncontact', dr).value.trim(), btn = this; btn.disabled = true;
        (contact !== (p.contact_name || '') ? api('/admin/api/prospects/' + p.id, { method: 'PATCH', json: { contact_name: contact } }) : Promise.resolve())
          .then(function () { return api('/admin/api/prospects/' + p.id + '/events', { json: b }); })
          .then(function () { toast(kind === 'appel' ? 'Appel noté.' : kind === 'visite' ? 'Visite notée.' : 'Note enregistrée.'); refreshBehind(); openProspect(p.id, back); })
          .catch(function (e) { btn.disabled = false; fail(e); });
      };
      $('#psave', dr).onclick = function () { api('/admin/api/prospects/' + p.id, { method: 'PATCH', json: { notes: $('#pnotes', dr).value } }).then(function () { toast('Notes enregistrées.'); refreshBehind(); }).catch(fail); };
      $('#pedit', dr).onclick = function () { prospectForm(p, back); };
    }).catch(function (e) { fail(e); });
  }
  function kvp(k, v) { return '<dt>' + k + '</dt><dd>' + v + '</dd>'; }
  function prospectForm(p, back) {
    var v = p || {};
    var h = drawerHead(p ? 'Modifier la fiche' : 'Nouveau centre', p ? esc(p.name) : 'Un centre équestre, un poney-club ou une écurie à démarcher.', '');
    h += '<div class="body"><form id="pf" class="grid" style="gap:10px">' +
      '<label class="f">Nom du centre<input type="text" name="name" required value="' + esc(v.name || '') + '"></label>' +
      '<div class="form-row"><label class="f">Commune<input type="text" name="city" value="' + esc(v.city || '') + '"></label><label class="f">Personne à demander<input type="text" name="contact_name" value="' + esc(v.contact_name || '') + '"></label></div>' +
      '<label class="f">Adresse<input type="text" name="address" value="' + esc(v.address || '') + '"></label>' +
      '<div class="form-row"><label class="f">Téléphone<input type="tel" name="phone" value="' + esc(v.phone || '') + '"></label>' + (p ? '<label class="f">Autre téléphone<input type="tel" name="phone2" value="' + esc(v.phone2 || '') + '"></label>' : '<label class="f">Site<input type="text" name="website" value="' + esc(v.website || '') + '"></label>') + '</div>' +
      (p ? '<label class="f">Site<input type="text" name="website" value="' + esc(v.website || '') + '"></label>' : '') +
      '<div class="form-row"><label class="f">E-mail professionnel<input type="email" name="email" value="' + esc(v.email || '') + '"></label><label class="f">Origine des coordonnées<input type="text" name="source" placeholder="Annuaire FFE, salon, site du centre…" value="' + esc(v.source || '') + '"></label></div>' +
      (p ? '' : '<label class="f">Notes<textarea name="notes" placeholder="Ce qu’il faut savoir avant d’appeler">' + esc(v.notes || '') + '</textarea></label>') +
      '<div class="actions"><button class="btn pri" type="submit">' + (p ? 'Enregistrer' : 'Ajouter') + '</button>' +
      (p ? '<button class="btn" type="button" id="pback">Retour à la fiche</button><button class="btn danger" type="button" id="pdel">Supprimer</button>' : '') + '</div></form></div>';
    openDrawer(h, back);
    $('#pf').onsubmit = function (e) {
      e.preventDefault();
      var f = new FormData(e.target), b = {};
      f.forEach(function (val, key) { b[key] = String(val); });
      (p ? api('/admin/api/prospects/' + p.id, { method: 'PATCH', json: b }) : api('/admin/api/prospects', { json: b }))
        .then(function (r) { toast(p ? 'Fiche enregistrée.' : 'Centre ajouté.'); refreshBehind(); if (p) openProspect(p.id, back); else location.hash = '#/prospection/' + r.id; }).catch(fail);
    };
    var bk = $('#pback'); if (bk) bk.onclick = function () { openProspect(p.id, back); };
    var del = $('#pdel');
    if (del) del.onclick = function () {
      confirmDlg({ title: 'Supprimer ce centre', text: '<b>' + esc(p.name) + '</b>, ses notes et son journal seront effacés de la prospection.', ok: 'Supprimer', danger: true })
        .then(function (x) { return x && api('/admin/api/prospects/' + p.id, { method: 'DELETE', json: { confirm: true } }); })
        .then(function (r) { if (r) { toast('Centre supprimé.'); closeDrawer(); refreshBehind(); } }).catch(fail);
    };
  }
  function importForm() {
    var h = drawerHead('Importer des centres', 'Fichier CSV avec une ligne d’en-tête : nom, ville, e-mail, source (téléphone et notes en option).');
    h += '<div class="body"><label class="f">Fichier CSV<input type="file" id="csvf" accept=".csv,text/csv,text/plain"></label>' +
      '<label class="f">ou collez le contenu<textarea id="csvt" style="min-height:140px" placeholder="nom;ville;email;source&#10;Écurie des Saules;Lyon;contact@ecurie-des-saules.exemple;Annuaire FFE"></textarea></label>' +
      '<label class="f">Origine des adresses (si le fichier n’a pas de colonne « source »)<input type="text" id="csvs" placeholder="Annuaire FFE 2026"></label>' +
      '<div class="actions"><button class="btn pri" id="csvgo">Vérifier le fichier</button></div><div id="csvres"></div></div>';
    openDrawer(h);
    $('#csvf').onchange = function (e) { var f = e.target.files[0]; if (!f) return; f.text().then(function (t) { $('#csvt').value = t; }); };
    $('#csvgo').onclick = function () {
      var csv = $('#csvt').value, src = $('#csvs').value;
      if (!csv.trim()) return toast('Choisissez ou collez un fichier CSV.', true);
      api('/admin/api/prospects/import', { json: { csv: csv, source: src } }).then(function (r) {
        var cols = Object.keys(r.columns).map(function (k) { return esc(r.columns[k]); }).join(', ');
        $('#csvres').innerHTML = '<section class="card"><h2>' + plural(r.rows, 'centre prêt', 'centres prêts') + ' à importer</h2><p class="empty">Colonnes reconnues : ' + (cols || 'aucune') + '.' + (r.rejected.length ? ' ' + plural(r.rejected.length, 'ligne refusée', 'lignes refusées') + '.' : '') + (r.missing_source ? ' <b style="color:var(--bad)">' + r.missing_source + ' adresse(s) sans origine : indiquez-la ci-dessus.</b>' : '') + '</p>' +
          (r.sample.length ? '<ul class="rows">' + r.sample.map(function (s) { return '<li><span class="nm">' + esc(s.name) + '</span><span class="r">' + esc([s.city, s.email].filter(Boolean).join(' · ')) + '</span></li>'; }).join('') + '</ul>' : '') +
          (r.rejected.length ? '<ul class="rows">' + r.rejected.slice(0, 5).map(function (x) { return '<li><span class="nm">Ligne ' + x.line + '</span><span class="r">' + esc(x.reason) + '</span></li>'; }).join('') + '</ul>' : '') +
          (r.rows ? '<div class="actions" style="margin-top:10px"><button class="btn pri" id="csvok"' + (r.missing_source ? ' disabled' : '') + '>Importer ' + plural(r.rows, 'centre', 'centres') + '</button></div>' : '') + '</section>';
        var ok = $('#csvok');
        if (ok) ok.onclick = function () {
          confirmDlg({ title: 'Importer les centres', text: plural(r.rows, 'centre sera ajouté', 'centres seront ajoutés') + ' à la liste (les doublons sont ignorés). Aucun e-mail n’est envoyé.', ok: 'Importer' })
            .then(function (x) { return x && api('/admin/api/prospects/import', { json: { csv: csv, source: src, confirm: true } }); })
            .then(function (x) { if (!x) return; toast(plural(x.created, 'centre ajouté', 'centres ajoutés') + (x.skipped ? ', ' + plural(x.skipped, 'doublon ignoré', 'doublons ignorés') : '') + '.'); closeDrawer(); refreshBehind(); })
            .catch(fail);
        };
      }).catch(fail);
    };
  }

  /* ---------- Réglages ---------- */
  var IST = { ok: ['Configuré', 'ok'], test: ['Mode test', 'warn'], missing: ['À configurer', 'bad'] };
  function vReglages() {
    return api('/admin/api/reglages').then(function (d) {
      var h = head('Réglages', 'Lecture seule. Les prix se changent dans app/api/src/billing/plans.ts, les secrets avec wrangler secret put.');
      h += '<div class="grid cols-3 fade">' + d.plans.map(function (p) {
        return '<section class="card plan"><h2>' + esc(p.name) + '</h2><div class="price">' + eur(p.month_cents) + ' <small>HT par mois</small></div><div class="empty">' + eur(p.year_cents) + ' HT par an · ' + esc(p.tagline) + ' · ' + (p.limits.horses ? p.limits.horses + ' chevaux' : 'chevaux illimités') + '</div></section>';
      }).join('') + '</div>';
      h += '<div class="grid cols-3 fade" style="margin-top:14px">' +
        '<section class="card span-2"><h2>Intégrations</h2><div class="integs">' + d.integrations.map(function (i) {
          var s = IST[i.status];
          return '<div class="integ"><div><div class="who">' + esc(i.name) + '</div><div class="det">' + esc(i.detail) + '</div><div class="chk">' + i.checks.map(function (c) { return '<span class="tag ' + (c.ok ? 'ok' : 'mut') + '">' + (c.ok ? '✓ ' : '') + esc(c.label) + '</span>'; }).join('') + '</div></div><span class="r tag ' + s[1] + '">' + s[0] + '</span></div>';
        }).join('') + '</div></section>' +
        card('Offres et codes', '', '<div class="stat-line"><span class="tag gold">Fondateurs</span>' + eur(d.founder.month_cents) + ' HT par mois, à vie<b>' + d.founder.used + ' / ' + d.founder.max_clubs + '</b></div>' +
          d.coupons.map(function (c) { return '<div class="stat-line"><span>' + esc(c.name) + '<span class="mono" style="display:block;color:var(--mut)">' + esc(c.id) + '</span></span><b style="white-space:nowrap">' + (c.percent_off ? '−' + c.percent_off + NB + '%' + (c.duration_in_months ? ' pendant ' + c.duration_in_months + NB + 'mois' : '') : '−' + eur(c.amount_off)) + '</b></div>'; }).join('') +
          '<div class="stat-line">Parrain : crédit offert<b>' + eur(d.referral.referrer_credit_cents) + '</b></div>' +
          '<div class="stat-line">Essai<b>' + d.rules.trial_days + NB + 'jours</b></div>' +
          '<div class="stat-line">Rappels avant la fin de l’essai<b>J−' + d.rules.trial_reminders.join(', J−') + '</b></div>' +
          '<div class="stat-line">Délai de grâce avant blocage<b>' + d.rules.write_grace_days + NB + 'jours</b></div>' +
          '<div class="stat-line">Commission sur les paiements des clubs<b>' + d.rules.application_fee_percent + NB + '%</b></div>') +
        '</div>';
      var pf = d.platform;
      h += '<section class="card fade" style="margin-top:14px"><h2>Plateforme</h2><div class="grid cols-2" style="gap:0 28px"><dl class="kv">' +
        kv('Adresse de l\u2019appli', pf.APP_URL) + kv('Expéditeur des e-mails', pf.MAIL_FROM) + kv('Fournisseur d\u2019e-mails', pf.MAIL_PROVIDER) + kv('Facture électronique', pf.EINVOICE_PROVIDER) + kv('Admins', plural(d.admins.count, 'adresse', 'adresses') + ' dans ADMIN_EMAILS') +
        '</dl><dl class="kv">' + kv('Vendeur', pf.PLATFORM_LEGAL_NAME) + kv('Nom commercial', pf.PLATFORM_TRADE_NAME) + kv('SIRET', pf.PLATFORM_SIRET) + kv('Adresse', pf.PLATFORM_ADDRESS) + kv('Régime de TVA', pf.PLATFORM_VAT_REGIME === 'franchise' ? 'Franchise en base (art. 293 B du CGI)' : pf.PLATFORM_VAT_REGIME) +
        '</dl></div></section>';
      return h;
    });
  }

  /* ---------- Journal ---------- */
  var ACTION = {
    'admin.club.trial_extend': 'Essai prolongé', 'admin.club.founder_grant': 'Offre fondateurs accordée', 'admin.club.founder_remove': 'Offre fondateurs retirée',
    'admin.club.password_reset_link': 'Lien de réinitialisation envoyé', 'admin.club.suspend': 'Club suspendu', 'admin.club.reactivate': 'Club réactivé',
    'admin.club.view_start': 'Vue « en tant que » ouverte', 'admin.club.view_end': 'Vue « en tant que » fermée', 'admin.migration.resimulate': 'Simulation relancée',
    'admin.support.update': 'Message de support traité', 'admin.prospect.create': 'Prospect ajouté', 'admin.prospect.import': 'Prospects importés',
    'admin.prospect.update': 'Prospect modifié', 'admin.prospect.delete': 'Prospect supprimé', 'admin.prospect.event': 'Appel, visite ou note'
  };
  function detail(e) {
    var d = e.data || {};
    if (e.action === 'admin.club.trial_extend') return '+' + d.days + NB + 'jours, jusqu’au ' + day(d.to);
    if (e.action === 'admin.club.suspend') return d.reason || '';
    if (e.action === 'admin.club.view_start') return 'comme ' + (d.as || '');
    if (e.action === 'admin.club.password_reset_link') return d.email || '';
    if (e.action === 'admin.prospect.import') return d.created + ' ajoutés, ' + d.skipped + ' doublons';
    if (e.action === 'admin.prospect.create' || e.action === 'admin.prospect.delete') return d.name || '';
    if (e.action === 'admin.support.update') return d.status && SUP[d.status] ? SUP[d.status][0] : '';
    if (e.action === 'admin.prospect.update') return d.status ? pName(d.status) : '';
    if (e.action === 'admin.prospect.event') return ({ appel: 'Appel', visite: 'Visite', note: 'Note' }[d.kind] || '') + (d.status ? ' · ' + pName(d.status) : '');
    return '';
  }
  function vJournal() {
    return api('/admin/api/journal').then(function (d) {
      return head('Journal', 'Chaque action faite dans l’espace admin, la plus récente en haut.') +
        table(['Date', 'Admin', 'Action', 'Club', 'Détail'], d.entries.map(function (e) {
          return { href: e.club_id ? '#/clubs/' + e.club_id : '', cells: [dt(e.at), esc(e.by || '—'), '<b>' + esc(ACTION[e.action] || e.action) + '</b>', esc(e.club_name || '—'), esc(detail(e))] };
        }), 'Aucune action pour l’instant.');
    });
  }

  /* ---------- Base France (toutes les structures équestres et leur e-mail public) ---------- */
  var baseRun = { on: false, loops: 0, last: '', steps: 0, timer: null };
  var ETAPE = { ffe: 'annuaire FFE', osm: 'OpenStreetMap', fusion: 'fusion FFE + OpenStreetMap', sites: 'lecture des sites', fini: 'terminé' };
  function vBase() {
    return Promise.all([api('/admin/api/annuaire'), api('/admin/api/envois').catch(function () { return null; })]).then(function (both) {
      var d = both[0], ev = both[1];
      var t = d.totals || {}, P = {};
      (d.points || []).forEach(function (p) { P[p.kind] = P[p.kind] || { todo: 0, ok: 0, erreur: 0 }; P[p.kind][p.status] = p.n; });
      var started = (d.points || []).length > 0;
      var pct = function (a, b) { return b ? Math.round(100 * a / b) + NB + '%' : '—'; };
      var tools = started ? '<button class="btn" id="b-run">' + (baseRun.on ? 'Arrêter l’accélération' : 'Accélérer ici') + '</button><button class="btn" id="b-csv">E-mails (CSV)</button><button class="btn pri" id="b-all">Tout (CSV)</button>' : '';
      var h = head('Base France', 'Toutes les structures équestres de France et leur e-mail public, avec l’origine de chaque adresse. Rien ne part d’ici.', tools);
      if (!started) {
        return { html: h + '<div class="card"><h2>Lancer la collecte</h2><p>Annuaire officiel FFE, OpenStreetMap, puis le site de chaque club (accueil, contact, mentions légales), en respectant son robots.txt. La collecte avance seule chaque minute ; « Accélérer ici » la fait aller plus vite tant que la page reste ouverte.</p><button class="btn pri" id="b-go">Lancer la collecte</button></div>',
          after: function () { $('#b-go').onclick = function () { api('/admin/api/annuaire/lancer', { json: { confirm: true } }).then(function () { toast('Collecte lancée.'); refreshBehind(); }).catch(fail); }; } };
      }
      var f = P.ffe || { todo: 0, ok: 0, erreur: 0 }, o = P.osm || { todo: 0, ok: 0, erreur: 0 }, fu = P.fusion || { todo: 0, ok: 0 };
      var lus = (t.lus_ok || 0) + (t.lus_sans || 0) + (t.robots || 0) + (t.erreurs || 0), aLire = (t.a_lire || 0) + (t.en_cours || 0);
      h += '<div class="grid kpis fade">' +
        kpi('Structures', num(t.total), num(t.ffe) + ' FFE · ' + num(t.osm) + ' OpenStreetMap', 't-navy') +
        kpi('Avec un site', num(t.avec_site), pct(t.avec_site, t.total) + (t.reseau_social ? ' · ' + num(t.reseau_social) + ' Facebook seul' : ''), '') +
        kpi('Avec un e-mail', num(t.avec_email), pct(t.avec_email, t.total) + ' des structures', 't-hz') +
        kpi('E-mails uniques', num(t.emails_uniques), num(t.email_site) + ' sites · ' + num(t.email_osm) + ' OSM', 't-tm') +
        kpi('Désinscrits', num(d.optout), 'jamais exportés', '') + '</div>';
      h += '<section class="card fade"><h2>Avancement</h2><ul class="rows">' +
        '<li><span class="nm">1. Annuaire FFE</span><span class="r">' + num(f.ok) + ' / ' + num(f.ok + f.todo + f.erreur) + ' cercles' + (f.erreur ? ' · ' + num(f.erreur) + ' en erreur' : '') + '</span></li>' +
        '<li><span class="nm">2. OpenStreetMap</span><span class="r">' + num(o.ok) + ' / ' + num(o.ok + o.todo + o.erreur) + ' tuiles' + (o.erreur ? ' · ' + num(o.erreur) + ' en erreur' : '') + '</span></li>' +
        '<li><span class="nm">3. Fusion</span><span class="r">' + (fu.ok ? 'faite' : 'à faire') + '</span></li>' +
        '<li><span class="nm">4. Sites des clubs</span><span class="r">' + num(lus) + ' lus · ' + num(aLire) + ' à lire · ' + num(t.lus_ok) + ' avec e-mail · ' + num(t.robots) + ' refusés par robots.txt · ' + num(t.erreurs) + ' injoignables' + (t.site_ffe ? ' · ' + num(t.site_ffe) + ' mini-sites FFE sans e-mail' : '') + '</span></li>' +
        '</ul><p class="empty" id="b-last">' + (baseRun.on ? 'Accélération en cours · ' + esc(baseRun.last) : 'La collecte avance seule chaque minute.') + '</p></section>';
      if (ev) h += envoiCard(ev);
      h += table(['Région', 'Structures', 'Avec e-mail', 'Part'], (d.regions || []).map(function (r) {
        return { num: [1, 2, 3], cells: ['<b>' + esc(r.region) + '</b>', num(r.total), num(r.avec_email), pct(r.avec_email, r.total)] };
      }), 'Aucune structure pour l’instant.');
      return { html: h, after: function () {
        if (ev) bindEnvoi(ev);
        $('#b-run').onclick = function () { baseRun.on ? baseStop() : baseStart(); refreshBehind(); };
        $('#b-csv').onclick = function () { baseCsv(false); };
        $('#b-all').onclick = function () { baseCsv(true); };
      } };
    });
  }
  /* Envoi de la prospection : rien ne part avant « Lancer ». */
  var ETAT = { brouillon: ['Pas encore lancé', 'mut'], active: ['En cours', 'ok'], pause: ['En pause', 'warn'] };
  function envoiCard(ev) {
    var c = ev.campagne, F = {};
    (ev.file || []).forEach(function (x) { F[x.statut + x.etape] = x.n; });
    var aFaire = (F.a_envoyer1 || 0) + (F.a_envoyer2 || 0), envoyes = (F.envoye1 || 0) + (F.envoye2 || 0);
    var st = ETAT[c.etat] || [c.etat, 'mut'], s = ev.sante || {};
    var fld = function (k, label, area) { return '<label class="f">' + label + (area ? '<textarea id="ev-' + k + '" style="min-height:' + (k === 'body' ? 210 : 120) + 'px">' + esc(c[k]) + '</textarea>' : '<input type="text" id="ev-' + k + '" value="' + esc(c[k]) + '">') + '</label>'; };
    var h = '<section class="card fade" id="envoi"><h2>Envoi des mails <span class="tag ' + st[1] + '">' + st[0] + '</span></h2>' +
      (c.paused_reason ? '<p><b>' + esc(c.paused_reason) + '</b></p>' : '') +
      '<ul class="rows">' +
      '<li><span class="nm">File</span><span class="r">' + num(aFaire) + ' à envoyer · ' + num(envoyes) + ' envoyés (dont ' + num(F.envoye2 || 0) + ' relances) · ' + num((F.ecarte1 || 0) + (F.ecarte2 || 0)) + ' écartés · ' + num((F.erreur1 || 0) + (F.erreur2 || 0)) + ' en erreur</span></li>' +
      '<li><span class="nm">Aujourd’hui</span><span class="r">' + num(ev.aujourdhui) + ' / ' + num(ev.plafond) + ' · ' + esc(ev.fenetre) + '</span></li>' +
      '<li><span class="nm">Retours</span><span class="r">' + num(ev.repondu) + ' réponses · ' + num(s.optouts) + ' désinscriptions · ' + num(s.bounces) + ' adresses invalides · ' + num(s.complaints) + ' plaintes</span></li>' +
      '</ul>' +
      (ev.fournisseur !== 'resend' ? '<p class="empty">Fournisseur d’e-mail : ' + esc(ev.fournisseur) + ' (rien ne sort réellement).</p>' : '') +
      '<div class="end" style="margin:12px 0">' +
      '<button class="btn" id="ev-prep">Préparer le lot</button><button class="btn" id="ev-essai">M’envoyer un essai</button>' +
      (c.etat === 'active' ? '<button class="btn danger" id="ev-pause">Mettre en pause</button>' : '<button class="btn pri" id="ev-go"' + (aFaire ? '' : ' disabled') + '>Lancer l’envoi</button>') + '</div>';
    if (ev.apercu) h += '<h3 style="margin:18px 0 6px">Aperçu du prochain mail</h3><p class="empty">À ' + esc(ev.apercu.nom) + ' · ' + esc(ev.apercu.to) + '</p><p><b>Objet :</b> ' + esc(ev.apercu.subject) + '</p><pre style="white-space:pre-wrap;background:var(--surface-2,#f6f7fb);border-radius:12px;padding:14px;font:14px/1.5 Inter,system-ui,sans-serif">' + esc(ev.apercu.text) + '</pre>';
    if ((ev.prochains || []).length) h += '<p class="empty">Prochains : ' + ev.prochains.slice(0, 10).map(function (x) { return esc(x.name) + (x.etape === 2 ? ' (relance)' : ''); }).join(', ') + '…</p>';
    h += '<details style="margin-top:14px"><summary><b>Modifier le mail</b></summary><div class="grid cols-2" style="margin-top:10px">' + fld('from_name', 'Nom de l’expéditeur') + fld('from_address', 'Adresse d’envoi') + fld('reply_to', 'Les réponses arrivent à') + fld('subject', 'Objet') + '</div>' +
      fld('body', 'Texte du 1er mail ({nom} et {ville} sont remplacés)', true) + fld('relance_subject', 'Objet de la relance') + fld('relance_body', 'Texte de la relance (7 jours après)', true) +
      '<p class="empty">Le pied de page (origine de l’adresse, SIREN, lien de désinscription) s’ajoute tout seul.</p><button class="btn pri" id="ev-save">Enregistrer</button></details>' +
      '<div class="end" style="margin-top:14px"><input type="email" id="ev-rep" placeholder="Adresse d’une structure qui a répondu" style="max-width:340px"><button class="btn" id="ev-repb">A répondu (pas de relance)</button></div>';
    if ((ev.erreurs || []).length) h += '<p class="empty">Dernières erreurs : ' + ev.erreurs.map(function (x) { return esc(x.email + ' : ' + x.error); }).join(' · ') + '</p>';
    return h + '</section>';
  }
  function bindEnvoi(ev) {
    var on = function (id, f) { var b = $('#' + id); if (b) b.onclick = f; };
    on('ev-prep', function () { api('/admin/api/envois/preparer', { json: { confirm: true } }).then(function (r) { toast(plural(r.ajoutes, 'adresse ajoutée', 'adresses ajoutées') + ' à la file.'); refreshBehind(); }).catch(fail); });
    on('ev-essai', function () { api('/admin/api/envois/essai', { json: {} }).then(function (r) { toast('Essai envoyé à ' + r.to + '.'); }).catch(fail); });
    on('ev-pause', function () { api('/admin/api/envois/pause', { json: {} }).then(function () { toast('Envoi en pause.'); refreshBehind(); }).catch(fail); });
    on('ev-go', function () {
      confirmDlg({ title: 'Lancer l’envoi', text: 'Les mails partiront du mardi au jeudi entre 9 h et 11 h, ' + ev.plafond + ' par jour au plus pour commencer, puis de plus en plus. Vous pouvez mettre en pause à tout moment.', ok: 'Lancer' })
        .then(function (ok) { if (ok) api('/admin/api/envois/lancer', { json: { confirm: true } }).then(function () { toast('Envoi lancé.'); refreshBehind(); }).catch(fail); });
    });
    on('ev-save', function () {
      var v = {}; ['from_name', 'from_address', 'reply_to', 'subject', 'body', 'relance_subject', 'relance_body'].forEach(function (k) { v[k] = $('#ev-' + k).value; });
      api('/admin/api/envois', { method: 'PATCH', json: v }).then(function () { toast('Mail enregistré.'); refreshBehind(); }).catch(fail);
    });
    on('ev-repb', function () { var e = $('#ev-rep').value.trim(); if (e) api('/admin/api/envois/repondu', { json: { email: e } }).then(function () { toast('Noté : pas de relance.'); refreshBehind(); }).catch(fail); });
  }
  function baseLoop(quoi) {
    if (!baseRun.on) return;
    api('/admin/api/annuaire/avancer', { json: { quoi: quoi } }).then(function (r) {
      baseRun.steps++;
      baseRun.last = (ETAPE[r.etape] || r.etape) + (r.emails != null ? ' · ' + r.emails + '/' + r.sites + ' e-mails' : '') + ' · ' + baseRun.steps + ' étapes';
      var el = $('#b-last'); if (el) el.textContent = 'Accélération en cours · ' + baseRun.last;
      if (r.etape === 'fini' && quoi === 'auto') { baseStop(); toast('Collecte terminée.'); if (parse().view === 'base') refreshBehind(); return; }
      // les lecteurs de sites attendent que l'annuaire leur donne des sites à lire
      setTimeout(function () { baseLoop(quoi); }, r.etape === 'fini' ? 15000 : r.etape === 'osm' ? 4000 : 400);
    }).catch(function () { setTimeout(function () { baseLoop(quoi); }, 8000); });
  }
  function baseStart() {
    baseRun.on = true; baseRun.steps = 0;
    baseLoop('auto'); ['crawl', 'crawl', 'crawl', 'crawl', 'crawl', 'crawl'].forEach(function (q, i) { setTimeout(function () { baseLoop(q); }, 700 * (i + 1)); });
    baseRun.timer = setInterval(function () { if (parse().view === 'base' && !$('#drawer.open')) refreshBehind(); }, 60000);
  }
  function baseStop() { baseRun.on = false; clearInterval(baseRun.timer); }
  function baseCsv(tout) {
    var COLS = [['Nom', 'name'], ['Type FFE', 'ffe_status'], ['Adresse', 'address'], ['Code postal', 'postcode'], ['Ville', 'city'], ['Département', 'dep'], ['Région', 'region'],
      ['Téléphone', 'phone'], ['Téléphone 2', 'phone2'], ['Site web', 'website'], ['E-mail', 'email'], ['Origine de l’e-mail', 'email_source'], ['Autres e-mails', 'emails_other'],
      ['Même e-mail sur N structures', 'shared'], ['Numéro FFE', 'ffe_number'], ['Labels FFE', 'labels'], ['Formulaire de contact FFE', 'ffe_contact_url'], ['Source de la fiche', 'fiche'],
      ['Lecture du site', 'crawl_status'], ['Latitude', 'lat'], ['Longitude', 'lng']];
    var rows = [];
    toast('Préparation du fichier…');
    (function page(apres) {
      api('/admin/api/annuaire/lignes?' + (tout ? 'tout=1&' : '') + 'apres=' + encodeURIComponent(apres || '')).then(function (d) {
        rows = rows.concat(d.rows);
        if (d.suite) return page(d.suite);
        var n = {}; rows.forEach(function (r) { if (r.email) n[r.email] = (n[r.email] || 0) + 1; });
        var cell = function (v) { var x = v == null ? '' : String(v); return /[";\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
        var out = [COLS.map(function (c) { return c[0]; }).join(';')].concat(rows.map(function (r) {
          r.shared = r.email ? n[r.email] : ''; r.fiche = r.origin === 'ffe' ? 'Annuaire FFE (ffe.com/trouver-un-club)' : 'OpenStreetMap (© contributeurs OSM, ODbL)';
          return COLS.map(function (c) { return cell(r[c[1]]); }).join(';');
        }));
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['﻿' + out.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
        a.download = 'stabl-base-france-' + new Date().toISOString().slice(0, 10) + (tout ? '-tout' : '-emails') + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
        toast(plural(rows.length, 'ligne exportée', 'lignes exportées') + '.');
      }).catch(fail);
    })('');
  }

  /* ---------- Tableaux génériques ---------- */
  function table(cols, rows, empty) {
    var numCols = rows[0] && rows[0].num || [];
    return '<div class="tbl-wrap fade"><table><thead><tr>' + cols.map(function (c, i) { return '<th' + (numCols.indexOf(i) >= 0 ? ' class="num"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        return '<tr' + (r.href ? ' class="clk" data-href="' + esc(r.href) + '"' : '') + '>' + r.cells.map(function (c, i) { return '<td' + ((r.num || []).indexOf(i) >= 0 ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') : '<tr><td colspan="' + cols.length + '" class="empty" style="padding:22px 14px">' + esc(empty) + '</td></tr>') + '</tbody></table></div>';
  }
  function bindRows(root) {
    $$('tr.clk', root).forEach(function (tr) {
      tr.onclick = function (e) { if (e.target.closest('a,button,select,input')) return; location.hash = tr.getAttribute('data-href'); };
    });
  }

  /* ---------- Routeur ---------- */
  var VIEWS = { dashboard: vDashboard, clubs: vClubs, migrations: vMigrations, support: vSupport, prospection: vProspection, base: vBase, reglages: vReglages, journal: vJournal };
  function qs(o) { var p = Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }); return p.length ? '?' + p.join('&') : ''; }
  function parse() {
    var h = (location.hash || '#/dashboard').slice(2), qi = h.indexOf('?'), query = {};
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, qi); }
    var parts = h.split('/');
    return { view: VIEWS[parts[0]] ? parts[0] : 'dashboard', arg: parts[1] ? decodeURIComponent(parts[1]) : null, query: query };
  }
  function go(view, arg, query, replace) {
    var h = '#/' + view + (arg ? '/' + encodeURIComponent(arg) : '') + qs(query || {});
    if (replace) { history.replaceState(null, '', h); render(); } else location.hash = h;
  }
  var last = { key: null }, seq = 0;
  function render() {
    var r = parse(), main = $('#main');
    var key = r.view + '?' + JSON.stringify(r.query);
    // Même liste, seule la fiche change : on garde la liste et on ouvre ou ferme le tiroir.
    if (last.key === key) {
      if (!r.arg) return closeDrawer();
      if (r.view === 'clubs') return openClub(r.arg, '#/clubs' + qs(r.query));
      if (r.view === 'migrations') return openJob(r.arg, '#/migrations');
      if (r.view === 'prospection') return openProspect(r.arg, '#/prospection' + qs(r.query));
    }
    if (!r.arg) closeDrawer();
    renderNav(r.view);
    if (last.key === null || last.key.split('?')[0] !== r.view) main.innerHTML = skeleton();
    last = { key: key };
    var my = ++seq;
    document.title = (NAV.filter(function (n) { return n[0] === r.view; })[0] || NAV[0])[1] + ' · Stabl admin';
    VIEWS[r.view](r.arg, r.query).then(function (out) {
      if (my !== seq) return;
      paint(out);
    }).catch(function (e) {
      if (my !== seq) return;
      main.innerHTML = head('Oups', '') + '<div class="card"><p>' + esc(e.message) + '</p><button class="btn" id="rl">Recharger</button></div>';
      $('#rl').onclick = function () { location.reload(); };
    });
  }
  function paint(out) {
    var o = typeof out === 'string' ? { html: out } : out, main = $('#main');
    main.innerHTML = o.html;
    bindRows(main);
    $$('[data-reload]', main).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); refreshBehind(); }; });
    if (o.after) o.after();
  }
  /** Recharge la vue derrière le tiroir sans le fermer. */
  function refreshBehind() {
    var r = parse(), my = ++seq;
    VIEWS[r.view](null, r.query).then(function (out) { if (my === seq) paint(out); }).catch(fail);
  }

  /* ---------- Démarrage ---------- */
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#dlg').open) closeDrawer(); });
  $('#scrim').onclick = closeDrawer;
  api('/admin/api/me').then(function (me) {
    $('#me').innerHTML = '<b>' + esc([me.first, me.last].filter(Boolean).join(' ') || me.email) + '</b><span>' + esc(me.email) + '</span>';
  }).catch(function () {});
  render();
})();
