/* =====================================================================
   PIAFFE LIVE · Facture électronique (réforme 2026-2027), branchée sur l'API
   GET /api/einvoicing, POST/DELETE /api/einvoicing/connect, POST /api/einvoicing/sync,
   PATCH /api/onboarding/club (SIREN, régime de TVA), PUT /api/invoicing/settings (activation),
   GET/PATCH /api/accounting/purchases, POST /api/accounting/purchases/upload,
   POST /api/einvoicing/sandbox/incoming (mode essai seulement).
   Tout est dit en français simple ; ce qui attend la plateforme agréée le dit honnêtement.
   ===================================================================== */
(function(){
var P=window.P,D=window.DATA,PL=window.PL,F=P.fmt,esc=F.esc,U=P.ui;
var eur=function(c){return F.eur((+c||0)/100,(+c||0)%100!==0)};
function btnBusy(b,on){if(!b)return;b.disabled=on;b.classList.toggle('busy',on)}
function msg(kind,html){return '<div class="lv-msg '+(kind||'')+'">'+ICON(kind==='ok'?'checkc':kind==='info'?'info':'alert','sm')+'<span>'+html+'</span></div>'}
var REGIMES=[['normal','TVA au réel (vous facturez la TVA)'],['franchise','Franchise en base (« TVA non applicable, art. 293 B »)'],['association_exoneree','Association exonérée de TVA']];
var REP={submitted:['Transmis','ok'],empty:['Rien à déclarer',''],per_invoice:['Déclaré par la plateforme à partir de vos factures','ok'],error:['Échec : nouvel essai automatique','warn'],rejected:['Refusé par la plateforme','bad']};
var PUR={received:['À vérifier','warn'],approved:['Validée','ok'],disputed:['En litige','warn'],refused:['Refusée','bad'],paid:['Payée','ok']};
var MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function period(r){var a=r.period_start,b=r.period_end;if(a.slice(8)==='01'&&b.slice(0,7)===a.slice(0,7))return MONTHS[+a.slice(5,7)-1]+' '+a.slice(0,4);if(a.slice(0,7)!==b.slice(0,7)&&a.slice(8)==='01')return MONTHS[+a.slice(5,7)-1]+' et '+MONTHS[+b.slice(5,7)-1]+' '+b.slice(0,4);return 'du '+F.date(a)+' au '+F.date(b)}

function step(n,done,title,body){return '<div class="lv-ei-step'+(done?' done':'')+'"><span class="lv-ei-n">'+(done?ICON('check','sm'):n)+'</span><div class="grow"><b>'+title+'</b>'+body+'</div></div>'}

function renderEinvoice(el){
  var owner=PL.role==='owner',mgr=PL.isManager();
  var q=new URLSearchParams(location.search);
  if(q.get('ok')){setTimeout(function(){P.toast('Votre structure est raccordée à la plateforme agréée.')},300)}
  if(q.get('erreur')){setTimeout(function(){P.toast('Le raccordement n’a pas abouti. Recommencez, ou lisez le message en haut de la page.',{icon:'alert',ms:6000})},300)}
  if(q.get('ok')||q.get('erreur')){try{history.replaceState(null,'',location.pathname)}catch(e){}}
  var head=U.ph('Facture électronique','Recevoir les factures de vos fournisseurs et transmettre les vôtres, comme le demande la réforme.');
  el.innerHTML=head+'<div class="lv-body"><div class="lv-dots" style="padding:24px"><i></i><i></i><i></i></div></div>';
  var body=el.querySelector('.lv-body');
  var year=PL.isoDay().slice(0,4);
  function load(){return Promise.all([PL.get('/api/einvoicing'),PL.get('/api/accounting/purchases?from='+(year-1)+'-01-01&to='+year+'-12-31').catch(function(e){return {purchases:[],__err:e}})])}
  function run(){load().then(function(d){if(body.isConnected)draw(d[0],d[1].purchases||[])},function(e){if(!body.isConnected)return;body.innerHTML=msg('',esc(PL.msg(e)))+'<button class="btn" data-re style="margin-top:12px">Réessayer</button>';body.querySelector('[data-re]').onclick=run})}
  run();

  function draw(s,purchases){
    var acc=s.account||{},connected=acc.status==='connected',club=s.club||{},siren=club.siren||'';
    var h='';
    /* 1. Où en est-on ? (honnête sur le mode) */
    if(s.sandbox)h+=msg('info','<b>Mode essai.</b> '+esc(PL.brandName())+' simule une plateforme agréée : rien n’est transmis à l’administration, ni à vos clients, ni à vos fournisseurs. Vous pouvez tout essayer sans risque. La transmission réelle passera par <b>SUPER PDP</b>, plateforme agréée par l’État, dès son ouverture sur '+esc(PL.brandName())+'.');
    else if(connected&&acc.test_account)h+=msg('info','<b>Compte de test SUPER PDP.</b> Les factures partent dans le bac à sable de la plateforme : rien n’a de valeur légale.');
    else if(connected)h+=msg('ok','<b>Raccordé à SUPER PDP</b>, plateforme agréée par l’État'+(acc.company_name?' · compte '+esc(acc.company_name):'')+(acc.last_sync_at?' · dernière synchronisation '+F.date(acc.last_sync_at.slice(0,10))+' à '+acc.last_sync_at.slice(11,16).replace(':','h'):'')+'.');
    if(acc.status==='error'&&acc.error)h+=msg('','<b>À reprendre :</b> '+esc(acc.error));
    if(acc.status==='other_provider')h+=msg('','Votre structure était raccordée au mode essai. Raccordez-la maintenant à la plateforme agréée.');

    /* 2. Calendrier de la réforme, appliqué à la structure */
    h+='<div class="g2" style="gap:16px;margin-top:16px"><div class="card pad"><div class="eyebrow">Ce que dit la loi</div><div class="tl" style="margin-top:10px">'+
      '<div class="ev" style="--c:'+(connected?'var(--ok)':'var(--warn)')+'"><div class="s b">Depuis le 1er septembre 2026 : recevoir</div><div class="xs mut">Toutes les entreprises doivent pouvoir recevoir les factures électroniques de leurs fournisseurs (foin, maréchal, vétérinaire…). '+(connected?(s.sandbox?'Prêt en mode essai.':'C’est en place.'):'À faire : étape 3 ci-dessous.')+'</div></div>'+
      '<div class="ev" style="--c:var(--acc)"><div class="s b">1er septembre 2027 : émettre</div><div class="xs mut">Pour les PME et micro-entreprises (presque tous les centres équestres) : vos factures aux professionnels partent par la plateforme. Grandes entreprises et ETI : depuis septembre 2026.</div></div>'+
      '<div class="ev" style="--c:var(--acc);padding-bottom:0"><div class="s b">Même date : e-reporting</div><div class="xs mut">Pour les ventes aux particuliers (cours, forfaits, stages), seuls des totaux partent à l’administration, sans nom de cavalier. Les encaissements des prestations aussi.</div></div></div></div>';

    /* 3. Les étapes */
    var regime=club.vat_regime||'normal';
    h+='<div class="card pad"><div class="eyebrow">Mise en route</div><div class="stack lv-ei-steps" style="--g:14px;margin-top:12px">'+
      step(1,!!siren,'Le SIREN de votre structure','<div class="xs mut">9 chiffres, sur votre avis de situation Insee ou votre Kbis. C’est votre adresse dans l’annuaire de la facture électronique.</div>'+
        (mgr?'<div class="lv-row2" style="margin-top:8px"><input class="in num" id="ei-siren" inputmode="numeric" maxlength="11" placeholder="123 456 789" value="'+esc(siren.replace(/(\d{3})(?=\d)/g,'$1 '))+'"><select class="in" id="ei-reg" aria-label="Régime de TVA">'+REGIMES.map(function(r){return '<option value="'+r[0]+'"'+(r[0]===regime?' selected':'')+'>'+r[1]+'</option>'}).join('')+'</select></div><button class="btn sm" data-siren style="margin-top:8px">'+ICON('check','sm')+'Enregistrer</button>':'<div class="s" style="margin-top:4px">'+(siren?esc(siren):'Non renseigné')+'</div>'))+
      step(2,s.enabled,'Facture électronique activée','<div class="hrow sp" style="margin-top:6px;gap:10px"><span class="xs mut">'+(regime==='association_exoneree'?'Association exonérée : vos ventes ne sont pas concernées, mais vous devez recevoir vos factures fournisseurs.':s.enabled?'Vos factures partent à la plateforme dès leur émission, une fois la structure raccordée.':'Désactivée : vos factures restent conformes (PDF Factur-X) mais rien ne part à la plateforme.')+'</span>'+(mgr?U.tog(!!s.enabled,'ei-on'):'')+'</div>')+
      step(3,connected,'Raccorder votre structure à la plateforme agréée',
        '<div class="xs mut">'+(s.sandbox?'En mode essai, le raccordement est simulé et immédiat.':'Vous serez dirigé vers SUPER PDP pour créer votre compte gratuit (ou vous connecter) et autoriser '+esc(PL.brandName())+' à transmettre vos factures. Retour ici automatiquement.')+'</div>'+
        (connected&&acc.directory?'<div class="xs" style="margin-top:6px">'+(acc.directory==='created'||acc.directory==='exists'?ICON('checkc','sm')+' Inscrite à l’annuaire : vos fournisseurs peuvent vous envoyer leurs factures.':acc.directory==='pending'?ICON('hourglass','sm')+' Inscription à l’annuaire en cours (quelques heures en général).':ICON('alert','sm')+' Inscription à l’annuaire à vérifier sur votre compte SUPER PDP.')+'</div>':'')+
        '<div class="hrow wrap" style="--g:8px;margin-top:8px">'+(owner&&!connected?'<button class="btn pri sm" data-con'+(siren?'':' disabled')+'>'+ICON('plug','sm')+'Raccorder</button>':'')+
        (connected&&mgr?'<button class="btn sm" data-sync>'+ICON('refresh','sm')+'Synchroniser maintenant</button>':'')+(connected&&owner?'<button class="btn ghost sm" data-dis>Déconnecter</button>':'')+
        (!owner&&!connected?'<span class="xs mut">Seul le gérant titulaire peut raccorder la structure.</span>':'')+'</div>')+
      '</div></div></div>';

    /* 4. Factures transmises */
    var inv=s.invoices||[];
    h+='<div class="card" style="margin-top:16px"><div class="ch"><div><h3>Vos factures</h3><div class="xs mut">Aux professionnels : transmises au client par la plateforme. Aux particuliers : comptées dans l’e-reporting.</div></div></div>'+
      (inv.length?'<div class="list">'+inv.map(function(x){return '<div class="li" data-inv="'+esc(x.id)+'" style="cursor:pointer"><span class="ico">'+ICON(x.channel==='b2b'?'invoice':'user')+'</span><div class="grow" style="min-width:0"><div class="t ellip"><b class="num">'+esc(x.number)+'</b> · '+esc(x.customer_name||'')+'</div><div class="s ellip">'+(x.kind==='credit_note'?'Avoir · ':'')+(x.channel==='b2b'?'Client professionnel':'Particulier')+' · '+(x.kind==='credit_note'?'− ':'')+eur(x.total_ttc)+(x.error?' · <span style="color:var(--bad)">'+esc(x.error)+'</span>':'')+'</div></div><div class="r">'+U.chip(esc(x.label),x.tone,true)+'</div></div>'}).join('')+'</div>'
        :'<div class="cb">'+U.empty('invoice','Pas encore de facture émise','Émettez une facture depuis Facturation : elle apparaît ici avec son état.','<button class="btn sm" data-go="facturation">Aller à Facturation</button>')+'</div>')+'</div>';

    /* 5. E-reporting */
    var reps=(s.reports||[]).filter(function(r){return r.status!=='empty'});
    h+='<div class="card" style="margin-top:16px"><div class="ch"><div><h3>E-reporting</h3><div class="xs mut">'+(s.ereporting==='per_invoice'?'La plateforme calcule les totaux à partir de vos factures aux particuliers et de vos encaissements.':'Totaux des ventes aux particuliers et des encaissements, par période, le lendemain de chaque fin de période.')+'</div></div></div>'+
      (reps.length?'<div class="list">'+reps.map(function(r){var st=REP[r.status]||[r.status,''];if(s.sandbox&&r.status==='submitted')st=['Calculé (mode essai : non transmis)',''];
        return '<div class="li"><span class="ico">'+ICON(r.kind==='payments'?'wallet':'grid')+'</span><div class="grow"><div class="t">'+(r.kind==='payments'?'Encaissements':'Ventes aux particuliers')+' · '+esc(period(r))+'</div>'+(r.error?'<div class="s" style="color:var(--bad)">'+esc(r.error)+'</div>':'')+'</div><div class="r">'+U.chip(esc(st[0]),st[1],true)+'</div></div>'}).join('')+'</div>'
        :'<div class="cb"><p class="lv-note" style="margin:0">Rien à déclarer pour l’instant. '+(connected?'La première période sera traitée le lendemain de sa fin.':'L’e-reporting démarre une fois la structure raccordée.')+'</p></div>')+'</div>';

    /* 6. Factures fournisseurs reçues */
    h+='<div class="card" style="margin-top:16px"><div class="ch"><div><h3>Factures de vos fournisseurs</h3><div class="xs mut">Reçues par la plateforme, ou déposées par vous (PDF Factur-X ou XML reçu par e-mail). Rangées dans vos achats pour le comptable.</div></div>'+
      (mgr?'<div class="hrow wrap" style="--g:6px"><label class="btn sm" style="cursor:pointer">'+ICON('upload','sm')+'Déposer une facture<input type="file" accept=".pdf,.xml,application/pdf,application/xml,text/xml" data-up hidden></label>'+(s.sandbox?'<button class="btn ghost sm" data-sim>Simuler une réception</button>':'')+'</div>':'')+'</div>'+
      (purchases.length?'<div class="list">'+purchases.map(function(p){var st=PUR[p.status]||[p.status,''];
        return '<div class="li" data-pur="'+esc(p.id)+'" style="cursor:pointer"><span class="ico">'+ICON('doc')+'</span><div class="grow" style="min-width:0"><div class="t ellip"><b>'+esc(p.supplier_name||'Fournisseur')+'</b> · '+esc(p.number||'')+'</div><div class="s ellip">'+(p.issue_date?F.date(p.issue_date)+' · ':'')+eur(p.total_ttc)+(p.platform_status?' · fournisseur prévenu : '+esc(p.platform_status):'')+(p.source==='pa'?' · reçue par la plateforme':p.source==='upload'?' · déposée à la main':'')+'</div></div><div class="r">'+U.chip(esc(st[0]),st[1],true)+'</div></div>'}).join('')+'</div>'
        :'<div class="cb">'+U.empty('doc','Aucune facture fournisseur pour l’instant',connected?'Elles arrivent ici toutes seules dès qu’un fournisseur vous en envoie une.':'Raccordez la structure pour les recevoir automatiquement, ou déposez un fichier reçu par e-mail.')+'</div>')+'</div>';

    body.innerHTML=h;P.animate&&P.animate(body);
    bind(s,purchases);
  }

  function bind(s,purchases){
    var on=function(sel,f){var e=body.querySelector(sel);if(e)e.onclick=function(ev){f(e,ev)}};
    on('[data-siren]',function(b){var v=(body.querySelector('#ei-siren').value||'').replace(/\D/g,''),reg=body.querySelector('#ei-reg').value;
      if(v&&v.length!==9&&v.length!==14){P.toast('Le SIREN compte 9 chiffres (ou 14 pour un SIRET).',{icon:'alert'});return}
      var p={vat_regime:reg};if(v.length===14)p.siret=v;else if(v)p.siren=v;
      btnBusy(b,true);PL.patch('/api/onboarding/club',p).then(function(){P.toast('Enregistré');if(D.club){D.club.siret=v.length===14?v:D.club.siret}run()},function(e){btnBusy(b,false);PL.fail(e)})});
    var t=body.querySelector('#ei-on');if(t){t.setAttribute('data-manual','');t.onclick=function(){var v=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',v);
      PL.put('/api/invoicing/settings',{einvoicing_enabled:v}).then(function(){P.toast(v?'Facture électronique activée':'Facture électronique désactivée');run()},function(e){t.setAttribute('aria-checked',!v);PL.fail(e)})}}
    on('[data-con]',function(b){btnBusy(b,true);PL.post('/api/einvoicing/connect',{}).then(function(r){
      if(r.authorize_url){P.toast('Ouverture de SUPER PDP…');PL.openUrl(r.authorize_url);return}
      P.toast(r.status==='connected'?'Structure raccordée'+(s.sandbox?' (mode essai)':''):'Raccordement en cours');run()},function(e){btnBusy(b,false);PL.fail(e,'Raccordement')})});
    on('[data-dis]',function(b){if(!confirm('Déconnecter la structure de la plateforme ? Vos factures ne partiront plus et vous ne recevrez plus celles de vos fournisseurs dans '+PL.brandName()+'.'))return;
      btnBusy(b,true);PL.del('/api/einvoicing/connect').then(function(){P.toast('Structure déconnectée');run()},function(e){btnBusy(b,false);PL.fail(e)})});
    on('[data-sync]',function(b){btnBusy(b,true);PL.post('/api/einvoicing/sync',{}).then(function(){P.toast('Synchronisé');run()},function(e){btnBusy(b,false);PL.fail(e)})});
    on('[data-sim]',function(b){btnBusy(b,true);PL.post('/api/einvoicing/sandbox/incoming',{}).then(function(){return s.account&&s.account.status==='connected'?PL.post('/api/einvoicing/sync',{}):null}).then(function(){P.toast(s.account&&s.account.status==='connected'?'Facture de test reçue (mode essai)':'Facture de test déposée : raccordez la structure pour la recevoir.');run()},function(e){btnBusy(b,false);PL.fail(e)})});
    var up=body.querySelector('[data-up]');if(up)up.onchange=function(){var f=up.files&&up.files[0];if(!f)return;if(f.size>10*1024*1024){P.toast('Fichier trop lourd (10 Mo au plus).',{icon:'alert'});return}
      var fd=new FormData();fd.append('file',f,f.name);P.toast('Lecture de la facture…',{icon:'upload'});
      PL.post('/api/accounting/purchases/upload',fd).then(function(r){var p=r.purchase||{};P.toast('Facture '+(p.number||'')+' de '+(p.supplier_name||'votre fournisseur')+' rangée dans vos achats');run()},function(e){up.value='';PL.fail(e,'Dépôt')})};
    body.querySelectorAll('[data-inv]').forEach(function(r){r.onclick=function(){PL.get('/api/invoices/'+r.getAttribute('data-inv')).then(function(j){PL.invoiceSheet(j.invoice||j,run)},function(e){PL.fail(e)})}});
    body.querySelectorAll('[data-pur]').forEach(function(r){r.onclick=function(){var p=purchases.filter(function(x){return x.id===r.getAttribute('data-pur')})[0];if(p)purchaseSheet(p,run)}});
    body.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){P.go(b.getAttribute('data-go'))}});
  }
}

/* Fiche d'une facture fournisseur : valider, contester, refuser ; le fournisseur est prévenu par la plateforme. */
function purchaseSheet(p,done){var mgr=PL.isManager(),st=PUR[p.status]||[p.status,''];
  var vb=(p.vat_breakdown||[]).filter(function(v){return v.base||v.vat});
  var sh=P.sheet({title:esc(p.supplier_name||'Facture fournisseur'),icon:'doc',body:'<div class="stack" style="--g:14px"><div class="hrow sp"><div><div class="big num">'+eur(p.total_ttc)+'</div><div class="mut">'+esc(p.number||'')+(p.issue_date?' · '+F.dateY(p.issue_date):'')+'</div></div>'+U.chip(esc(st[0]),st[1],true)+'</div>'+
    '<dl class="lv-kv"><dt>Fournisseur</dt><dd>'+esc(p.supplier_name||'')+(p.supplier_siren?' · SIREN '+esc(p.supplier_siren):'')+'</dd><dt>Hors taxes</dt><dd>'+eur(p.total_ht)+'</dd><dt>TVA</dt><dd>'+eur(p.total_vat)+(vb.length?' ('+vb.map(function(v){return (v.rate_bp/100).toString().replace('.',',')+' %'}).join(', ')+')':'')+'</dd>'+(p.due_date?'<dt>Échéance</dt><dd>'+F.dateY(p.due_date)+'</dd>':'')+'<dt>Compte</dt><dd>'+esc(p.account||'')+'</dd>'+(p.platform_status?'<dt>Fournisseur prévenu</dt><dd>'+esc(p.platform_status)+'</dd>':'')+'</dl>'+
    '<div class="lv-inv-act">'+(p.has_pdf?'<button class="btn" data-pdf>'+ICON('download','sm')+'PDF</button>':'')+'<button class="btn ghost" data-xml>'+ICON('download','sm')+'Données XML</button></div>'+
    (mgr?'<div class="eyebrow">Votre décision</div><p class="lv-note" style="margin:0">'+(p.source==='pa'?'Elle est transmise au fournisseur par la plateforme.':'Facture déposée à la main : prévenez le fournisseur vous-même si besoin.')+'</p>'+
      '<label class="lv-fl"><span>Motif (pour un litige ou un refus)</span><input class="in" id="pu-r" maxlength="200" placeholder="Ex. livraison incomplète, prix différent du devis"></label>'+
      '<div class="hrow wrap" style="--g:8px"><button class="btn pri" data-st="approved">'+ICON('check','sm')+'Valider</button><button class="btn" data-st="paid">'+ICON('wallet','sm')+'Marquer payée</button><button class="btn" data-st="disputed">Contester</button><button class="btn ghost" data-st="refused" style="color:var(--bad)">Refuser</button></div>':'')+
    '<div class="lv-x"></div></div>',foot:''});
  var X=sh.querySelector('.lv-x');
  var pdf=sh.querySelector('[data-pdf]');if(pdf)pdf.onclick=function(){PL.download('/api/accounting/purchases/'+p.id+'/pdf').catch(function(e){PL.fail(e)})};
  sh.querySelector('[data-xml]').onclick=function(){PL.download('/api/accounting/purchases/'+p.id+'/xml').catch(function(e){PL.fail(e)})};
  sh.querySelectorAll('[data-st]').forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-st'),r=(sh.querySelector('#pu-r').value||'').trim();
    if((v==='refused'||v==='disputed')&&!r){X.innerHTML=msg('','Indiquez le motif : il est transmis au fournisseur.');sh.querySelector('#pu-r').focus();return}
    btnBusy(b,true);PL.patch('/api/accounting/purchases/'+p.id,{status:v,reason:r||undefined}).then(function(j){var pl=j.platform;
      sh.close();P.toast((PUR[v]||[v])[0]+(pl?(pl.sent?' · fournisseur prévenu ('+pl.label+')':' · '+pl.message):''),{ms:pl&&!pl.sent?6500:3500,icon:pl&&!pl.sent?'info':undefined});(done||P.rerender)()},function(e){btnBusy(b,false);X.innerHTML=msg('',esc(PL.msg(e)))})}});
}
PL.purchaseSheet=purchaseSheet;

P.mod({id:'lv-einvoice',role:'gerant',group:'Finances',title:'Facture électronique',icon:'invoice',n:12,phoneTitle:'Facture électronique',render:renderEinvoice});
P.mod({id:'cpt-einvoice',role:'comptable',group:'Comptabilité',title:'Facture électronique',icon:'invoice',n:25,short:'Facture élec.',render:renderEinvoice});
PL.PATHS=PL.PATHS||{};PL.PATHS['/reglages/facture-electronique']='lv-einvoice';PL.PATHS['/facture-electronique']='lv-einvoice';
})();
