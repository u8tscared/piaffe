/* Vue gérant · Plateforme : assistant IA, connecteurs / API / MCP, import et onboarding, réglages (lot I) */
(function(){
var D=P.D,F=P.fmt,U=P.ui,C=P.chart,$=P.$,$$=P.$$,esc=F.esc;
function sum(a,f){return a.reduce(function(s,x){return s+(f?f(x):x)},0)}
function norm(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
function clip(t,msg){try{var p=navigator.clipboard&&navigator.clipboard.writeText(t);if(p&&p.catch)p.catch(function(){})}catch(e){}P.toast(msg||'Copié dans le presse-papiers',{icon:'copy'})}
var LOGS=[];
function XF(k,n,o,m){var f=P['x'+k];if(f){f(n,o);P.toast(m||(n+' téléchargé'),{icon:'download'})}else P.toast('Téléchargement indisponible sur cet appareil',{icon:'alert'})}P.XF=XF;
function CONVTXT(){return $$('.view .pfa-u, .view .pfa-a, .view [data-msg]').map(function(m){return m.innerText.replace(/\s+/g,' ').trim()}).filter(Boolean).slice(0,40)}
function on(root,sel,fn,ev){$$(sel,root).forEach(function(b){b.addEventListener(ev||'click',function(e){fn(b,e)})})}
/* Logos dessinés : un motif géométrique propre à chaque service, tracé au trait 1,8 sur une pastille dégradée */
var MK=['<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>','<path d="M5 7h14M5 12h10M5 17h6"/><circle class="f" cx="18" cy="17" r="1.6"/>','<path d="M3 9.5c3-4 6 4 9 0s6 4 9 0M3 15.5c3-4 6 4 9 0s6 4 9 0"/>','<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>',
 '<path d="M12 12c0-5 3-7.500 7-7.500 0 3.500-2.500 7.500-7 7.500zm0 0c0 5-3 7.500-7 7.500 0-3.500 2.500-7.500 7-7.500z"/><circle class="f" cx="12" cy="12" r="1.700"/>','<path d="M12 3.500l7.400 4.250v8.500L12 20.500l-7.400-4.250v-8.500z"/><circle class="f" cx="12" cy="12" r="2.600"/>',
 '<path d="M4 17.500a8 8 0 0 1 16 0M3.500 17.500h17"/><circle class="f" cx="12" cy="8" r="2"/>','<path d="M12 3.500l8.500 8.500-8.500 8.500L3.500 12z"/><path d="M12 3.500v17"/>','<path d="M3.500 18.500l5-9 5 9zM10.500 18.500l5-9 5 9z"/>',
 '<circle cx="8" cy="8" r="2.800"/><circle cx="16" cy="8" r="2.800"/><circle cx="8" cy="16" r="2.800"/><circle class="f" cx="16" cy="16" r="2.800"/>','<path d="M17 6.500c-1.500-1.800-9-2.500-9 2 0 4.500 9 2.500 9 7 0 4.500-7.500 3.800-9 2"/>',
 '<path d="M4 15l8-7 8 7"/><path d="M4 20l8-7 8 7"/>','<circle cx="12" cy="12" r="8"/><path class="f" d="M12 4a8 8 0 0 1 0 16z"/>','<rect x="4" y="4" width="16" height="16" rx="4.500"/><rect class="f" x="9" y="9" width="6" height="6" rx="1.500"/>'];
function mkOf(t){var h=7;String(t).split('').forEach(function(ch,i){h=(h*31+ch.charCodeAt(0)*(i+3))%9973});return MK[h%MK.length]}
function lg(txt,c,cls){var ic=/</.test(txt);return '<span class="pf-lg '+(ic?'':'mk ')+(cls||'')+'" style="--c:'+(c||'var(--acc)')+'"'+(ic?'':' title="'+esc(String(txt))+'"')+'>'+(ic?txt:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+mkOf(txt)+'</svg>')+'</span>'}
function go(id,params,label){if(P.mods[id])P.go(id,params);else P.toast('L’écran « '+(label||id)+' » s’ouvre dans la démo complète',{icon:'info'})}
function sheet(){return $('.sheet',P.app())}
/* coloration légère du code (JSON, cURL, JS, Python) avec les jetons */
function code(src){var s=esc(src);
  s=s.replace(/(&quot;[^&\n]*?&quot;)(\s*:)?/g,function(m,a,b){return '<span class="'+(b?'k':'s')+'">'+a+'</span>'+(b||'')});
  s=s.replace(/(^|[\s\[,:(])(-?\d[\d_.]*)(?=[\s,\]})]|$)/gm,'$1<span class="n">$2</span>');
  s=s.replace(/\b(true|false|null|GET|POST|PATCH|DELETE|curl|import|const|await|print|def|return)\b/g,'<span class="b">$1</span>');
  s=s.replace(/(^|\n)(\s*(#|\/\/)[^\n]*)/g,'$1<span class="c">$2</span>');
  return s}
function pre(src,o){o=o||{};return '<div class="pf-code'+(o.cls?' '+o.cls:'')+'">'+(o.title?'<div class="pf-ct"><span>'+o.title+'</span>'+(o.copy===false?'':'<button class="btn ghost sm" data-copy title="Copier">'+ICON('copy','sm')+'Copier</button>')+'</div>':'')+'<pre>'+code(src)+'</pre></div>'}
function bindCopy(root){on(root,'[data-copy]',function(b){var p=b.closest('.pf-code').querySelector('pre');clip(p.textContent,'Code copié')})}
function quiet(){P.pf.q=true;try{P.rerender()}finally{P.pf.q=false}}
P.pf={quiet:quiet,sum:sum,norm:norm,clip:clip,on:on,lg:lg,go:go,sheet:sheet,code:code,pre:pre,bindCopy:bindCopy};

P.css(`
.pf-lg{width:40px;height:40px;border-radius:11px;display:inline-grid;place-items:center;flex:none;font:700 13px var(--f-display);letter-spacing:-.02em;color:var(--c);background:color-mix(in srgb,var(--c) 13%,var(--surface));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 22%,transparent)}
.pf-lg.sm{width:30px;height:30px;border-radius:9px;font-size:13px}
.pf-lg.lg{width:52px;height:52px;border-radius:14px;font-size:16px}
.pf-lg svg.i{width:19px;height:19px}
.pf-code{border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);min-width:0;overflow:hidden}
.pf-code pre{margin:0;padding:12px 14px;font:400 13px/1.6 var(--f-mono);color:var(--ink-2);overflow-x:auto;white-space:pre;tab-size:2}
.pf-code .pf-ct{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 6px 6px 14px;border-bottom:1px solid var(--line);font:500 13px var(--f-mono);color:var(--mut)}
.pf-code .k{color:var(--acc)}.pf-code .s{color:var(--ok)}.pf-code .n{color:var(--warn)}.pf-code .b{color:var(--c5);font-weight:500}.pf-code .c{color:var(--mut-2)}
.pf-mono{font:500 13px var(--f-mono);letter-spacing:-.01em}
.pf-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 16px;font-size:13px;margin:0}
.pf-kv dt{color:var(--mut)}.pf-kv dd{margin:0;font-weight:500;min-width:0}
.pf-sec{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:6px 0 -2px}
.pf-sec h2{font-size:19px;letter-spacing:-.025em}
.pf-sec p{color:var(--mut);font-size:13px;margin-top:3px;max-width:68ch}
.pf-row{display:flex;align-items:center;gap:12px;padding:12px 16px;min-width:0;position:relative}
.pf-row+.pf-row{border-top:1px solid var(--line)}
.pf-row .t{font-weight:600;font-size:13.5px}.pf-row .d{font-size:13px;color:var(--mut)}
.pf-tap{min-height:44px}
.pf-sw{animation:pfSw 240ms var(--e-out) both}
@keyframes pfSw{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pf-sw{animation:none}}
.pf-step{width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;font:700 13px var(--f-text);flex:none;background:var(--bg-2);color:var(--mut);transition:background var(--t-2),color var(--t-2)}
.pf-step.on{background:var(--acc);color:var(--acc-ink)}.pf-step.ok{background:var(--ok-pale);color:var(--ok)}
.pf-step svg.i{width:14px;height:14px;stroke-width:2.4}
@container main (max-width:520px){.pf-sec h2{font-size:17px}}

/* ---------- Assistant ---------- */
.view:has(>.page>.pfa-root){overflow:hidden;padding-bottom:0;display:flex;flex-direction:column}
.view:has(>.page>.pfa-root)>.page{flex:1;min-height:0;width:100%;display:flex;flex-direction:column}
.pfa-root{flex:1;min-height:0;display:flex;flex-direction:column}
.pfa-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.pfa-head h1{font-size:30px;letter-spacing:-.035em;line-height:1.05}
.pfa-head .sub{color:var(--mut);font-size:14px;margin-top:6px}
.pfa-main{flex:1;min-height:0;display:grid;grid-template-columns:272px minmax(0,1fr);gap:14px;padding-bottom:22px}
.pfa-hist{display:flex;flex-direction:column;min-height:0;overflow:hidden}
.pfa-hl{flex:1;overflow-y:auto;padding:0 8px 10px;scrollbar-width:thin}
.pfa-hg{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mut-2);padding:12px 8px 4px}
.pfa-hi{display:block;width:100%;text-align:left;padding:8px 10px;border-radius:var(--r-sm);transition:background var(--t-1)}
.pfa-hi:hover{background:var(--surface-2)}
.pfa-hi[aria-current="true"]{background:var(--acc-pale)}
.pfa-hi b{display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfa-hi span{display:block;font-size:13px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfa-chat{display:flex;flex-direction:column;min-height:0;overflow:hidden}
.pfa-bar{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 18px;border-bottom:1px solid var(--line);min-width:0}
.pfa-bar b{font-size:14px;letter-spacing:-.01em}
.pfa-thread{flex:1;min-height:0;overflow-y:auto;padding:22px 24px 10px;position:relative}
.pfa-col{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:20px}
.pfa-u{align-self:flex-end;max-width:82%;background:var(--acc);color:var(--acc-ink);padding:10px 14px;border-radius:16px 16px 5px 16px;font-size:14px;line-height:1.45;animation:rise var(--t-4) var(--e-out) both}
.pfa-a{display:grid;grid-template-columns:30px minmax(0,1fr);gap:12px;align-items:start;animation:rise var(--t-4) var(--e-out) both}
.pfa-orb{width:30px;height:30px;border-radius:10px;background:var(--navy);display:grid;place-items:center;flex:none}
.pfa-txt{font-size:14.5px;line-height:1.55;color:var(--ink);padding-top:4px}
.pfa-txt b{font-weight:650}
.pfa-card{margin-top:12px;padding:14px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.pfa-acts{margin-top:12px}
.pfa-src{display:flex;align-items:center;gap:7px;margin-top:10px;font-size:13px;color:var(--mut);flex-wrap:wrap}
.pfa-src code{font:500 13px var(--f-mono);padding:1px 6px;border-radius:5px;background:var(--bg-2);color:var(--ink-2)}
.pfa-tb{width:100%;border-collapse:collapse;font-size:13px}
.pfa-tb th{text-align:left;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);padding:0 8px 7px 0;white-space:nowrap}
.pfa-tb td{padding:7px 8px 7px 0;border-top:1px solid var(--line);vertical-align:middle}
.pfa-tb td:last-child,.pfa-tb th:last-child{padding-right:0}
.pfa-tb .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.pfa-tb .who{display:flex;align-items:center;gap:8px;min-width:0;font-weight:600}
.pfa-tb .who small{display:block;font-weight:500;color:var(--mut);font-size:13px}
.pfa-stat{display:flex;gap:18px;flex-wrap:wrap}
.pfa-stat div{min-width:0}.pfa-stat b{display:block;font:700 22px/1.1 var(--f-display);letter-spacing:-.03em;font-variant-numeric:tabular-nums}.pfa-stat span{font-size:13px;color:var(--mut)}
.pfa-prev{border-radius:var(--r-md);box-shadow:inset 0 0 0 1.5px var(--acc-line);background:var(--surface);overflow:hidden}
.pfa-ph{display:flex;align-items:center;gap:8px;padding:9px 12px;background:var(--acc-pale);font-size:13px;font-weight:600;color:var(--ink)}
.pfa-ph svg.i{color:var(--acc)}
.pfa-ph .chip{margin-left:auto;background:var(--surface)}
.pfa-pb{padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.pfa-pb h4{font-size:15px;letter-spacing:-.015em}
.pfa-quote{padding:10px 12px;border-radius:var(--r-sm);background:var(--surface-2);font-size:13px;line-height:1.5;color:var(--ink-2);box-shadow:inset 0 0 0 1px var(--line)}
.pfa-pf{display:flex;gap:8px;padding:10px 14px 12px;flex-wrap:wrap;align-items:center}
.pfa-think{display:flex;align-items:center;gap:10px;color:var(--mut);font-size:13px;padding-top:5px}
.pfa-think .typing{padding:0}
.pfa-wel{max-width:720px;margin:0 auto;padding:18px 0 8px;display:flex;flex-direction:column;gap:18px}
.pfa-wel h2{font-size:26px;letter-spacing:-.035em;line-height:1.12}
.pfa-sg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pfa-sg button{display:flex;gap:10px;align-items:flex-start;text-align:left;padding:12px 14px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);font-size:13.5px;font-weight:500;line-height:1.4;min-height:56px;transition:box-shadow var(--t-2),transform var(--t-2) var(--e-out)}
.pfa-sg button:hover{box-shadow:inset 0 0 0 1px var(--acc-line),var(--shadow-2);transform:translateY(-1px)}
.pfa-sg button svg.i{color:var(--acc);margin-top:1px}
.pfa-foot{padding:8px 16px 12px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px}
.pfa-fu{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;max-width:780px;width:100%;margin:0 auto}
.pfa-fu button{flex:none;font-size:13px;font-weight:500;padding:6px 11px;border-radius:99px;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);white-space:nowrap;color:var(--ink-2)}
.pfa-fu button:hover{color:var(--ink);box-shadow:inset 0 0 0 1px var(--line-2)}
.app.mobile .pfa-fu button{min-height:44px}
.pfa-comp{display:flex;align-items:center;gap:6px;padding:5px 5px 5px 6px;border-radius:16px;box-shadow:inset 0 0 0 1px var(--line-2),var(--shadow-1);background:var(--surface);max-width:780px;width:100%;margin:0 auto;transition:box-shadow var(--t-2)}
.pfa-comp:focus-within{box-shadow:inset 0 0 0 1.5px var(--acc),var(--ring)}
.pfa-comp input{flex:1;border:0;outline:0;background:none;min-width:0;height:44px;font-size:15px;padding:0 6px}
.pfa-comp .btn.icon{width:44px;height:44px;border-radius:12px}
.pfa-comp.rec input,.pfa-comp.rec [data-attach]{display:none}
.pfa-comp:not(.rec) .pfa-live{display:none}
.pfa-live{flex:1;min-width:0;display:flex;align-items:center;gap:12px;height:44px;padding-left:8px}
.pfa-wave{display:flex;align-items:center;gap:3px;height:28px;flex:none}
.pfa-wave i{width:3px;border-radius:2px;background:var(--acc);height:6px;animation:pfaW 900ms var(--e-in-out) infinite;animation-delay:calc(var(--i)*-87ms)}
@keyframes pfaW{0%,100%{height:5px}50%{height:calc(8px + var(--h)*1px)}}
.pfa-live span{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;direction:rtl;text-align:left}
.pfa-live span bdi{direction:ltr}
.pfa-comp.rec [data-mic]{background:var(--bad);color:var(--acc-ink);box-shadow:none}
.pfa-legal{font-size:13px;color:var(--mut);text-align:center}
.pfa-hbtn{display:none}
.app.mobile .pfa-head h1{display:none}
.app.mobile .pfa-root .btn.icon.sm,.app.mobile .pfa-head .btn.icon.sm,.app.mobile .pfc-demo .btn.icon.sm,.app.mobile .btn.icon.sm[data-cap]{width:44px;height:44px}
.app.mobile .pfc-df .sc button{min-width:36px;min-height:36px}
.pfa-auto{display:flex;flex-direction:column;gap:12px;padding:16px}
.pfa-auto .hd{display:flex;gap:12px;align-items:flex-start}
.pfa-jr{display:grid;grid-template-columns:58px 30px minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 16px}
.pfa-jr+.pfa-jr{border-top:1px solid var(--line)}
.pfa-jr .tm{font-size:13px;color:var(--mut);font-variant-numeric:tabular-nums}
.pfa-jr .r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.pfa-jd{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);padding:14px 16px 6px}
@container main (max-width:900px){.pfa-main{grid-template-columns:minmax(0,1fr)}.pfa-hist{display:none}.pfa-hbtn{display:inline-flex}}
@container main (max-width:760px){
 .pfa-head{margin-bottom:10px}.pfa-head .seg{width:100%}.pfa-head .seg button{flex:1;justify-content:center;height:36px}
 .pfa-main{padding-bottom:10px}.pfa-thread{padding:14px 14px 8px}.pfa-foot{padding:8px 10px 10px}
 .pfa-sg{grid-template-columns:minmax(0,1fr)}.pfa-wel h2{font-size:22px}.pfa-legal{display:none}
 .pfa-a{grid-template-columns:minmax(0,1fr)}.pfa-a>.pfa-orb{display:none}
 .pfa-jr{grid-template-columns:30px minmax(0,1fr);row-gap:6px}.pfa-jr .tm{display:none}.pfa-jr .r{grid-column:2;justify-content:flex-start}
 .pfa-u{max-width:90%}
}
`);

/* =====================================================================
   Données propres au lot
   ===================================================================== */
D.aiAutomations=D.aiAutomations||[
 {id:'au1',name:'Point sur les impayés',when:'Chaque lundi à 8 h',what:'Je liste les factures en retard par ancienneté et je prépare les relances. Vous validez l’envoi.',to:'Claire Dumont',ch:'E-mail',last:'lun. 16 nov. à 8 h 00',next:'lun. 23 nov.',on:true,ic:'invoice',q:'Qui n’a pas payé ce mois-ci ?'},
 {id:'au2',name:'Résumé du matin',when:'Tous les jours à 7 h',what:'Chevaux à surveiller, reprises du jour, soins prévus et argent à encaisser, en une notification.',to:'Claire Dumont',ch:'Notification',last:'aujourd’hui à 7 h 00',next:'demain',on:true,ic:'today',q:'Fais-moi le point du matin'},
 {id:'au3',name:'Échéances de soins',when:'Chaque vendredi à 17 h',what:'Vaccins, vermifuges et ferrures des trois semaines à venir, envoyés à l’équipe des soigneurs.',to:'Antoine Leroy, Lucie Petit',ch:'Notification',last:'ven. 13 nov. à 17 h 00',next:'ven. 20 nov.',on:true,ic:'care',q:'Quels chevaux doivent être vaccinés ou vermifugés dans les trois prochaines semaines ?'},
 {id:'au4',name:'Stocks sous le seuil',when:'Dès qu’un seuil est franchi',what:'Je prépare la commande chez le fournisseur habituel. Rien ne part sans votre accord.',to:'Claire Dumont',ch:'Notification',last:'aujourd’hui à 6 h 12',next:'en continu',on:true,ic:'stock',q:'Où en sont les stocks ?'},
 {id:'au5',name:'Licences à renouveler',when:'Le 1er de chaque mois',what:'Adhérents sans licence FFE pour le millésime en cours, avec le message de rappel prêt à partir.',to:'Manon Lemoine',ch:'E-mail',last:'dim. 1er nov. à 9 h 00',next:'mar. 1er déc.',on:true,ic:'members',q:'Quels adhérents n’ont pas encore leur licence 2027 ?'},
 {id:'au6',name:'Bilan du mois pour le cabinet comptable',when:'Le dernier jour du mois',what:'Export des écritures au format FEC et synthèse du chiffre d’affaires par activité.',to:'Cabinet Fidélis (comptable)',ch:'E-mail',last:'sam. 31 oct. à 18 h 00',next:'lun. 30 nov.',on:false,ic:'accounting',q:'Quel est mon chiffre d’affaires par activité ?'}];
D.aiLog=D.aiLog||[
 {d:'Aujourd’hui',t:'9 h 32',src:'Stabl AI',who:'s01',tool:'impayes_lister',what:'A lu les factures en retard pour répondre à une question',kind:'L',st:'read'},
 {d:'Aujourd’hui',t:'9 h 14',src:'Claude (MCP)',who:'s01',tool:'ajouter_soin',what:'A ajouté au registre de Tornado : vermifuge fait ce matin, après accord de Claire',kind:'E',st:'ok'},
 {d:'Aujourd’hui',t:'9 h 13',src:'Claude (MCP)',who:'s01',tool:'soins_a_venir',what:'A lu les soins des sept prochains jours',kind:'L',st:'read'},
 {d:'Aujourd’hui',t:'8 h 15',src:'Stabl AI',who:'s01',tool:'sante_echeances',what:'A lu les échéances de soins des trois semaines à venir',kind:'L',st:'read'},
 {d:'Aujourd’hui',t:'7 h 00',src:'Automatisation',who:'s01',tool:'ecurie_tableau_de_bord',what:'A préparé le résumé du matin',kind:'L',st:'read'},
 {d:'Aujourd’hui',t:'6 h 12',src:'Automatisation',who:'s01',tool:'taches_lister_ou_creer',what:'A préparé une commande de 60 sacs de copeaux chez Litière Pro',kind:'E',st:'wait'},
 {d:'Hier',t:'18 h 47',src:'Stabl AI',who:'s09',tool:'cours_inscrire',what:'A inscrit Zoé Laurent au rattrapage de samedi 15 h',kind:'E',st:'ok',undo:true},
 {d:'Hier',t:'16 h 20',src:'ChatGPT (MCP)',who:'s09',tool:'adherents',what:'A lu la liste des licences à renouveler',kind:'L',st:'read'},
 {d:'Hier',t:'11 h 05',src:'Stabl AI',who:'s01',tool:'facture_emettre',what:'Émission de 3 factures de coaching refusée par Claire à l’aperçu',kind:'E',st:'cancel'},
 {d:'Hier',t:'10 h 58',src:'Stabl AI',who:'s01',tool:'facture_creer_brouillon',what:'A préparé 3 factures de coaching en brouillon',kind:'E',st:'ok',undo:true},
 {d:'Lundi 16 novembre',t:'8 h 02',src:'Automatisation',who:'s01',tool:'relance_preparer',what:'A envoyé 6 relances d’impayés après validation',kind:'E',st:'ok'},
 {d:'Lundi 16 novembre',t:'8 h 00',src:'Automatisation',who:'s01',tool:'impayes_lister',what:'A préparé le point hebdomadaire sur les impayés',kind:'L',st:'read'},
 {d:'Lundi 16 novembre',t:'7 h 41',src:'Stabl AI',who:'s04',tool:'cheval_soin_enregistrer',what:'A ajouté un soin au registre de Tornado (boiterie, glace 20 min)',kind:'E',st:'ok'}];
function logAI(what,tool,kind,st,undo){D.aiLog.unshift({d:'Aujourd’hui',t:'9 h 41',src:'Stabl AI',who:'s01',tool:tool,what:what,kind:kind||'E',st:st||'ok',undo:undo,fresh:true})}
P.pf.logAI=logAI;

/* =====================================================================
   Cerveau de l’assistant (vue gérant) : chiffres calculés depuis DATA
   ===================================================================== */
function tb(head,rows){return '<table class="pfa-tb"><thead><tr>'+head.map(function(h){return '<th'+(h[1]?' class="n"':'')+'>'+h[0]+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c,i){return '<td'+(head[i]&&head[i][1]?' class="n"':'')+'>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'}
function who(id,sub){var p=D.person(id);return '<span class="who">'+U.av(id,'sm')+'<span>'+(p?p.first+' '+p.last:'')+(sub?'<small>'+sub+'</small>':'')+'</span></span>'}
function hwho(h,sub){return '<span class="who">'+U.hav(h,'sm')+'<span>'+h.name+(sub?'<small>'+sub+'</small>':'')+'</span></span>'}
function stat(items){return '<div class="pfa-stat">'+items.map(function(x){return '<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>'}).join('')+'</div>'}
function late(){return D.invoices.filter(function(i){return i.status==='en retard'})}
function dueLeft(i){var L=D.facts&&D.facts.leaInvoice;return L&&i.id===L.id?L.left:i.amount}
function lateBy(){var m={};late().forEach(function(i){var o=m[i.member]=m[i.member]||{id:i.member,amt:0,n:0,old:0};o.amt+=dueLeft(i);o.n++;o.old=Math.max(o.old,-F.days(i.due))});return Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.amt-a.amt})}
function healthDue(days){var o=[];D.horses.forEach(function(h){[['Vermifuge',h.worm,120],['Maréchal',h.farrier,49],['Vaccin',h.vacc,365]].forEach(function(k){var n=F.days(k[1])+k[2];if(n<=days)o.push({h:h,kind:k[0],n:n})})});
  D.care.forEach(function(c){var n=F.days(c.date);if(c.kind==='Vaccin'&&n>=0&&n<=days)o.push({h:D.horse(c.horse),kind:'Vaccin',n:n,note:c.note})});return o.sort(function(a,b){return a.n-b.n})}
function inDays(n){return n<0?'<span class="badc b">en retard de '+(-n)+' j</span>':n===0?'<span class="warnc b">aujourd’hui</span>':'dans '+n+' j'}
function findHorse(t){t=norm(t);return D.horses.find(function(h){var w=norm(h.name).split(' ')[0];return w.length>3&&t.indexOf(w)>=0})}
function fillOf(l){return l.riders.length/l.cap}
var DOW=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
var INT=[];function I(id,dom,ic,re,q,fn){INT.push({id:id,dom:dom,ic:ic,re:re,q:q,fn:fn})}

I('auto','Plateforme','repeat',/chaque (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|jour|matin|semaine|mois)|tous les (lundis|jours|matins|mois|vendredis)|automatis/i,'Chaque lundi, envoie-moi le point sur les impayés',function(t){
  var day=(t.match(/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/i)||['lundi'])[0].toLowerCase(),when=/jour|matin/i.test(t)&&!/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/i.test(t)?'Tous les jours à 8 h':/mois/i.test(t)?'Le 1er de chaque mois':'Chaque '+day+' à 8 h';
  var k=/vaccin|soin|vermifug/i.test(t)?['les échéances de soins','Échéances de soins','care','Quels chevaux doivent être vaccinés ?']:/stock|copeaux|foin/i.test(t)?['l’état des stocks','État des stocks','stock','Où en sont les stocks ?']:/licen/i.test(t)?['les licences à renouveler','Licences à renouveler','members','Quels adhérents n’ont pas leur licence ?']:/remplissage|reprise/i.test(t)?['le taux de remplissage des reprises','Remplissage des reprises','planning','Quel est mon taux de remplissage ?']:['le point sur les impayés','Point sur les impayés','invoice','Qui n’a pas payé ce mois-ci ?'];
  return {text:'Je peux m’en charger sans que vous ayez à y penser. Voici l’automatisation que je vous propose de créer.',tool:'automatisation.creer',src:['Automatisations'],
   actions:[{label:'Créer l’automatisation',icon:'repeat',undo:true,preview:{title:k[1]+', '+when.toLowerCase(),rows:[['Quand',when],['Quoi','Je vous envoie '+k[0]],['À qui','Claire Dumont, par e-mail et notification'],['Écritures','Aucune, cette automatisation ne fait que lire']],ok:'Créer l’automatisation'},
     run:function(){D.aiAutomations.unshift({id:'au'+Date.now(),name:k[1],when:when,what:'Je vous envoie '+k[0]+'. Créée depuis une conversation.',to:'Claire Dumont',ch:'E-mail',last:'jamais',next:when.toLowerCase(),on:true,ic:k[2],q:k[3],fresh:true});logAI('A créé l’automatisation « '+k[1]+' »','automatisation.creer','E','ok',true);P.toast('Automatisation créée : '+when.toLowerCase());return 'Automatisation créée'}},
    {label:'Voir mes automatisations',run:function(){AS.tab='auto';P.go('assistant');return 'Ouvert'}}]}});

I('matin','Écurie','today',/point du matin|r[ée]sum[ée]|quoi de neuf|aujourd.hui|ma journ[ée]e/i,'Fais-moi le point du matin',function(){
  var td=D.lessons.filter(function(l){return l.dow===2}),al=D.horses.filter(function(h){return h.status!=='ok'}),l=late();
  return {text:'Voici ce qui demande votre attention ce mardi. <b>'+al.filter(function(h){return h.status==='bad'}).length+' chevaux sont à surveiller de près</b>, le reste de la journée est sous contrôle.',src:['Chevaux','Planning','Facturation','Stocks'],tool:'ecurie_tableau_de_bord',
   card:stat([[td.length,'reprises aujourd’hui'],[sum(td,function(x){return x.riders.length}),'cavaliers attendus'],[al.length,'chevaux avec une alerte'],[F.eur(sum(l,function(i){return dueLeft(i)})),'d’impayés']])+
     tb([['Cheval'],['Alerte']],al.slice(0,5).map(function(h){return [hwho(h,h.box),'<span class="'+(h.status==='bad'?'badc b':'')+'">'+h.alerts[0]+'</span>']})),
   actions:[{label:'Ouvrir les chevaux à surveiller',icon:'horse',run:function(){go('chevaux',{},'Chevaux');return 'Ouvert'}},{label:'Recevoir ce point chaque matin',icon:'repeat',run:function(){AS.tab='auto';P.go('assistant');return 'Ouvert'}}]}});

I('cheval','Écurie','horse',/./,null,function(t){var h=findHorse(t);if(!h)return null;
  var o=h.owner?D.member(h.owner):null,care=D.care.filter(function(c){return c.horse===h.id&&F.days(c.date)>=0})[0],pct=Math.round(h.work/h.workMax*100);
  if(/co[uû]t|rapporte|rentab/i.test(t)){var feed=Math.round(h.ration.hay*30*.19+h.ration.grain*30*.72),far=Math.round(85*30/49),vet=Math.round(h.costMonth-feed-far-70);
    return {text:'<b>'+h.name+'</b> vous coûte environ <b>'+F.eur(h.costMonth)+' par mois</b> sur les trois derniers mois'+(h.kind==='club'?', pour '+h.work+' h de reprises par semaine.':', refacturés au propriétaire dans la pension à 520 €.'),src:['Alimentation','Soins','Comptabilité'],tool:'cheval_fiche',
     card:C.donut([{v:feed,c:'var(--acc)'},{v:far,c:'var(--c3)'},{v:Math.max(20,vet),c:'var(--c4)'},{v:70,c:'var(--c5)'}],{size:132,center:F.eur(h.costMonth),sub:'par mois'}).replace('<svg','<svg style="align-self:center"')+tb([['Poste'],['Par mois',1]],[['Foin et granulés',F.eur(feed)],['Maréchal',F.eur(far)],['Vétérinaire et soins',F.eur(Math.max(20,vet))],['Litière',F.eur(70)]]),
     actions:[{label:'Ouvrir la fiche de '+h.name.split(' ')[0],icon:'horse',run:function(){go('cheval',{id:h.id},'Fiche cheval');return 'Ouvert'}}]}}
  return {text:'<b>'+h.name+'</b>, '+h.breed.toLowerCase()+' de '+h.age+' ans, box '+h.box+'. '+(h.alerts.length?'<b>À noter : '+h.alerts[0].toLowerCase()+'.</b>':'Aucune alerte en cours.')+' Il travaille '+h.work+' h par semaine pour un plafond de '+h.workMax+' h'+(pct>85?', c’est beaucoup : je conseille un jour de repos.':'.'),src:['Chevaux','Soins','Planning'],tool:'cheval_fiche',
   card:'<div class="hrow" style="--g:12px">'+U.hav(h,'lg')+'<div class="grow"><div class="b">'+h.name+'</div><div class="s mut">'+h.sex+' · '+h.coat+' · '+h.height+' cm'+(o?' · propriétaire : '+o.first+' '+o.last:' · cheval de club')+'</div></div>'+U.status(h.status==='ok'?'ok':h.status)+'</div>'+
     '<div><div class="hrow sp xs mut" style="margin-bottom:6px"><span>Charge de travail cette semaine</span><b class="num" style="color:var(--ink)">'+h.work+' h / '+h.workMax+' h</b></div>'+U.bar(pct,pct>85?'var(--warn)':'var(--acc)')+'</div>'+
     '<dl class="pf-kv"><dt>Ration</dt><dd>'+String(h.ration.hay).replace('.',',')+' kg de foin, '+String(h.ration.grain).replace('.',',')+' kg de granulés</dd><dt>Prochain soin</dt><dd>'+(care?care.kind+' '+F.rel(care.date)+', '+care.who:'Aucun soin planifié')+'</dd><dt>Dernier maréchal</dt><dd>'+F.date(h.farrier)+'</dd></dl>',
   actions:[{label:'Ouvrir la fiche',icon:'horse',run:function(){go('cheval',{id:h.id},'Fiche cheval');return 'Ouvert'}},{label:'Planifier un jour de repos',icon:'calendar_add',undo:true,preview:{title:'Repos de '+h.name+' demain mercredi',rows:[['Cheval',h.name+' ('+h.box+')'],['Planning','Retiré des reprises de mercredi, remplaçant proposé par le montoir'],['Prévenus','Les moniteurs du jour']]},run:function(){logAI('A planifié un jour de repos pour '+h.name,'cours_annuler_ou_reporter','E','ok',true);P.toast(h.name+' est au repos demain');return 'Repos planifié'}}]}});

I('impayes','Finances','invoice',/pay|impay|relan|retard de paiement|doit de l.argent|dette/i,'Qui n’a pas payé ce mois-ci, et depuis quand ?',function(){
  var by=lateBy(),tot=sum(by,function(x){return x.amt}),n=late().length,b=[0,0,0,0];late().forEach(function(i){var d=-F.days(i.due);b[d<=30?0:d<=45?1:d<=60?2:3]+=dueLeft(i)});
  return {text:'<b>'+by.length+' familles vous doivent '+F.eur(tot)+'</b>, sur '+n+' factures en retard. La plus ancienne a '+Math.max.apply(null,by.map(function(x){return x.old}))+' jours. Voici le détail, du plus gros montant au plus petit.',src:['Facturation','Adhérents'],tool:'impayes_lister',
   card:tb([['Payeur'],['Factures',1],['Retard',1],['Dû',1]],by.slice(0,6).map(function(x){return [who(x.id),x.n,x.old+' j','<b>'+F.eur(x.amt)+'</b>']}))+(by.length>6?'<div class="xs mut">et '+(by.length-6)+(by.length-6>1?' autres familles':' autre famille')+' pour '+F.eur(sum(by.slice(6),function(x){return x.amt}))+'</div>':'')+
     '<div><div class="xs mut" style="margin-bottom:4px">Montant dû selon l’ancienneté du retard</div>'+C.bars(b,['Moins de 30 j','31 à 45 j','46 à 60 j','Plus de 60 j'],{h:130,fmt:function(v){return Math.round(v)+' €'}})+'</div>',
   actions:[{label:'Préparer les '+by.length+' relances',icon:'send',undo:true,preview:{title:'Relancer '+by.length+' familles pour '+F.eur(tot),rows:[['Destinataires',by.length+' payeurs, '+n+' factures'],['Canal','E-mail (SMS bientôt)'],['Lien de paiement','Carte ou prélèvement SEPA, inclus dans le message']],
       body:'<div class="pfa-quote">Bonjour {prénom}, sauf erreur de notre part, la facture {numéro} de {montant} est arrivée à échéance le {date}. Vous pouvez la régler en ligne en deux minutes avec ce lien. Merci et à très vite aux Tilleuls. Claire</div>',ok:'Envoyer les '+by.length+' relances'},
     run:function(){logAI('A envoyé '+by.length+' relances d’impayés pour '+F.eur(tot),'relance_preparer','E','ok',true);P.toast(by.length+' relances envoyées par e-mail et SMS');return by.length+' relances envoyées'}},
    {label:'Ouvrir la facturation',icon:'invoice',run:function(){go('facturation',{},'Facturation');return 'Ouvert'}},
    {label:'Recevoir ce point chaque lundi',icon:'repeat',run:function(){AS.tab='auto';P.go('assistant');return 'Ouvert'}}]}});

I('sante','Écurie','syringe',/vaccin|vermifug|mar[ée]chal|ferrure|soins? (à|a) venir|[ée]ch[ée]ances? de soin/i,'Quels chevaux doivent être vaccinés ou vermifugés dans les trois prochaines semaines ?',function(){
  var l=healthDue(21),ov=l.filter(function(x){return x.n<0}).length,k={};l.forEach(function(x){k[x.kind]=(k[x.kind]||0)+1});
  return {text:'<b>'+l.length+' soins sont à prévoir d’ici trois semaines</b>'+(ov?', dont <b>'+ov+' déjà en retard</b>':'')+'. Je les ai classés par urgence.',src:['Soins','Registre d’élevage'],tool:'sante_echeances',
   card:stat(Object.keys(k).map(function(x){return [k[x],x.toLowerCase()+(k[x]>1&&x!=='Maréchal'?'s':'')]}))+tb([['Cheval'],['Soin'],['Échéance',1]],l.slice(0,7).map(function(x){return [hwho(x.h,x.h.box),x.kind,inDays(x.n)]}))+(l.length>7?'<div class="xs mut">et '+(l.length-7)+' autres dans la liste complète</div>':''),
   actions:[{label:'Planifier une tournée du maréchal',icon:'calendar_add',undo:true,preview:{title:'Tournée de Benoît Gautier, jeudi 19 novembre à 9 h',rows:[['Chevaux',(k['Maréchal']||0)+' chevaux à ferrer ou parer'],['Durée estimée',Math.round((k['Maréchal']||1)*.75)+' h'],['Prévenus','Benoît Gautier et les propriétaires concernés, par e-mail'],['Registre','Chaque ferrure sera inscrite au registre d’élevage']]},
     run:function(){logAI('A planifié une tournée du maréchal pour '+(k['Maréchal']||0)+' chevaux','cheval_soin_enregistrer','E','ok',true);P.toast('Tournée du maréchal planifiée jeudi à 9 h');return 'Tournée planifiée jeudi'}},
    {label:'Ouvrir les soins',icon:'care',run:function(){go('soins',{},'Soins');return 'Ouvert'}}]}});

I('travail','Écurie','gauge',/travaill\w* trop|charge de travail|surmen|fatigu|heures? de travail|trop mont/i,'Quels chevaux travaillent trop cette semaine ?',function(){
  var l=D.horses.filter(function(h){return h.kind==='club'}).sort(function(a,b){return b.work/b.workMax-a.work/a.workMax}),hot=l.filter(function(h){return h.work/h.workMax>.85});
  return {text:'<b>'+hot.length+' chevaux de club dépassent 85 % de leur plafond hebdomadaire.</b> '+(hot[0]?hot[0].name+' est le plus sollicité avec '+hot[0].work+' h sur '+hot[0].workMax+' h.':'')+' À l’inverse, '+l[l.length-1].name+' et '+l[l.length-2].name+' ont de la marge.',src:['Planning','Chevaux'],tool:'cheval_charge_travail',
   card:'<div class="xs mut">Heures de travail cette semaine, les huit chevaux les plus sollicités</div>'+C.bars(l.slice(0,8).map(function(h){return h.work}),l.slice(0,8).map(function(h){return h.name.split(' ')[0].slice(0,8)}),{h:150,fmt:function(v){return Math.round(v)+' h'}})+
     tb([['Cheval'],['Semaine',1],['Plafond',1]],l.slice(0,4).map(function(h){return [hwho(h,h.level),'<b>'+h.work+' h</b>',h.workMax+' h']})),
   actions:[{label:'Rééquilibrer le montoir',icon:'swap',undo:true,preview:{title:'Rééquilibrer la cavalerie jusqu’à dimanche',rows:[['Allégés',hot.slice(0,3).map(function(h){return h.name.split(' ')[0]}).join(', ')||'Aucun'],['Sollicités à la place',l.slice(-3).map(function(h){return h.name.split(' ')[0]}).join(', ')],['Reprises modifiées','6 attributions sur 4 reprises, niveaux respectés'],['Prévenus','Les moniteurs concernés']]},
     run:function(){logAI('A rééquilibré le montoir sur 4 reprises','cours_presences_saisir','E','ok',true);P.toast('Montoir rééquilibré sur 4 reprises');return 'Montoir rééquilibré'}}]}});

I('places','Club','planning',/place|complet|liste d.attente|reste.*reprise|dispo/i,'Où reste-t-il des places dans les reprises de mercredi ?',function(t){
  if(/box|pension/i.test(t))return null;
  var d=DOW.findIndex(function(x){return norm(t).indexOf(x)>=0});if(d<0)d=3;var l=D.lessons.filter(function(x){return x.dow===d}),free=sum(l,function(x){return Math.max(0,x.cap-x.riders.length)}),w=sum(l,function(x){return x.wait});
  return {text:'Le '+DOW[d]+', il reste <b>'+free+' places sur '+sum(l,function(x){return x.cap})+'</b> réparties sur '+l.length+' reprises'+(w?', et '+w+' cavaliers attendent une place dans les reprises complètes.':'.'),src:['Planning'],tool:'cours_places_disponibles',
   card:tb([['Reprise'],['Moniteur'],['Inscrits',1],['Libres',1]],l.map(function(x){var f=x.cap-x.riders.length;return ['<b>'+x.start+'</b> · '+x.title,D.staffer(x.coach).first,x.riders.length+'/'+x.cap,f>0?'<b class="okc">'+f+'</b>':'<span class="chip warn">Complet</span>']})),
   actions:[{label:'Proposer les places aux listes d’attente',icon:'waitlist',undo:true,preview:{title:'Prévenir '+Math.max(w,3)+' cavaliers en liste d’attente',rows:[['Message','Une place s’est libérée, réservez-la en un geste'],['Règle','Premier arrivé, premier servi, la place est tenue 2 h'],['Canal','E-mail']]},run:function(){logAI('A proposé '+free+' places aux listes d’attente','message_envoyer','E','ok');P.toast('Places proposées aux listes d’attente');return 'Places proposées'}},
    {label:'Ouvrir le planning',icon:'planning',run:function(){go('planning',{},'Planning');return 'Ouvert'}}]}});

I('message','Club','chat',/annul|gel|pr[ée]vien|message aux|[ée]cris aux|report/i,'Préviens les cavaliers de 17 h : reprise annulée pour gel, report samedi 10 h',function(t){
  var hh=(t.match(/(\d{1,2}) ?h/)||[])[1]||'17',l=D.lessons.find(function(x){return x.dow===2&&x.start.indexOf(hh)===0})||D.lessons.filter(function(x){return x.dow===2})[1],min=l.riders.filter(function(r){return (D.member(r)||{}).minor}).length;
  return {text:'J’ai trouvé la reprise <b>'+l.title+' de '+l.start.replace(':',' h ')+'</b> avec '+D.staffer(l.coach).first+' : '+l.riders.length+' cavaliers, dont '+min+' mineurs dont je préviens les parents. Voici le message que j’enverrais.',src:['Planning','Adhérents'],tool:'message_preparer',
   card:'<div class="hrow sp"><span class="s mut">Destinataires</span>'+U.avs(l.riders,6)+'</div><div class="pfa-quote">Bonjour, la reprise '+l.title+' de ce mardi '+l.start.replace(':',' h ')+' est annulée : la carrière est gelée. Nous vous proposons un report samedi à 10 h au Grand manège. Répondez OUI pour confirmer votre place. À samedi, '+D.staffer(l.coach).first+' et Claire.</div>',
   actions:[{label:'Annuler la reprise et prévenir',icon:'send',undo:true,preview:{title:'Annuler « '+l.title+' » et envoyer le message',rows:[['Reprise',l.title+', mardi '+l.start.replace(':',' h ')],['Destinataires',l.riders.length+' familles'],['Canal','E-mail'],['Report proposé','Samedi 10 h, Grand manège, aucune séance décomptée']],ok:'Annuler la reprise et envoyer'},
     run:function(){logAI('A annulé la reprise '+l.title+' et prévenu '+l.riders.length+' familles','cours_annuler_ou_reporter','E','ok',true);P.toast('Reprise annulée, '+l.riders.length+' familles prévenues');return l.riders.length+' familles prévenues'}},
    {label:'Modifier le message',icon:'edit',run:function(){go('communication',{},'Communication');return 'Ouvert'}}]}});

I('ca','Finances','trend',/chiffre d.affaires|\bca\b|recette|combien (j.ai|on a) (gagn|fait)|r[ée]sultat|activit[ée]/i,'Quel est mon chiffre d’affaires par activité, comparé au mois dernier ?',function(){
  var n=D.revenue[11],o=D.revenue[10],sh=[['Enseignement et forfaits',.46,'var(--acc)'],['Pensions et demi-pensions',.37,'var(--c3)'],['Stages et concours',.10,'var(--c4)'],['Boutique et divers',.07,'var(--c5)']],res=sum(D.revenue)-sum(D.costs);
  return {text:'En novembre, vous êtes à <b>'+F.eur(n)+'</b> de chiffre d’affaires, soit '+Math.abs(Math.round((n-o)/o*100))+' % de '+(n<o?'moins':'plus')+' qu’en octobre ('+F.eur(o)+'), ce qui est habituel hors vacances scolaires. Sur douze mois, le résultat est de <b>'+F.eur(res)+'</b>.',src:['Comptabilité','Facturation'],tool:'ecurie_tableau_de_bord',
   card:C.line([{v:D.revenue,c:'var(--acc)',area:true},{v:D.costs,c:'var(--c2)'}],D.months,{h:170,fmt:function(v){return Math.round(v/1000)+' k'}})+C.legend([['Recettes','var(--acc)'],['Dépenses','var(--c2)']])+
     tb([['Activité en novembre'],['Part',1],['Montant',1]],sh.map(function(s){return ['<span class="hrow" style="--g:8px"><i style="width:8px;height:8px;border-radius:2px;background:'+s[2]+';flex:none"></i>'+s[0]+'</span>',Math.round(s[1]*100)+' %','<b>'+F.eur(Math.round(n*s[1]/10)*10)+'</b>']})),
   actions:[{label:'Ouvrir les rapports',icon:'report',run:function(){go('rapports',{},'Rapports');return 'Ouvert'}},{label:'Envoyer ce bilan au comptable',icon:'mail',undo:true,preview:{title:'Envoyer le bilan de novembre au cabinet Fidélis',rows:[['Pièce jointe','Synthèse PDF et export FEC de novembre'],['Destinataire','cabinet@fidelis-compta.example'],['Copie','Claire Dumont']]},run:function(){logAI('A envoyé le bilan de novembre au cabinet comptable','compta_export_generer','E','ok');P.toast('Bilan envoyé au cabinet Fidélis');return 'Bilan envoyé'}}]}});

I('cartes','Club','ticket',/carte/i,'Quelles cartes de 10 séances expirent avant Noël ?',function(){
  var l=D.members.filter(function(m){return m.forfait==='f3'}).map(function(m){var k=parseInt(m.id.slice(1),10);return {m:m,left:(k*7)%10+1,exp:D.iso(D.day(6+(k*13)%70))}}).filter(function(x){return F.days(x.exp)<=38}).sort(function(a,b){return F.days(a.exp)-F.days(b.exp)}),lost=sum(l,function(x){return x.left});
  return {text:'<b>'+l.length+' cartes de 10 séances expirent avant le 25 décembre</b>, avec '+lost+' séances encore à consommer, soit '+F.eur(lost*29)+' de séances déjà payées.',src:['Adhérents','Forfaits'],tool:'cartes_solde',
   card:tb([['Cavalier'],['Reste',1],['Expire',1]],l.slice(0,7).map(function(x){return [who(x.m.id,'Galop '+x.m.galop),x.left+' séances',F.date(x.exp)]}))+(l.length>7?'<div class="xs mut">et '+(l.length-7)+' autres cartes</div>':''),
   actions:[{label:'Rappeler les '+l.length+' cavaliers',icon:'send',undo:true,preview:{title:'Rappel d’expiration à '+l.length+' cavaliers',rows:[['Message','Il vous reste {n} séances à utiliser avant le {date}'],['Bouton','Réserver une séance'],['Canal','Notification et e-mail']]},run:function(){logAI('A rappelé à '+l.length+' cavaliers l’expiration de leur carte','message_envoyer','E','ok');P.toast(l.length+' rappels envoyés');return l.length+' rappels envoyés'}}]}});

I('licences','Club','members',/licen|certificat|pi[èe]ces? manquante|document/i,'Quels adhérents n’ont pas encore leur licence 2027 ?',function(){
  var l=D.members.filter(function(m){return m.licence!=='2027'}),c=D.members.filter(function(m){return !m.cert}).length;
  return {text:'<b>'+l.length+' adhérents sur '+D.members.length+' n’ont pas leur licence FFE 2027.</b> Par ailleurs, '+c+' certificats médicaux ne sont pas à jour. Stabl prépare le lot de licences, vous le validez ensuite dans votre espace FFE Club SIF.',src:['Adhérents','FFE (export assisté)'],tool:'adherent_documents_manquants',
   card:tb([['Adhérent'],['Reprise'],['Licence',1]],l.slice(0,7).map(function(m){return [who(m.id,m.minor?m.age+' ans':'Adulte'),'Galop '+m.galop,'<span class="chip warn dot">À renouveler</span>']}))+(l.length>7?'<div class="xs mut">et '+(l.length-7)+' autres adhérents</div>':''),
   actions:[{label:'Préparer le lot de '+l.length+' licences',icon:'doc',undo:true,preview:{title:'Lot de '+l.length+' licences 2027 pour FFE Club SIF',rows:[['Contenu','Nom, prénom, date de naissance, type de licence'],['Format','Fichier prêt à saisir dans votre espace club FFE'],['Montant à refacturer',F.eur(l.length*40)+' ajoutés aux prochaines factures']]},run:function(){logAI('A préparé un lot de '+l.length+' licences FFE','adherent_creer_ou_modifier','E','ok',true);XF('csv','licences-ffe-2027.csv',[['Nom','Prénom','Âge','Galop','Type de licence']].concat(l.map(function(m){return [m.last,m.first,m.age,m.galop,m.minor?'Pratiquant jeune':'Pratiquant adulte']})),'Lot de '+l.length+' licences téléchargé');return 'Lot prêt'}},
    {label:'Relancer les familles',icon:'send',run:function(){P.toast(l.length+' rappels de licence envoyés');logAI('A relancé '+l.length+' familles pour la licence 2027','message_envoyer','E','ok');return l.length+' rappels envoyés'}}]}});

I('boxes','Écurie','stable',/box|pension(naire)? (libre|dispo)|place en pension|occupation/i,'J’ai un box libre à partir de quand, et qui attend une place ?',function(){
  var occ=D.club.boxes-2;return {text:'<b>'+occ+' boxes sur '+D.club.boxes+' sont occupés.</b> B45 et B46 sont libres dès aujourd’hui, et B17 se libère le 30 novembre. Trois demandes de pension attendent une réponse.',src:['Écurie','Pensions'],tool:'boxes_occupation',
   card:'<div class="hrow" style="--g:14px">'+U.ring(Math.round(occ/D.club.boxes*100),occ+'/'+D.club.boxes,'var(--acc)',58)+'<div class="grow s mut">Taux d’occupation de '+Math.round(occ/D.club.boxes*100)+' %. Un box libre représente 520 € de pension par mois.</div></div>'+
     tb([['Demande de pension'],['Cheval'],['Reçue',1]],[['Famille Roussel','Hongre SF, 9 ans','il y a 3 j'],['Aurélie Faure','Jument KWPN, 6 ans','il y a 8 j'],['Paul Girard','Poney Connemara','il y a 12 j']]),
   actions:[{label:'Proposer B45 à la famille Roussel',icon:'contract',undo:true,preview:{title:'Proposer le box B45 en pension complète',rows:[['Tarif','520 € par mois, TVA 20 %'],['Contrat','Pension complète, envoyé en signature électronique'],['Arrivée proposée','Samedi 21 novembre']]},run:function(){logAI('A préparé un contrat de pension pour le box B45','pension_contrat_creer','E','ok',true);P.toast('Contrat de pension envoyé en signature');return 'Contrat envoyé'}},
    {label:'Voir le plan de l’écurie',icon:'cube',run:function(){go('ecurie3d',{},'Écurie 3D');return 'Ouvert'}}]}});

I('paie','Équipe','team',/heures? de l.[ée]quipe|paie|pointage|heures sup|salari/i,'Sors-moi les heures de l’équipe pour la paie de novembre',function(){
  var l=D.staff.filter(function(s){return s.id!=='s01'}).map(function(s,i){var base=Math.round(s.hours*52/12),sup=[0,6,0,4,9,0,0,2][i]||0;return {s:s,base:base,sup:sup}}),tot=sum(l,function(x){return x.base+x.sup}),sp=sum(l,function(x){return x.sup});
  return {text:'Au 17 novembre, l’équipe a pointé l’équivalent de <b>'+F.num(tot)+' h sur le mois</b>, dont <b>'+sp+' h supplémentaires</b>. Deux pointages de samedi restent à valider.',src:['Équipe','Pointages'],tool:'equipe_heures_exporter',
   card:tb([['Salarié'],['Contrat'],['Heures',1],['Sup.',1]],l.map(function(x){return [who(x.s.id,x.s.role),x.s.contract,x.base+' h',x.sup?'<b class="warnc">+'+x.sup+' h</b>':'0']})),
   actions:[{label:'Exporter les variables de paie',icon:'download',preview:{title:'Export des variables de paie de novembre',rows:[['Contenu','Heures normales, supplémentaires, absences, primes'],['Format','Tableur des heures (CSV), à transmettre à votre cabinet ou logiciel de paie'],['Destinataire','Téléchargement, rien n’est envoyé']]},run:function(){logAI('A généré l’export des variables de paie de novembre','equipe_heures_exporter','L','read');XF('csv','variables-paie-novembre-2026.csv',[['Salarié','Poste','Heures normales','Heures supplémentaires','Absences (jours)']].concat(D.staff.map(function(x,i){return [x.first+' '+x.last,x.role,151.67,[0,4,6,0,2,3,0,1,5,0][i%10],[0,0,1,0,2,0,0,0,0,0][i%10]]})),'Variables de paie de novembre téléchargées');return 'Export téléchargé'}},
    {label:'Valider les 2 pointages',icon:'clockin',run:function(){go('equipe',{},'Équipe');return 'Ouvert'}}]}});

I('contrats','Finances','contract',/contrat|sign/i,'Quels contrats attendent encore une signature ?',function(){
  var l=D.contracts.filter(function(c){return c.status==='à signer'});
  return {text:'<b>'+l.length+' contrats attendent une signature</b>, le plus ancien depuis '+Math.max.apply(null,l.map(function(c){return -F.days(c.date)}))+' jours. Un brouillon reste aussi à envoyer.',src:['Contrats'],tool:'pension_contrats_lister',
   card:tb([['Contrat'],['Signataire'],['Envoyé',1]],l.map(function(c){return ['<b>'+c.title+'</b>',D.name(c.party),F.rel(c.date)]})),
   actions:[{label:'Relancer les signataires',icon:'sign',undo:true,preview:{title:'Relancer '+l.length+' signataires',rows:[['Message','Un rappel avec le lien de signature électronique'],['Canal','E-mail']]},run:function(){logAI('A relancé '+l.length+' signataires de contrats','message_envoyer','E','ok');P.toast(l.length+' rappels de signature envoyés');return l.length+' rappels envoyés'}},{label:'Ouvrir les contrats',icon:'contract',run:function(){go('contrats',{},'Contrats');return 'Ouvert'}}]}});

I('pension','Finances','euro',/factures? de pension|pr[ée]pare les factures|brouillon/i,'Prépare les factures de pension de décembre en brouillon',function(){
  var l=D.horses.filter(function(h){return h.owner}),tot=l.length*520,ht=Math.round(tot/1.2);
  return {text:'J’ai préparé <b>'+l.length+' factures de pension pour décembre</b>, une par cheval de propriétaire, pour un total de <b>'+F.eur(tot)+' TTC</b>. Elles sont en brouillon : rien n’est émis ni envoyé.',src:['Pensions','Facturation'],tool:'facture_creer_brouillon',
   card:stat([[l.length,'brouillons'],[F.eur(ht),'hors taxes'],[F.eur(tot-ht),'de TVA à 20 %'],[F.eur(tot),'TTC']])+tb([['Cheval'],['Payeur'],['Montant',1]],l.slice(0,4).map(function(h){return [hwho(h,h.box),D.name(h.owner),F.eur(520)]}))+'<div class="xs mut">et '+(l.length-4)+' autres factures identiques</div>',
   actions:[{label:'Émettre les '+l.length+' factures',icon:'invoice',preview:{title:'Émettre '+l.length+' factures pour '+F.eur(tot),double:'Je confirme l’émission définitive de '+l.length+' factures',rows:[['Numérotation','F-2026-1174 à F-2026-'+(1173+l.length)+', définitive et irréversible'],['Échéance','5 décembre, prélèvement SEPA pour 14 mandats'],['Envoi','Par e-mail au payeur, avec le lien de paiement']],ok:'Émettre les factures'},
     run:function(){logAI('A émis '+l.length+' factures de pension pour '+F.eur(tot),'facture_emettre','E','ok');P.toast(l.length+' factures émises et envoyées');return l.length+' factures émises'}},
    {label:'Relire les brouillons',icon:'eye',run:function(){go('facturation',{},'Facturation');return 'Ouvert'}}]}});

I('concours','Concours','trophy',/concours|engag|rambouillet|refactur/i,'Qui est engagé au concours de dimanche, et que dois-je refacturer ?',function(){
  var k=D.competitions[0],e=D.entries.filter(function(x){return x.comp===k.id}),fees=sum(e,function(x){return x.fee}),tr=e.filter(function(x){return x.transport==='v1'||x.transport==='v2'}).length*35,co=e.length*25;
  return {text:'<b>'+e.length+' couples sont engagés au '+k.name+' de '+k.place.split(',')[0]+'</b>, '+F.rel(k.date)+'. Il y a <b>'+F.eur(fees+tr+co)+' à refacturer</b> : engagements, transport et coaching. La clôture des engagements est '+F.rel(k.closes)+'.',src:['Concours','Facturation'],tool:'concours_engagements',
   card:tb([['Cavalier'],['Cheval'],['Épreuve'],['Engagement',1]],e.slice(0,6).map(function(x){return [who(x.rider),D.horse(x.horse).name.split(' ')[0],x['class'],F.eur(x.fee)]}))+'<dl class="pf-kv"><dt>Engagements</dt><dd class="num">'+F.eur(fees)+'</dd><dt>Transport (35 € par cheval)</dt><dd class="num">'+F.eur(tr)+'</dd><dt>Coaching (25 € par cavalier)</dt><dd class="num">'+F.eur(co)+'</dd></dl>',
   actions:[{label:'Préparer les '+e.length+' factures',icon:'invoice',undo:true,preview:{title:'Refacturer le concours à '+e.length+' cavaliers',rows:[['Total',F.eur(fees+tr+co)],['État','Brouillons, à émettre après le concours'],['Détail','Engagement, transport et coaching sur une même facture']]},run:function(){logAI('A préparé '+e.length+' factures de concours en brouillon','facture_creer_brouillon','E','ok',true);P.toast(e.length+' brouillons de factures créés');return e.length+' brouillons créés'}},
    {label:'Ouvrir le concours',icon:'compet',run:function(){go('competitions',{},'Concours');return 'Ouvert'}}]}});

I('remplissage','Club','percent',/remplissage|taux|fr[ée]quentation/i,'Quel est mon taux de remplissage par jour depuis la rentrée ?',function(){
  var d=[1,2,3,4,5,6,0],v=d.map(function(k){var l=D.lessons.filter(function(x){return x.dow===k});return Math.round(sum(l,fillOf)/l.length*100)}),avg=Math.round(sum(D.lessons,fillOf)/D.lessons.length*100),lo=v.indexOf(Math.min.apply(null,v));
  return {text:'Vos reprises sont remplies à <b>'+avg+' % en moyenne</b>. Le '+DOW[d[lo]]+' est le jour le plus creux avec '+v[lo]+' %. C’est là qu’une offre de découverte aurait le plus d’effet.',src:['Planning'],tool:'ecurie_tableau_de_bord',
   card:C.bars(v,['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],{h:150,max:110,hi:lo,fmt:function(x){return Math.round(x)+' %'}}),
   actions:[{label:'Proposer une séance découverte le '+DOW[d[lo]],icon:'gift',undo:true,preview:{title:'Séance découverte du '+DOW[d[lo]],rows:[['Offre','Une séance d’essai à 19 € au lieu de 29 €'],['Cible','Adhérents avec une carte, et anciens adhérents'],['Canal','E-mail et notification']]},run:function(){logAI('A préparé une offre de séance découverte','message_preparer','E','ok',true);P.toast('Offre découverte programmée');return 'Offre programmée'}}]}});

I('stock','Écurie','stock',/stock|copeaux|foin|paille|granul|commande/i,'Où en sont les stocks de foin et de copeaux ?',function(){
  var l=D.stock.map(function(s){return {s:s,days:s.daily?Math.floor(s.qty/s.daily):null}}),low=l.filter(function(x){return x.s.qty<x.s.min}),k=D.stock[1];
  return {text:'<b>'+low.length+' articles sont sous leur seuil</b> : '+low.map(function(x){return x.s.name.toLowerCase()}).join(' et ')+'. Il reste '+Math.floor(k.qty/k.daily)+' jours de copeaux au rythme actuel.',src:['Stocks'],tool:'ecurie_tableau_de_bord',
   card:tb([['Article'],['Stock',1],['Autonomie',1]],l.map(function(x){return ['<b>'+x.s.name+'</b>',String(x.s.qty)+' '+x.s.unit,x.s.qty<x.s.min?'<span class="chip warn dot">'+(x.days!=null?x.days+' j':'Sous le seuil')+'</span>':(x.days!=null?x.days+' j':'Suffisant')]})),
   actions:[{label:'Commander 60 sacs de copeaux',icon:'truck',undo:true,preview:{title:'Commande chez '+k.supplier,rows:[['Article','60 sacs de copeaux dépoussiérés'],['Montant',F.eur(60*k.price)+' HT'],['Livraison','Jeudi 19 novembre, cour principale']],ok:'Envoyer la commande'},run:function(){logAI('A commandé 60 sacs de copeaux chez '+k.supplier,'taches_lister_ou_creer','E','ok',true);P.toast('Commande envoyée à '+k.supplier+', livraison jeudi');return 'Commande envoyée'}},
    {label:'Ouvrir les stocks',icon:'stock',run:function(){go('alimentation',{},'Alimentation et stocks');return 'Ouvert'}}]}});

I('samedi','Club','calendar_add',/planning|samedi|montoir|pr[ée]pare/i,'Prépare le planning de samedi',function(){
  var l=D.lessons.filter(function(x){return x.dow===6}),r=sum(l,function(x){return x.riders.length});
  return {text:'Samedi 21 novembre, <b>'+l.length+' reprises et stages accueillent '+r+' cavaliers</b> de 9 h à 17 h 30, plus un cours particulier de CSO à 11 h 30. J’ai attribué les chevaux en respectant les niveaux et les charges de travail. La météo annonce 10 °C et du soleil : la carrière d’honneur est praticable.',src:['Planning','Chevaux','Météo'],tool:'planning_consulter',
   card:tb([['Reprise'],['Moniteur'],['Lieu'],['Inscrits',1]],l.map(function(x){return ['<b>'+x.start+'</b> · '+x.title,D.staffer(x.coach).first,D.club.arenas.find(function(a){return a.id===x.arena}).name,x.riders.length+'/'+x.cap]})),
   actions:[{label:'Publier le montoir de samedi',icon:'check',undo:true,preview:{title:'Publier le montoir de samedi',rows:[['Attributions',r+' couples cavalier et cheval'],['Visibles par','Les cavaliers et les moniteurs, dès maintenant'],['Feuilles de monte','Imprimables pour l’accueil']]},run:function(){logAI('A publié le montoir de samedi ('+r+' attributions)','cours_presences_saisir','E','ok',true);P.toast('Montoir de samedi publié');return 'Montoir publié'}},
    {label:'Ouvrir le planning',icon:'planning',run:function(){go('planning',{},'Planning');return 'Ouvert'}}]}});

I('export','Finances','accounting',/export|comptable|fec|pennylane/i,'Envoie les écritures de novembre à mon comptable',function(){
  return {text:'Les écritures de novembre sont prêtes : <b>'+D.invoices.length+' factures</b>, les encaissements et '+D.bank.filter(function(b){return b.matched}).length+' opérations bancaires rapprochées. '+D.bank.filter(function(b){return !b.matched}).length+' opérations restent à rapprocher avant un envoi propre.',src:['Comptabilité','Banque'],tool:'compta_export_generer',
   card:tb([['Opération à rapprocher'],['Montant',1]],D.bank.filter(function(b){return !b.matched}).map(function(b){return [b.label,'<b>'+F.eur(b.amount,true)+'</b>']})),
   actions:[{label:'Générer l’export FEC',icon:'download',preview:{title:'Export des écritures de novembre',rows:[['Format','FEC, lisible par Pennylane, Cegid, Sage et EBP'],['Période','Du 1er au 30 novembre 2026'],['Envoi','Téléchargement, rien n’est transmis au cabinet']]},run:function(){logAI('A généré l’export FEC de novembre','compta_export_generer','L','read');XF('file','FEC-novembre-2026.txt',['JournalCode\tJournalLib\tEcritureNum\tEcritureDate\tCompteNum\tCompteLib\tPieceRef\tDebit\tCredit'].concat(D.invoices.slice(0,60).map(function(v,i){return 'VE\tVentes\t'+(i+1)+'\t'+v.date.replace(/-/g,'')+'\t706000\tPrestations\t'+v.id+'\t0,00\t'+String(v.amount.toFixed(2)).replace('.',',')})).join('\r\n'),'Export FEC de novembre téléchargé');return 'Export téléchargé'}},
    {label:'Rapprocher les opérations',icon:'bank',run:function(){go('compta',{},'Comptabilité');return 'Ouvert'}}]}});

I('mcp','Plateforme','mcp',/mcp|claude|chatgpt|connect|api|webhook/i,'Comment connecter Claude ou ChatGPT à mon écurie ?',function(){
  return {text:'Dans Claude ou ChatGPT, ajoutez un connecteur avec l’adresse ci-dessous, puis connectez-vous avec votre compte Stabl : un clic suffit. L’assistant lit l’écurie avec vos droits (18 outils). Il n’ajoute rien sans la case « Permettre aussi les ajouts », et il vous demande toujours votre accord avant un ajout.',src:['Connecteurs'],tool:'club',
   card:'<div class="pf-code"><pre>https://app.stablapp.fr/mcp</pre></div>',
   actions:[{label:'Ouvrir les connecteurs',icon:'plug',run:function(){P.go('connecteurs');return 'Ouvert'}},{label:'Copier l’adresse du serveur',icon:'copy',run:function(){clip('https://app.stablapp.fr/mcp','Adresse du serveur MCP copiée');return 'Adresse copiée'}}]}});

function answer(t){for(var i=0;i<INT.length;i++){if(INT[i].re.test(t)){var r=INT[i].fn(t);if(r)return r}}
  var r2=P.think(t);return r2}
INT.forEach(function(i){P.brain.push({role:'gerant',re:i.re,reply:function(t){return i.fn(t)}})});
P.pf.answer=answer;P.pf.INT=INT;

/* =====================================================================
   Écran · Assistant
   ===================================================================== */
var CONVS=[
 {id:'cv1',title:'Point sur les impayés de novembre',when:'9 h 32',grp:'Aujourd’hui',qs:['Qui n’a pas payé ce mois-ci, et depuis quand ?']},
 {id:'cv2',title:'Vaccins et vermifuges à venir',when:'8 h 15',grp:'Aujourd’hui',qs:['Quels chevaux doivent être vaccinés ou vermifugés dans les trois prochaines semaines ?']},
 {id:'cv3',title:'Reprise de 17 h annulée pour gel',when:'Hier',grp:'Cette semaine',qs:['Préviens les cavaliers de 17 h : reprise annulée pour gel, report samedi 10 h']},
 {id:'cv4',title:'Chiffre d’affaires par activité',when:'Hier',grp:'Cette semaine',qs:['Quel est mon chiffre d’affaires par activité, comparé au mois dernier ?']},
 {id:'cv5',title:'Charge de travail de la cavalerie',when:'Lundi',grp:'Cette semaine',qs:['Quels chevaux travaillent trop cette semaine ?','Est-ce que Quartz travaille trop ?']},
 {id:'cv6',title:'Factures de pension de décembre',when:'Lundi',grp:'Cette semaine',qs:['Prépare les factures de pension de décembre en brouillon']},
 {id:'cv7',title:'Engagés à Rambouillet',when:'12 nov.',grp:'Plus ancien',qs:['Qui est engagé au concours de dimanche, et que dois-je refacturer ?']},
 {id:'cv8',title:'Heures de l’équipe pour la paie',when:'9 nov.',grp:'Plus ancien',qs:['Sors-moi les heures de l’équipe pour la paie de novembre']},
 {id:'cv9',title:'Cartes qui expirent avant Noël',when:'5 nov.',grp:'Plus ancien',qs:['Quelles cartes de 10 séances expirent avant Noël ?']}];
var AS={tab:'chat',cur:'cv1',dom:'Finances',jf:'all'};
/* club réel : pas d'historique de conversations inventé, une conversation vide pour commencer */
if(D.me&&D.me.gerant&&D.me.gerant!=='s01'&&!(window.PL&&PL.sandbox)){CONVS.splice(0,CONVS.length,{id:'cv0',title:'Nouvelle conversation',when:'à l’instant',grp:'Aujourd’hui',msgs:[]});AS.cur='cv0'}
var DEMO=!D.me||(D.me.gerant==='s01'&&!(window.PL&&PL.personIds))||!!(window.PL&&PL.sandbox);
function gFirst(){var id=D.me&&D.me.gerant,p=id&&(D.staffer(id)||D.person(id));return (p&&p.first)||(window.PL&&PL.user&&PL.user.first)||''}

var DOMS=[['Finances','euro'],['Écurie','horse'],['Club','planning'],['Équipe','team'],['Concours','trophy'],['Plateforme','plug']];
function conv(){return CONVS.find(function(c){return c.id===AS.cur})||CONVS[0]}
function msgs(c){if(!c.msgs){c.msgs=[];(c.qs||[]).forEach(function(q){c.msgs.push({u:q});c.msgs.push({a:answer(q)})})}return c.msgs}
var ORB='<span class="pfa-orb">'+LOGO(20,'var(--on-navy)','var(--navy)')+'</span>';
var DOMC={'Finances':'d-argent','Écurie':'d-chevaux','Club':'d-cavaliers','Équipe':'d-equipe','Concours':'d-poney','Plateforme':'d-plateforme'};

function actsHTML(r,last){var op=r.actions.filter(function(a){return a._st==='preview'})[0];
  if(op){var p=op.preview,i=r.actions.indexOf(op);return '<div class="pfa-prev pop"><div class="pfa-ph">'+ICON('shield','sm')+'<span>Aperçu avant exécution</span><span class="chip acc">Rien n’est encore fait</span></div><div class="pfa-pb"><h4>'+p.title+'</h4>'+
    '<dl class="pf-kv">'+(p.rows||[]).map(function(x){return '<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>'}).join('')+'</dl>'+(p.body||'')+
    (p.double?'<label class="hrow pf-tap" style="cursor:pointer">'+U.chk(false,'dbl')+'<span class="s b">'+p.double+'</span></label>':'')+'</div>'+
    '<div class="pfa-pf"><button class="btn sm pri" data-ok="'+i+'"'+(p.double?' disabled':'')+'>'+ICON('check','sm')+(p.ok||op.label)+'</button><button class="btn sm ghost" data-no="'+i+'">Ne rien faire</button>'+(p.double?'<span class="xs mut">Action irréversible, double confirmation demandée</span>':'')+'</div></div>'}
  var first=true;return '<div class="hrow wrap" style="--g:8px">'+r.actions.map(function(a,i){
    if(a._st==='done')return '<span class="chip ok dot lg">'+a._res+'</span>'+(a.undo?'<button class="btn ghost sm" data-undo="'+i+'">'+ICON('refresh','sm')+'Annuler</button>':'');
    if(a._st==='cancel')return '<span class="chip lg">Annulé, rien n’a été fait</span>';
    var pri=last&&first;first=false;return '<button class="btn sm'+(pri?' pri':'')+'" data-act="'+i+'">'+(a.icon?ICON(a.icon,'sm'):'')+a.label+'</button>'}).join('')+'</div>'}
function replyHTML(r,mi,last){var h='<div class="pfa-txt">'+r.text+'</div>';
  if(r.card)h+='<div class="card flat pfa-card">'+r.card+'</div>';
  if(r.actions&&r.actions.length)h+='<div class="pfa-acts" data-m="'+mi+'">'+actsHTML(r,last)+'</div>';
  if(r.src)h+='<div class="pfa-src">'+ICON('eye','sm')+'<span>A consulté : '+r.src.join(', ')+'</span>'+(r.tool?'<code>'+r.tool+'</code>':'')+'</div>';
  return h}
P.pf.replyHTML=replyHTML;

function renderAssistant(el,ctx){
  if(ctx.params.tab){AS.tab=ctx.params.tab;delete ctx.params.tab}
  var seg=U.seg([['chat',ICON('chat','sm')+'Discussion'],['auto',ICON('repeat','sm')+'Automatisations'],['journal',ICON('shield','sm')+'Journal']],AS.tab,'data-at');
  if(AS.tab==='chat')renderChat(el,ctx,seg);else if(AS.tab==='auto')renderAuto(el,ctx,seg);else renderJournal(el,ctx,seg);
  on(el,'[data-at]',function(b){if(AS.tab===b.getAttribute('data-at'))return;AS.tab=b.getAttribute('data-at');AS.sw=1;P.rerender()});
  if(AS.sw){AS.sw=0;var hd=el.querySelector('.pfa-head');var nx=hd&&hd.nextElementSibling||el.querySelector('.pfa-main');if(nx)nx.classList.add('pf-sw')}
  if(ctx.params.do){var d=ctx.params.do;delete ctx.params.do;setTimeout(function(){var b=el.querySelector('[data-do="'+d+'"]');if(b)b.click()},60)}
}

function histHTML(){var h='',g=null;CONVS.forEach(function(c){if(c.grp!==g){g=c.grp;h+='<div class="pfa-hg">'+g+'</div>'}h+='<button class="pfa-hi" data-cv="'+c.id+'" aria-current="'+(c.id===AS.cur)+'"><b>'+esc(c.title||'Nouvelle conversation')+'</b><span>'+c.when+'</span></button>'});return h}

function renderChat(el,ctx,seg){
  var c=conv();
  el.innerHTML='<div class="pfa-root"><div class="pfa-head"><div><h1>Stabl AI</h1><div class="sub hide-s">Il cherche dans tout Stabl et vous montre chaque action avant de la faire.</div></div>'+seg+'</div>'+
   '<div class="pfa-main"><aside class="card pfa-hist"><div style="padding:12px 12px 4px" class="stack"><button class="btn block" data-new>'+ICON('plus','sm')+'Nouvelle conversation</button><div class="search"><span>'+ICON('search','sm')+'</span><input class="in" data-hs placeholder="Chercher dans l’historique" style="height:34px;font-size:13px"></div></div><div class="pfa-hl">'+histHTML()+'</div></aside>'+
   '<section class="card pfa-chat"><div class="pfa-bar"><button class="btn ghost icon sm pfa-hbtn" data-hist title="Historique des conversations">'+ICON('list')+'</button><b class="ellip grow" data-title></b><span class="chip acc hide-s">'+ICON('shield','sm')+'Droits de gérante</span><button class="btn ghost icon sm pfa-hbtn" data-new title="Nouvelle conversation">'+ICON('plus')+'</button><button class="btn ghost icon sm" data-more-c title="Options de la conversation">'+ICON('more')+'</button></div>'+
   '<div class="pfa-thread"></div>'+
   '<div class="pfa-foot"><div class="pfa-fu scroll-x"></div><form class="pfa-comp"><button type="button" class="btn ghost icon" data-attach title="Joindre une photo ou un fichier">'+ICON('attach')+'</button><input data-q placeholder="'+(ctx.mobile?'Votre demande':'Posez une question ou demandez une action')+'" autocomplete="off" aria-label="Message à l’assistant">'+
     '<div class="pfa-live"><div class="pfa-wave">'+[9,16,6,20,12,18,8,14,20,7,15,10].map(function(h,i){return '<i style="--i:'+i+';--h:'+h+'"></i>'}).join('')+'</div><span><bdi data-tr>Je vous écoute</bdi></span></div>'+
     '<button type="button" class="btn ghost icon" data-mic data-do="voice" title="Dicter la demande">'+ICON('mic')+'</button><button class="btn dark icon" title="Envoyer">'+ICON('send')+'</button></form>'+
     '<div class="pfa-legal">L’assistant agit avec vos droits de gérante. Il ne modifie rien sans que vous ayez validé l’aperçu.</div></div></section></div></div>';
  var th=$('.pfa-thread',el),inp=$('[data-q]',el),comp=$('.pfa-comp',el),fu=$('.pfa-fu',el),busy=false,vt=null;
  function draw(scroll){var c=conv(),m=msgs(c);$('[data-title]',el).textContent=c.title||'Nouvelle conversation';
    if(!m.length){th.innerHTML='<div class="pfa-wel"><div class="pfa-wh"><div class="pfa-wi">'+(window.ILLU?ILLU.cheval({size:null}):'')+'</div><div><div class="eyebrow" style="margin-bottom:10px">Stabl AI · vos données, vos droits</div><h2>Bonjour'+(gFirst()?' '+esc(gFirst()):'')+'. Que voulez-vous savoir ou faire '+(/Tilleuls/.test(D.club.name||'')?'aux Tilleuls':'au club')+' ?</h2><p class="mut">Posez votre question comme à un collègue. Chaque réponse cite ses sources et chaque action passe par un aperçu.</p></div></div>'+
        '<div class="hrow wrap" style="--g:6px">'+DOMS.map(function(d){return '<button class="tag" data-manual data-dom="'+d[0]+'" aria-pressed="'+(d[0]===AS.dom)+'">'+ICON(d[1],'sm')+d[0]+'</button>'}).join('')+'</div>'+
        '<div class="pfa-sg rise">'+INT.filter(function(i){return i.dom===AS.dom&&i.q}).slice(0,6).map(function(i){return '<button class="'+(DOMC[AS.dom]||'')+'" data-sq="'+esc(i.q)+'"><span class="ico sm">'+ICON(i.ic)+'</span><span>'+i.q+'</span>'+ICON('arrow','sm')+'</button>'}).join('')+'</div></div>';
      fu.innerHTML='';P.animate(th);return}
    var lastA=-1;m.forEach(function(x,i){if(x.a)lastA=i});
    th.innerHTML='<div class="pfa-col">'+m.map(function(x,i){return x.u!=null?'<div class="pfa-u">'+esc(x.u)+(x.file?'<div class="xs" style="opacity:.85;margin-top:4px">'+ICON('attach','sm')+' '+x.file+'</div>':'')+'</div>':x.think?'<div class="pfa-a">'+ORB+'<div class="pfa-think"><span class="typing"><i></i><i></i><i></i></span><span data-step>Je cherche dans Stabl</span></div></div>':'<div class="pfa-a"'+(x.old?' style="animation:none"':'')+'>'+ORB+'<div>'+replyHTML(x.a,i,i===lastA)+'</div></div>'}).join('')+'</div>';
    m.forEach(function(x){x.old=true});
    var used=m.filter(function(x){return x.u}).map(function(x){return x.u});
    fu.innerHTML=INT.filter(function(i){return i.q&&used.indexOf(i.q)<0}).slice(1,6).map(function(i){return '<button data-sq="'+esc(i.q)+'">'+i.q+'</button>'}).join('');
    P.animate(th);if(scroll!==false)th.scrollTop=scroll==='top'?0:1e6}
  function send(t,file){if(busy)return;if(!t){var ti=$('.pfa-comp textarea,.pfa-comp input',el);if(ti)ti.focus();P.toast('Écrivez votre demande, ou choisissez une suggestion',{icon:'edit'});return}var c=conv(),m=msgs(c);if(!c.title){c.title=t.length>42?t.slice(0,40)+'…':t;c.when='à l’instant';$('.pfa-hl',el).innerHTML=histHTML()}
    m.push({u:t,file:file});var ph={think:true};m.push(ph);busy=true;draw();
    var st=$('[data-step]',th),steps=['Je cherche dans Stabl','Je lis les données de l’écurie','Je prépare la réponse'],k=0,iv=setInterval(function(){k++;if(st&&st.isConnected&&steps[k])st.textContent=steps[k]},420);
    setTimeout(function(){clearInterval(iv);var i=m.indexOf(ph);if(i>=0)m.splice(i,1,{a:answer(t)});busy=false;if(el.isConnected&&AS.tab==='chat'){draw(false);var a=th.querySelectorAll('.pfa-a');a=a[a.length-1];if(a){var u=a.previousElementSibling||a;th.scrollTo({top:u.offsetTop-14,behavior:P.RM?'auto':'smooth'})}}},P.RM?60:1150)}
  draw('top');
  th.addEventListener('click',function(e){var t=e.target,b;
    if((b=t.closest('[data-sq]'))){send(b.getAttribute('data-sq'));return}
    if((b=t.closest('[data-dom]'))){AS.dom=b.getAttribute('data-dom');draw('top');return}
    var box=t.closest('.pfa-acts');if(!box)return;var mi=+box.getAttribute('data-m'),r=msgs(conv())[mi].a,last=true;
    function re(){box.innerHTML=actsHTML(r,last)}
    function exec(a){var res=a.run&&a.run();a._st='done';a._res=res||'Fait';if(box.isConnected)re()}
    if((b=t.closest('[data-act]'))){var a=r.actions[+b.getAttribute('data-act')];if(a.preview){a._st='preview';re();setTimeout(function(){box.scrollIntoView({block:'nearest',behavior:P.RM?'auto':'smooth'})},40)}else exec(a);return}
    if((b=t.closest('[data-ok]'))){exec(r.actions[+b.getAttribute('data-ok')]);return}
    if((b=t.closest('[data-no]'))){var a2=r.actions[+b.getAttribute('data-no')];a2._st='cancel';logAI('Action « '+a2.label+' » refusée à l’aperçu','aperçu','E','cancel');re();return}
    if((b=t.closest('[data-undo]'))){var a3=r.actions[+b.getAttribute('data-undo')];a3._st=null;logAI('Action « '+a3.label+' » annulée par Claire','annulation','E','cancel');re();P.toast('Action annulée, tout est revenu comme avant',{icon:'refresh'});return}
    if(t.closest('.chk')&&box.querySelector('[data-ok]')){setTimeout(function(){var ck=box.querySelector('.chk');box.querySelector('[data-ok]').disabled=ck.getAttribute('aria-checked')!=='true'},0)}
  });
  fu.addEventListener('click',function(e){var b=e.target.closest('[data-sq]');if(b)send(b.getAttribute('data-sq'))});
  comp.addEventListener('submit',function(e){e.preventDefault();if(comp.classList.contains('rec'))return;var v=inp.value.trim();if(v){inp.value='';send(v,comp._file);comp._file=null;inp.placeholder=ctx.mobile?'Votre demande':'Posez une question ou demandez une action'}else{inp.focus();P.toast('Écrivez votre demande, ou choisissez une suggestion',{icon:'edit'})}});
  /* mode vocal simulé */
  function stopVoice(sendIt){clearInterval(vt);vt=null;comp.classList.remove('rec');var tr=$('[data-tr]',comp).textContent;$('[data-mic]',comp).innerHTML=ICON('mic');$('[data-mic]',comp).title='Dicter la demande';if(sendIt&&tr&&tr!=='Je vous écoute')send(tr)}
  $('[data-mic]',el).onclick=function(){if(vt){stopVoice(true);return}if(busy)return;
    var said=['Quels chevaux doivent être vaccinés ou vermifugés dans les trois prochaines semaines ?','Où en sont les stocks de foin et de copeaux ?','Quels chevaux travaillent trop cette semaine ?'],used=msgs(conv()).map(function(x){return x.u}),ph=(said.filter(function(s){return used.indexOf(s)<0})[0]||said[0]).split(' '),k=0,tr=$('[data-tr]',comp);
    comp.classList.add('rec');tr.textContent='Je vous écoute';this.innerHTML=ICON('pause');this.title='Arrêter la dictée';
    if(P.RM){tr.textContent=ph.join(' ');vt=setTimeout(function(){vt=null;stopVoice(true)},400);return}
    vt=setInterval(function(){k++;tr.textContent=ph.slice(0,k).join(' ');if(k>=ph.length){clearInterval(vt);vt=setTimeout(function(){vt=null;if(el.isConnected)stopVoice(true)},650)}},150)};
  $('[data-attach]',el).onclick=function(){P.sheet({title:'Joindre à la demande',icon:'attach',body:'<p class="s mut" style="margin-bottom:14px">L’assistant lit les photos, les PDF et les tableurs : ordonnance, facture fournisseur, feuille de monte, livret d’un cheval.</p><div class="card list">'+[['image','Prendre ou choisir une photo','ordonnance_tornado.jpg','Que dit cette ordonnance, et que dois-je noter au registre ?'],['doc','Choisir un PDF','facture_fourrages_hurepoix.pdf','Enregistre cette facture fournisseur'],['grid','Choisir un tableur','engagements_ffe_compet.csv','Importe ces engagements']].map(function(x,i){return '<button class="li click pf-tap" data-f="'+i+'" style="width:100%;text-align:left"><span class="av sq" style="--c:var(--acc-pale);color:var(--acc)">'+ICON(x[0])+'</span><div class="grow"><div class="t">'+x[1]+'</div><div class="s">Exemple : '+x[2]+'</div></div>'+ICON('right','sm')+'</button>'}).join('')+'</div>'});
    var sh=sheet(),fs=[['ordonnance_tornado.jpg','Que dit cette ordonnance pour Tornado ?'],['facture_fourrages_hurepoix.pdf','Où en sont les stocks de foin ?'],['engagements_ffe_compet.csv','Qui est engagé au concours de dimanche ?']];on(sh,'[data-f]',function(b){var f=fs[+b.getAttribute('data-f')];comp._file=f[0];inp.value=f[1];inp.placeholder='';sh.close();P.toast('Fichier joint : '+f[0],{icon:'attach'});inp.focus()})};
  function pick(id){AS.cur=id;$$('.pfa-hi',el).forEach(function(b){b.setAttribute('aria-current',b.getAttribute('data-cv')===id)});draw('top')}
  function newC(){var c={id:'cv'+Date.now(),title:'',when:'à l’instant',grp:'Aujourd’hui',msgs:[]};CONVS.unshift(c);AS.cur=c.id;$('.pfa-hl',el).innerHTML=histHTML();draw('top');if(!ctx.mobile)inp.focus()}
  $('.pfa-hl',el).addEventListener('click',function(e){var b=e.target.closest('[data-cv]');if(b)pick(b.getAttribute('data-cv'))});
  on(el,'[data-new]',newC);
  $('[data-hs]',el).oninput=function(){var q=norm(this.value);$$('.pfa-hi',el).forEach(function(b){b.style.display=norm(b.textContent).indexOf(q)>=0?'':'none'})};
  $('[data-hist]',el).onclick=function(){P.sheet({title:'Conversations',icon:'chat',body:'<div class="pfa-hl" style="padding:0;margin:-6px -8px">'+histHTML()+'</div>',foot:'<button class="btn pri block" data-n2>'+ICON('plus','sm')+'Nouvelle conversation</button>'});var sh=sheet();on(sh,'[data-cv]',function(b){sh.close();pick(b.getAttribute('data-cv'))});sh.querySelector('[data-n2]').onclick=function(){sh.close();newC()}};
  $('[data-more-c]',el).onclick=function(){var c=conv();P.sheet({title:'Cette conversation',icon:'chat',body:'<div class="card list">'+[['edit','Renommer la conversation','ren'],['download','Exporter en PDF','pdf'],['link','Partager avec l’équipe','share'],['shield','Voir les actions faites dans le journal','jr'],['trash','Supprimer la conversation','del']].map(function(x){return '<button class="li click pf-tap" data-o="'+x[2]+'" style="width:100%;text-align:left">'+ICON(x[0])+'<div class="grow t">'+x[1]+'</div>'+ICON('right','sm')+'</button>'}).join('')+'</div>'});
    var sh=sheet();on(sh,'[data-o]',function(b){var o=b.getAttribute('data-o');sh.close();if(o==='jr'){AS.tab='journal';P.rerender()}else if(o==='del'){var i=CONVS.indexOf(c);if(CONVS.length>1){CONVS.splice(i,1);AS.cur=CONVS[0].id;P.rerender();P.toast('Conversation supprimée',{undo:function(){CONVS.splice(i,0,c);AS.cur=c.id;P.rerender()}})}}else if(o==='ren'){c.title=(c.title||'Conversation')+' (renommée)';P.rerender();P.toast('Conversation renommée')}else if(o==='pdf')XF('pdf',P.xname?P.xname(c.title||'conversation')+'.pdf':'conversation.pdf',{titre:c.title||'Conversation Stabl AI',sous:'Stabl AI · '+D.club.name,texte:CONVTXT()},'Conversation téléchargée en PDF');else P.toast('Lien de partage copié pour l’équipe',{icon:'link'})})};
}

function renderAuto(el,ctx,seg){
  var L=D.aiAutomations,act=L.filter(function(a){return a.on}).length;
  el.innerHTML='<div class="pfa-head"><div><h1>Stabl AI</h1><div class="sub hide-s">'+act+' automatisations actives travaillent pour vous en arrière-plan.</div></div>'+seg+'</div>'+
   '<div class="stack rise" style="--g:14px"><div class="card pad hrow wrap" style="--g:14px"><span class="av sq lg" style="--c:var(--acc-pale);color:var(--acc)">'+ICON('repeat','lg')+'</span><div class="grow" style="min-width:220px"><div class="b" style="font-size:15px">Dites-le une fois, l’assistant s’en souvient</div><div class="s mut">« Chaque lundi, envoie-moi le point sur les impayés ». Une automatisation lit et prépare. Elle n’écrit jamais sans votre accord.</div></div><button class="btn pri" data-do="newauto">'+ICON('plus','sm')+'Créer une automatisation</button></div>'+
   '<div class="g2">'+L.map(function(a,i){return '<div class="card pfa-auto'+(a.fresh?' pop':'')+'"><div class="hd"><span class="av sq" style="--c:var(--acc-pale);color:var(--acc)">'+ICON(a.ic)+'</span><div class="grow"><div class="b">'+a.name+'</div><div class="hrow wrap" style="--g:6px;margin-top:5px"><span class="chip acc">'+ICON('clock','sm')+a.when+'</span><span class="chip">'+ICON(a.ch==='E-mail'?'mail':'bell','sm')+a.ch+'</span></div></div><button class="tog" role="switch" aria-checked="'+a.on+'" data-manual data-tg="'+i+'" title="Activer ou mettre en pause"></button></div>'+
     '<div class="s mut">'+a.what+'</div><dl class="pf-kv" style="font-size:13px"><dt>Destinataire</dt><dd>'+a.to+'</dd><dt>Dernier envoi</dt><dd>'+a.last+'</dd><dt>Prochain</dt><dd>'+(a.on?a.next:'En pause')+'</dd></dl>'+
     '<div class="hrow wrap" style="--g:8px"><button class="btn sm" data-see="'+i+'">'+ICON('eye','sm')+'Voir le dernier envoi</button><button class="btn sm ghost" data-run="'+i+'">'+ICON('play','sm')+'Lancer maintenant</button><button class="btn sm ghost icon" data-del="'+i+'" title="Supprimer l’automatisation" style="margin-left:auto">'+ICON('trash','sm')+'</button></div></div>'}).join('')+'</div></div>';
  L.forEach(function(a){a.fresh=false});
  on(el,'[data-tg]',function(b){var a=L[+b.getAttribute('data-tg')];a.on=!a.on;P.rerender();P.toast(a.on?'« '+a.name+' » est active':'« '+a.name+' » est en pause')});
  on(el,'[data-run]',function(b){var a=L[+b.getAttribute('data-run')];a.last='aujourd’hui à 9 h 41';logAI('Automatisation « '+a.name+' » lancée à la main','automatisation','L','read');P.rerender();P.toast('« '+a.name+' » envoyé à '+a.to)});
  on(el,'[data-del]',function(b){var i=+b.getAttribute('data-del'),a=L[i];L.splice(i,1);P.rerender();P.toast('Automatisation supprimée',{undo:function(){L.splice(i,0,a);P.rerender()}})});
  on(el,'[data-see]',function(b){var a=L[+b.getAttribute('data-see')],r=answer(a.q);P.sheet({title:a.name,icon:a.ic,wide:true,body:'<div class="hrow wrap" style="--g:6px;margin-bottom:14px"><span class="chip acc">'+ICON('clock','sm')+a.when+'</span><span class="chip">Envoyé '+a.last+'</span><span class="chip">À '+a.to+'</span></div><div class="pfa-txt" style="padding:0">'+r.text+'</div>'+(r.card?'<div class="card flat pfa-card">'+r.card+'</div>':''),foot:'<button class="btn" data-x2>Fermer</button><button class="btn pri" data-open>'+ICON('chat','sm')+'Continuer dans une discussion</button>'});
    var sh=sheet();sh.querySelector('[data-x2]').onclick=function(){sh.close()};sh.querySelector('[data-open]').onclick=function(){sh.close();var c={id:'cv'+Date.now(),title:a.name,when:'à l’instant',grp:'Aujourd’hui',qs:[a.q]};CONVS.unshift(c);AS.cur=c.id;AS.tab='chat';P.rerender()}});
  $('[data-do="newauto"]',el).onclick=function(){
    var MOD=['Chaque lundi, envoie-moi le point sur les impayés','Chaque vendredi, envoie à l’équipe les soins à venir','Tous les matins, dis-moi quelles reprises ne sont pas pleines','Le 1er de chaque mois, liste les licences à renouveler','Chaque lundi, préviens-moi si un stock passe sous son seuil'];
    P.sheet({title:'Créer une automatisation',icon:'repeat',body:'<div class="stack" style="--g:14px"><label class="field"><span>Décrivez ce que vous voulez, avec vos mots</span><textarea class="in" data-txt rows="3" placeholder="Chaque lundi, envoie-moi le point sur les impayés">Chaque lundi, envoie-moi le point sur les impayés</textarea></label>'+
      '<div><div class="xs mut" style="margin-bottom:6px">Ou partez d’un modèle</div><div class="hrow wrap" style="--g:6px">'+MOD.map(function(m,i){return '<button class="tag" data-manual data-mod="'+i+'">'+m+'</button>'}).join('')+'</div></div><div data-parsed></div></div>',
      foot:'<button class="btn" data-und>'+ICON('check','sm')+'Comprendre ma demande</button><button class="btn pri" data-mk disabled>Créer l’automatisation</button>'});
    var sh=sheet(),txt=sh.querySelector('[data-txt]'),box=sh.querySelector('[data-parsed]'),r=null;
    function parse(){r=answer(/chaque|tous les|le 1er/i.test(txt.value)?txt.value:'chaque lundi '+txt.value);var p=r.actions&&r.actions[0]&&r.actions[0].preview;if(!p){r=answer('chaque lundi impayés');p=r.actions[0].preview}
      box.innerHTML='<div class="pfa-prev pop"><div class="pfa-ph">'+ICON('list','sm')+'<span>Ce que j’ai compris</span><span class="chip acc">À vérifier</span></div><div class="pfa-pb"><h4>'+p.title+'</h4><dl class="pf-kv">'+p.rows.map(function(x){return '<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>'}).join('')+'</dl></div></div>';sh.querySelector('[data-mk]').disabled=false}
    on(sh,'[data-mod]',function(b){txt.value=MOD[+b.getAttribute('data-mod')];parse()});
    sh.querySelector('[data-und]').onclick=parse;txt.oninput=function(){sh.querySelector('[data-mk]').disabled=true;box.innerHTML=''};
    sh.querySelector('[data-mk]').onclick=function(){r.actions[0].run();sh.close();P.rerender()};parse()};
}

function renderJournal(el,ctx,seg){
  var L=D.aiLog,w=L.filter(function(x){return x.kind==='E'}),f=AS.jf,list=L.filter(function(x){return f==='all'||(f==='E'?x.kind==='E':f==='L'?x.kind==='L':x.src.indexOf('MCP')>=0)});
  var ST={ok:['Confirmée par ','ok'],cancel:['Refusée ou annulée','bad'],read:['Lecture seule',''],wait:['En attente de votre accord','warn']},g=null,h='';
  list.forEach(function(x,i){if(x.d!==g){g=x.d;h+='<div class="pfa-jd">'+g+'</div>'}var s=ST[x.st],p=D.person(x.who);
    h+='<div class="pfa-jr'+(x.fresh?' pop':'')+'"><span class="tm">'+x.t+'</span><span class="av sq sm" style="--c:var(--'+(x.kind==='E'?'acc-pale':'bg-2')+');color:var(--'+(x.kind==='E'?'acc':'mut')+')">'+ICON(x.kind==='E'?'edit':'eye','sm')+'</span><div style="min-width:0"><div class="s b" style="font-size:13.5px">'+x.what+'</div><div class="xs mut hrow wrap" style="--g:6px;margin-top:2px"><span class="pf-mono" style="font-size:13px">'+x.tool+'</span><span>·</span><span>'+x.src+' pour '+p.first+' '+p.last+'</span></div></div>'+
     '<div class="r">'+U.chip(s[0]+(x.st==='ok'?p.first:''),s[1],true)+(x.st==='wait'?'<button class="btn sm pri" data-val="'+L.indexOf(x)+'">Voir et valider</button>':x.undo&&x.st==='ok'?'<button class="btn sm ghost" data-un="'+L.indexOf(x)+'">'+ICON('refresh','sm')+'Annuler</button>':'')+'</div></div>'});
  L.forEach(function(x){x.fresh=false});
  el.innerHTML='<div class="pfa-head"><div><h1>Stabl AI</h1><div class="sub hide-s">Tout ce qui a été lu ou modifié via Stabl AI, Claude ou ChatGPT, avec qui l’a validé.</div></div>'+seg+'</div>'+
   '<div class="stack rise" style="--g:14px"><div class="g4">'+[[L.length,'demandes tracées','chat'],[w.filter(function(x){return x.st==='ok'}).length,'écritures confirmées','checkc'],[w.filter(function(x){return x.st==='cancel'}).length,'refusées ou annulées','xc'],[0,'écriture sans confirmation','shield']].map(function(k){return '<div class="card pad hrow" style="--g:12px;padding:14px 16px"><span class="av sq" style="--c:var(--surface-2);color:var(--mut);box-shadow:inset 0 0 0 1px var(--line)">'+ICON(k[2])+'</span><div><div class="disp num" style="font-size:22px;font-weight:700;line-height:1.1"><span data-count="'+k[0]+'">'+k[0]+'</span></div><div class="xs mut">'+k[1]+'</div></div></div>'}).join('')+'</div>'+
   '<div class="card"><div class="ch" style="padding-bottom:12px;flex-wrap:wrap"><h3>Journal des actions</h3><div class="hrow wrap" style="--g:8px">'+U.seg([['all','Tout'],['E','Écritures'],['L','Lectures'],['mcp','Via MCP']],f,'data-jf')+'<button class="btn sm" data-exp>'+ICON('download','sm')+'Exporter</button></div></div>'+(h||U.empty('shield','Aucune action dans ce filtre'))+'</div>'+
   '<div class="note">'+ICON('shield','sm')+'<span>Chaque écriture porte la mention « via Stabl AI » sur la fiche concernée. Le journal est conservé 12 mois et ne peut pas être modifié.</span></div></div>';
  on(el,'[data-jf]',function(b){AS.jf=b.getAttribute('data-jf');P.rerender()});
  on(el,'[data-un]',function(b){var x=L[+b.getAttribute('data-un')];x.st='cancel';x.undo=false;P.rerender();P.toast('Action annulée : « '+x.what.replace(/^A /,'')+' »',{icon:'refresh'})});
  on(el,'[data-val]',function(b){var x=L[+b.getAttribute('data-val')];P.sheet({title:'Valider la commande',icon:'truck',body:'<div class="pfa-prev"><div class="pfa-ph">'+ICON('shield','sm')+'<span>Aperçu avant exécution</span><span class="chip acc">Rien n’est encore fait</span></div><div class="pfa-pb"><h4>Commande chez Litière Pro</h4><dl class="pf-kv"><dt>Article</dt><dd>60 sacs de copeaux dépoussiérés</dd><dt>Montant</dt><dd>'+F.eur(690)+' HT</dd><dt>Livraison</dt><dd>Jeudi 19 novembre, cour principale</dd><dt>Préparée par</dt><dd>L’automatisation « Stocks sous le seuil »</dd></dl></div></div>',foot:'<button class="btn" data-n>Refuser</button><button class="btn pri" data-y>Envoyer la commande</button>'});
    var sh=sheet();sh.querySelector('[data-y]').onclick=function(){x.st='ok';x.what='A commandé 60 sacs de copeaux chez Litière Pro';sh.close();P.rerender();P.toast('Commande envoyée à Litière Pro')};sh.querySelector('[data-n]').onclick=function(){x.st='cancel';sh.close();P.rerender();P.toast('Commande refusée, rien n’a été envoyé',{icon:'xc'})}});
  $('[data-exp]',el).onclick=function(){XF('csv','journal-stabl-ai.csv',[['Quand','Qui','Action','Outil','Type','État']].concat(list.map(function(x){return [x.d+' '+x.t,x.src+(x.who?' · '+D.name(x.who):''),x.what,x.tool||'',x.kind==='E'?'Écriture':'Lecture',{ok:'Confirmée',wait:'À valider',cancel:'Annulée',read:'Lecture'}[x.st]||x.st]})),'Journal téléchargé ('+list.length+' lignes)')};
}

P.mod({id:'assistant',role:'gerant',group:'Plateforme',title:'Stabl AI',icon:'assistant',n:10,phoneTitle:'Stabl AI',short:'Stabl AI',render:renderAssistant});
P.pf.AS=AS;
})();

/* =====================================================================
   Écran · Connecteurs : serveur MCP, catalogue, API publique et webhooks
   ===================================================================== */
(function(){
var D=P.D,F=P.fmt,U=P.ui,C=P.chart,$=P.$,$$=P.$$,esc=F.esc,X=P.pf,on=X.on,lg=X.lg,clip=X.clip,pre=X.pre,sheet=X.sheet,sum=X.sum,norm=X.norm;
var MCP_URL='https://app.stablapp.fr/mcp',API_URL='https://app.stablapp.fr/api/v1';

/* ---------- Catalogue (issu de l’audit des intégrations) ---------- */
var CATS=['Paiement','Banque','Comptabilité','Facture électronique','Signature','RH et paie','Communication','Calendrier','Caméras et capteurs','Fédéral et public','Reprise de données','IA et plateforme'];
var CC={'Paiement':'var(--c1)','Banque':'var(--c2)','Comptabilité':'var(--c7)','Facture électronique':'var(--c3)','Signature':'var(--c5)','RH et paie':'var(--c6)','Communication':'var(--c4)','Calendrier':'var(--c3)','Caméras et capteurs':'var(--c2)','Fédéral et public':'var(--c1)','Reprise de données':'var(--c5)','IA et plateforme':'var(--c1)'};
/* Statut honnête (30/11/2026) : « on » branché et utilisé par le club, « off » branché et prêt à relier, « assist » par fichier,
   « soon » pas encore disponible, « dem » sur demande à l’équipe, « agr » demande d’agrément en cours.
   Les statuts soon, dem et agr sont gardés dans av : ni la démo ni l’application ne peuvent les faire passer pour « Disponible ». */
function K(n,cat,l,dir,st,d,sync,ic){return {id:norm(n).replace(/[^a-z0-9]+/g,'-'),n:n,cat:cat,l:l,dir:dir,st:st,av:/^(soon|dem|agr)$/.test(st)?st:'',d:d,sync:sync||[],ic:ic}}
D.connectors=D.connectors||[
 K('Stripe','Paiement','St','B','on','Carte bancaire et prélèvement SEPA en ligne, liens de paiement. L’argent arrive sur le compte Stripe du club.',['Paiements et remboursements','Mandats SEPA','Factures réglées']),
 K('Chèques, espèces et coupons','Paiement','Ch','S','on','Chèques, espèces, virements, chèques-vacances et coupons sport ANCV enregistrés sur la facture.',['Règlements saisis à l’accueil','Reste à payer'],'doc'),
 K('Pass’Sport','Paiement','PS','B','assist','Codes Pass’Sport saisis à l’inscription et déduits de la facture. Le remboursement se demande sur le portail de l’État.',['Codes acceptés','Liste à déclarer']),
 K('GoCardless','Paiement','Go','B','soon','Prélèvements SEPA récurrents. En attendant, le prélèvement SEPA passe par Stripe.',['Mandats','Échéancier']),
 K('SumUp','Paiement','Su','B','soon','Terminal de paiement de l’accueil relié à la caisse.',['Ventes au comptoir']),
 K('Chèque-Vacances Connect','Paiement','CV','B','soon','Chèques-vacances dématérialisés de l’ANCV payés en ligne.',['Paiements ANCV']),
 K('Mollie','Paiement','Mo','B','dem','Paiement en ligne européen, carte et virement instantané.',['Paiements','Remboursements']),
 K('Zettle','Paiement','Ze','B','soon','Terminal de paiement mobile pour les concours et les stages.',['Ventes au comptoir']),
 K('Remise SEPA en fichier','Paiement','Sp','S','soon','Fichier de prélèvements pain.008 à déposer chez votre banque. En attendant, le prélèvement SEPA passe par Stripe.',['Fichier pain.008'],'bank'),
 K('Qonto','Banque','Qo','E','soon','Lecture des opérations du compte pour pointer les factures. Pas encore disponible : le pointage se fait à la main.',['Opérations du compte','Pointage des factures']),
 K('Bridge','Banque','Br','E','soon','Agrégation bancaire en lecture seule, plus de 300 banques françaises.',['Opérations','Soldes']),
 K('Powens','Banque','Pw','E','soon','Agrégation bancaire en lecture seule, prestataire agréé en France.',['Opérations','Soldes']),
 K('Relevés bancaires en fichier','Banque','Rb','E','soon','Import d’un relevé CSV ou OFX quand votre banque n’est pas reliée.',['Opérations importées'],'upload'),
 K('Export FEC','Comptabilité','FEC','S','on','Fichier des écritures comptables conforme, lisible par les logiciels de comptabilité.',['Écritures de l’exercice'],'download'),
 K('Accès du comptable','Comptabilité','Ac','S','on','Votre expert-comptable a son propre accès : factures, journal des ventes et des encaissements, archive PDF du mois.',['Journal des ventes (CSV)','Encaissements (CSV)','Factures du mois (ZIP)'],'accounting'),
 K('Pennylane','Comptabilité','Pe','S','assist','Par le fichier FEC et le journal des ventes, que Pennylane sait importer. Pas de liaison directe pour l’instant.',['Écritures','Journal des ventes']),
 K('Tiime','Comptabilité','Ti','S','assist','Par le fichier FEC, que Tiime importe. Liaison directe bientôt.',['Écritures','Journal des ventes']),
 K('Cegid et Quadra','Comptabilité','Ce','S','assist','Par le fichier FEC, importé par les cabinets sous Cegid Loop et Quadra.',['Écritures','Journal des ventes']),
 K('Sage','Comptabilité','Sa','S','assist','Par le fichier FEC, que Sage importe.',['Écritures','Journal des ventes']),
 K('EBP','Comptabilité','EB','S','dem','Format d’export propre à EBP : à demander à l’équipe Stabl.',['Écritures']),
 K('Isagri et Agiris','Comptabilité','Is','S','soon','Comptabilité agricole, très présente dans la filière équine.',['Écritures']),
 K('QuickBooks','Comptabilité','QB','S','dem','Export des factures et des encaissements vers QuickBooks.',['Factures','Encaissements']),
 K('Facture électronique Factur-X','Facture électronique','Fx','B','on','Chaque facture est émise en Factur-X (PDF et données). Transmission par une plateforme agréée pour l’obligation de 2026-2027.',['Émission Factur-X','Factures fournisseurs reçues','E-reporting des ventes']),
 K('Chorus Pro','Facture électronique','CP','S','soon','Factures aux collectivités (mairies, centres de loisirs).',['Factures déposées']),
 K('Yousign','Signature','Yo','B','soon','Signature électronique avancée par un prestataire. En attendant, le contrat est accepté en ligne dans Stabl, avec la date et l’heure gardées.',['Contrats envoyés','Preuves de signature']),
 K('Docusign','Signature','Do','B','dem','Pour les clubs déjà équipés.',['Contrats envoyés']),
 K('Dropbox Sign','Signature','DS','B','soon','Signature électronique simple, sans compte pour le signataire.',['Contrats envoyés']),
 K('Export des heures','RH et paie','Xp','S','on','Heures normales, supplémentaires et absences en tableur, à transmettre à votre gestionnaire de paie.',['Heures et absences du mois'],'download'),
 K('PayFit','RH et paie','Pf','B','soon','Envoi des heures et absences chaque mois. Stabl ne fait pas la paie.',['Variables de paie']),
 K('Silae','RH et paie','Si','S','dem','Export des variables de paie pour les cabinets qui utilisent Silae.',['Variables de paie']),
 K('Lucca','RH et paie','Lu','B','soon','Congés et absences synchronisés avec le planning de l’équipe.',['Absences','Soldes de congés']),
 K('Combo et Skello','RH et paie','Co','B','soon','Planning du personnel et pointages.',['Plannings','Pointages']),
 K('E-mails du club','Communication','Em','S','on','Confirmations, relances, factures et messages envoyés par e-mail au nom du club, avec le suivi des envois.',['E-mails envoyés','Adresses en erreur'],'mail'),
 K('Notifications sur le téléphone','Communication','Np','S','off','Alerte sur le téléphone des adhérents et de l’équipe (par exemple « Rentrer Caramel au box à 16 h 30 »). Gratuit. Sur iPhone et iPad, une fois Stabl ajouté à l’écran d’accueil.',['iPhone, Android, ordinateur'],'bell'),
 K('SMS','Communication','Sm','S','soon','SMS de rappel et d’urgence (Brevo ou Twilio). En attendant, les rappels partent par e-mail.',['SMS']),
 K('WhatsApp Business','Communication','Wa','B','soon','Rappels et réponses des familles.',['Messages']),
 K('Google Agenda','Calendrier','GA','S','on','Abonnement à un agenda : les reprises, les soins et les concours apparaissent dans Google Agenda.',['Reprises et stages','Rendez-vous de soins','Concours'],'planning'),
 K('Apple Calendrier','Calendrier','iC','S','on','Le même abonnement, pour iPhone et Mac.',['Agenda personnel'],'planning'),
 K('Outlook','Calendrier','Ou','S','on','Le même abonnement, pour Outlook et Microsoft 365.',['Agenda personnel'],'planning'),
 K('Caméras IP','Caméras et capteurs','Cam','E','soon','Vos caméras de boxes et de pistes dans Stabl, avec des modèles compatibles.',['Direct','Relecture'],'camera'),
 K('Capteurs d’écurie','Caméras et capteurs','Mq','E','soon','Abreuvoirs, silos, sondes de température et d’humidité.',['Mesures','Seuils d’alerte'],'sensor'),
 K('Equisense','Caméras et capteurs','Eq','E','soon','Capteur de séance : symétrie, cadence, temps par allure.',['Séances de travail']),
 K('Seaver','Caméras et capteurs','Se','E','soon','Sangle connectée : durée, allures et sauts de chaque séance.',['Séances de travail']),
 K('Arioneo','Caméras et capteurs','Ar','E','soon','Equimetre : fréquence cardiaque et vitesse à l’entraînement.',['Séances de travail']),
 K('Nightwatch','Caméras et capteurs','Ni','E','soon','Licol connecté de surveillance des coliques.',['Alertes']),
 K('Contrôle d’accès','Caméras et capteurs','Ac','B','soon','Portail et sellerie ouverts selon les droits de chacun.',['Ouvertures','Badges'],'lock'),
 K('Domotique','Caméras et capteurs','Dm','B','soon','Éclairage de carrière et arrosage pilotés depuis le planning.',['Éclairage'],'bolt'),
 K('FFE Club SIF, licences','Fédéral et public','FFE','B','agr','La prise de licence depuis un logiciel est réservée aux solutions agréées par la FFE. Stabl prépare sa demande d’agrément.',['Prise et renouvellement de licences']),
 K('FFE, fichiers','Fédéral et public','FFE','E','assist','Stabl lit vos exports de licenciés (n° de licence reconnu) et prépare la liste des licences et des galops. Vous la saisissez sur FFE Club SIF.',['Fichier des licenciés','Listes à saisir sur FFE Club SIF']),
 K('FFE Compet','Fédéral et public','FFE','E','assist','Stabl prépare la liste des engagements. Vous engagez sur FFE Compet, puis vous gardez les résultats dans Stabl.',['Liste des engagements','Résultats saisis']),
 K('FFE Connect','Fédéral et public','FC','B','soon','Connexion des cavaliers avec leur compte FFE : licence et galops dans leur fiche. Soumis à l’accord de la FFE.',['Licence et galops du cavalier']),
 K('Déclaration de concours','Fédéral et public','DUC','S','assist','Stabl prépare les données de votre concours, la déclaration se fait sur le site de la FFE.',['Récapitulatif prêt à saisir']),
 K('IFCE, fiche publique','Fédéral et public','If','S','assist','Vous saisissez le n° SIRE et le n° de puce. Stabl ouvre la fiche publique du cheval sur infochevaux.ifce.fr pour la consulter. Aucune liaison directe avec l’IFCE.',['Lien vers infochevaux.ifce.fr']),
 K('IFCE et SIRE, liaison','Fédéral et public','SI','B','soon','Vérifier l’identité d’un cheval et déclarer un lieu de détention depuis Stabl. Pas encore possible.',['Identité des équidés']),
 K('Registre d’élevage','Fédéral et public','Re','S','soon','Registre tenu à jour par les soins saisis, archivé en PDF chaque trimestre.',['Export PDF'],'doc'),
 K('Kavalog','Reprise de données','Ka','E','assist','Reprise de vos données Kavalog : la correspondance des colonnes est déjà connue.',['Adhérents et familles','Chevaux','Forfaits et soldes','Factures ouvertes']),
 K('Equimondo','Reprise de données','Em','E','assist','Reprise de vos exports Equimondo, avec détection des doublons.',['Adhérents','Chevaux','Réservations']),
 K('Equionline','Reprise de données','Eo','E','assist','Reprise de vos exports Equionline en Excel ou CSV : cavaliers, chevaux, forfaits.',['Cavaliers et familles','Chevaux','Forfaits']),
 K('AssoConnect et HelloAsso','Reprise de données','As','E','assist','Reprise des adhésions et des paiements depuis un logiciel d’association.',['Adhérents','Adhésions']),
 K('GCE, Horse-Manager et autres','Reprise de données','Au','E','assist','Tout logiciel qui exporte en Excel ou en CSV. Notre équipe vous aide gratuitement.',['Adhérents','Chevaux','Factures']),
 K('Excel et CSV','Reprise de données','Xl','E','on','Glissez un fichier : Stabl reconnaît les colonnes et repère les doublons.',['Tous vos tableaux'],'grid'),
 K('Photos et PDF','Reprise de données','Ph','E','dem','Photo d’un tableau ou d’un cahier : notre équipe le saisit pour vous. Lecture automatique bientôt.',['Tableaux papier'],'image'),
 K('Serveur MCP Stabl','IA et plateforme','MCP','B','on','Votre écurie devient interrogeable par Claude ou ChatGPT, avec les droits de la personne connectée.',['18 outils','Connexion en un clic','Lecture seule par défaut'],'mcp'),
 K('Claude','IA et plateforme','Cl','B','on','Relié par le serveur MCP avec les droits de Claire Dumont.',['Lecture de l’écurie','Ajouts permis, toujours confirmés']),
 K('ChatGPT','IA et plateforme','GP','B','on','Relié par le serveur MCP avec les droits de Manon Lemoine (employée).',['Lecture seule']),
 K('API d’import','IA et plateforme','API','E','on','Envoyez vos données à Stabl par programme, avec une clé à portée limitée.',['Adhérents, chevaux, forfaits, factures'],'api'),
 K('Webhooks','IA et plateforme','Wh','S','soon','Prévenir vos outils dès qu’un événement se produit.',['Événements'],'webhook'),
 K('Zapier','IA et plateforme','Za','B','soon','Relier Stabl à des milliers d’applications sans écrire de code.',['Déclencheurs','Actions']),
 K('Make','IA et plateforme','Mk','B','soon','Scénarios d’automatisation à partir des événements de Stabl.',['Déclencheurs','Actions']),
 K('n8n','IA et plateforme','n8','B','soon','Automatisation libre, que vous pouvez héberger vous-même.',['Déclencheurs','Actions'])];
D.connectors.forEach(function(k){if(k.av===undefined)k.av=''});
var STL={on:['Connecté','ok'],off:['Disponible','line'],assist:['Par fichier','acc'],agr:['Demande d’agrément en préparation','warn'],soon:['Bientôt','soon'],dem:['Sur demande','line']};
/* statut affiché : celui de av d’abord (jamais « Disponible » pour ce qui n’existe pas) */
function kst(k){return k.av||k.st}
/* catalogue visible : la catégorie Caméras et capteurs seulement si le club en a */
function KL(){var hw=P.feat('cameras')||P.feat('capteurs');return D.connectors.filter(function(k){return hw||k.cat!=='Caméras et capteurs'})}
var DIRL={E:['Vers Stabl','download'],S:['Depuis Stabl','upload'],B:['Synchronisé','swap']};
var KCOL=['var(--c1)','var(--c3)','var(--c4)','var(--c5)','var(--c6)','var(--c7)'];
function kcol(k){if(k.ic)return CC[k.cat];var h=0;k.n.split('').forEach(function(c){h=(h*17+c.charCodeAt(0))%997});return KCOL[h%KCOL.length]}
function klogo(k,cls){return lg(k.ic?ICON(k.ic):k.l,kcol(k),cls)}
var CICO={'Paiement':'card','Banque':'bank','Comptabilité':'accounting','Facture électronique':'invoice','Signature':'sign','RH et paie':'team','Communication':'chat','Calendrier':'planning','Caméras et capteurs':'camera','Fédéral et public':'flag','Reprise de données':'import','IA et plateforme':'mcp'};

/* ---------- Outils MCP : les 18 outils du vrai serveur (app/api/src/mcp/tools.ts) ---------- */
function T(n,dom,d,w,mgr,args){return {n:n,dom:dom,d:d,w:w,roles:mgr?'Gérant seulement':'Gérant et employé (selon ce qu’il voit dans Stabl)',mgr:mgr,args:args||'{}'}}
var TOOLS=D.mcpTools=[
 T('club','Le club','À appeler en premier. Le club en bref : effectifs, ce qui demande de l’attention aujourd’hui, rôle de la personne et outils permis.',0,0),
 T('equipe','Le club','Salariés et moniteurs, postes, diplômes, coachs extérieurs et congés à venir. Sans salaire.',0,0),
 T('presences','Le club','Qui est là aujourd’hui dans l’équipe, et l’appel des reprises d’un jour donné.',0,0,'{"jour":"2026-11-17"}'),
 T('taches','Le club','Tâches de l’écurie : faites, à faire, urgentes, avec la personne chargée et l’heure.',0,0,'{"personne":"Antoine"}'),
 T('stocks','Le club','Foin, paille, litière, aliments et produits de soin : jours restants et quantités à commander.',0,0),
 T('chevaux','Chevaux et soins','Chevaux avec box, type, propriétaire, état et alertes. Avec un nom, la fiche complète du cheval.',0,0,'{"cheval":"Ulysse"}'),
 T('soins_a_venir','Chevaux et soins','Soins planifiés des prochains jours et soins en retard, pour toute l’écurie ou un cheval.',0,0,'{"jours":7}'),
 T('pensions','Chevaux et soins','Chevaux en pension, formules et tarifs, demi-pensions, occupation des boxes et liste d’attente.',0,1),
 T('adherents','Cavaliers et planning','Recherche d’adhérents et filtres (licence à renouveler, certificat manquant). Annuaire réduit pour un employé.',0,0,'{"filtre":"licence_a_renouveler"}'),
 T('planning','Cavaliers et planning','Planning jour par jour : reprises, moniteurs, pistes, inscrits et places libres.',0,0,'{"du":"2026-11-17","au":"2026-11-23"}'),
 T('reservations','Cavaliers et planning','Où reste-t-il de la place ? Reprises avec places libres, listes d’attente et réservations de pistes.',0,0,'{"niveau":"Galop 3"}'),
 T('competitions','Cavaliers et planning','Concours à venir et récents, couples engagés, frais à refacturer et résultats.',0,0),
 T('facturation_impayes','Finances et contrats','Factures échues et non réglées, par ancienneté, avec le client et l’échéance.',0,1),
 T('chiffre_affaires','Finances et contrats','Chiffre d’affaires d’un mois comparé au mois précédent et à l’an dernier, encaissements par moyen de paiement.',0,1,'{"mois":"2026-11"}'),
 T('contrats','Finances et contrats','Contrats en attente de signature, brouillons et contrats signés récents.',0,1),
 T('ajouter_soin','Ajouts','Ajoute un soin au registre d’un cheval, prévu ou déjà fait.',1,0,'{"cheval":"Tornado","type":"Vermifuge","confirme":true}'),
 T('reserver_place','Ajouts','Inscrit un adhérent dans une reprise qui a de la place (ou sur sa liste d’attente).',1,0,'{"reprise":"l05","adherent":"Zoé Laurent","confirme":true}'),
 T('cocher_tache','Ajouts','Marque une tâche de l’écurie comme faite, ou la remet à faire.',1,0,'{"tache":"t3","faite":true,"confirme":true}')];
var TDOM=['Le club','Chevaux et soins','Cavaliers et planning','Finances et contrats','Ajouts'];
var TIC={'Le club':'stable','Chevaux et soins':'horse','Cavaliers et planning':'planning','Finances et contrats':'invoice','Ajouts':'plus'};
/* droits du connecteur : lecture (toujours) et ecriture (case « Permettre aussi les ajouts ») */
var MSCOPES=[['lecture','Lire l’écurie avec les droits de la personne connectée'],['ecriture','Permettre aussi les ajouts : soin, réservation, tâche cochée']];
/* droits des clés d'API (écran Clés d'API de la démo) */
var SCOPES=[['lecture:club','Adhérents, chevaux, planning'],['lecture:finance','Factures, impayés, exports'],['lecture:sante','Registre et soins des chevaux'],['lecture:rh','Planning et heures de l’équipe'],['ecriture:planning','Inscriptions, reports, présences'],['ecriture:club','Fiches adhérents et chevaux, soins'],['ecriture:finance','Brouillons, émission, encaissements'],['ecriture:messages','Préparer et envoyer des messages']];
var MROLES=[['Gérant ou propriétaire du club',1,'Les 18 outils','Si la case est cochée'],['Employé (moniteur, soigneur, accueil)',1,'11 outils : ni factures, ni chiffre d’affaires, ni pensions, ni contrats','Si la case est cochée'],['Adhérent, parent ou coach extérieur',0,'Pas de connecteur','Non'],['Comptable',0,'Pas de connecteur','Non']];
D.mcpClients=[
 {id:'mc1',n:'Claude',l:'Cl',c:'var(--c4)',user:'s01',sc:[0,1],last:'il y a 4 min',calls:214,since:'2 octobre'},
 {id:'mc2',n:'ChatGPT',l:'GP',c:'var(--c7)',user:'s09',sc:[0],last:'hier à 16 h 20',calls:61,since:'21 octobre'}];
D.mcpCalls=[
 {t:'9 h 37',cl:'Claude',who:'s01',tool:'facturation_impayes',args:'{}',res:'7 factures, 1 963 €',ms:212,st:'ok'},
 {t:'9 h 37',cl:'Claude',who:'s01',tool:'club',args:'{}',res:'Écurie des Tilleuls, 44 boxes sur 46',ms:88,st:'ok'},
 {t:'9 h 14',cl:'Claude',who:'s01',tool:'ajouter_soin',args:'{"cheval":"Tornado","type":"Vermifuge","confirme":true}',res:'Soin ajouté au registre',ms:240,st:'conf'},
 {t:'9 h 13',cl:'Claude',who:'s01',tool:'soins_a_venir',args:'{"jours":7}',res:'12 soins, 2 en retard',ms:131,st:'ok'},
 {t:'Hier, 16 h 21',cl:'ChatGPT',who:'s09',tool:'facturation_impayes',args:'{}',res:'Refusé : outil réservé au gérant',ms:41,st:'no'},
 {t:'Hier, 16 h 20',cl:'ChatGPT',who:'s09',tool:'adherents',args:'{"filtre":"licence_a_renouveler"}',res:'23 licences à renouveler',ms:187,st:'ok'},
 {t:'Hier, 16 h 19',cl:'ChatGPT',who:'s09',tool:'club',args:'{}',res:'Écurie des Tilleuls, rôle employée',ms:92,st:'ok'}];
D.apiKeys=D.apiKeys||[
 {id:'k1',n:'Reprise des données de Kavalog',pre:'pk_live_7Fq2',sc:['import'],made:'12 sept.',last:'14 sept.',exp:'Sans expiration',st:'on',calls:38},
 {id:'k2',n:'Script de test de Thomas',pre:'pk_live_0bZt',sc:['import'],made:'28 oct.',last:'2 nov.',exp:'Révoquée le 2 nov.',st:'off',calls:0}];
var EVENTS=['adherent.cree','adherent.modifie','cheval.arrive','cheval.parti','inscription.creee','inscription.annulee','seance.annulee','presence.saisie','facture.emise','facture.payee','paiement.echoue','prelevement.rejete','contrat.signe','soin.enregistre','soin.en_retard','carte.epuisee','document.expire','mesure.alerte'];
D.webhooks=D.webhooks||[
 {id:'w1',n:'Comptabilité du cabinet',url:'https://hooks.fidelis-compta.example/stabl',ev:['facture.emise','facture.payee','prelevement.rejete'],ok:99.6,last:'il y a 12 min',on:true},
 {id:'w2',n:'Alertes soins vers le groupe WhatsApp',url:'https://n8n.ecurie-tilleuls.example/webhook/soins',ev:['soin.en_retard','mesure.alerte'],ok:100,last:'il y a 31 min',on:true},
 {id:'w3',n:'Site web du club',url:'https://www.ecurie-tilleuls.example/api/stabl',ev:['inscription.creee','seance.annulee','adherent.cree'],ok:92.1,last:'il y a 1 h',on:true}];
D.webhookLog=D.webhookLog||[
 {t:'9 h 29',ev:'facture.payee',w:'w1',code:200,ms:184,tr:1,id:'evt_3Nq81aXt'},
 {t:'9 h 10',ev:'mesure.alerte',w:'w2',code:200,ms:96,tr:1,id:'evt_3Nq7zP0c'},
 {t:'8 h 47',ev:'inscription.creee',w:'w3',code:500,ms:3004,tr:3,id:'evt_3Nq7mB2k',next:'nouvel essai dans 8 min'},
 {t:'8 h 02',ev:'facture.emise',w:'w1',code:200,ms:201,tr:1,id:'evt_3Nq6eR5d'},
 {t:'7 h 58',ev:'seance.annulee',w:'w3',code:200,ms:412,tr:2,id:'evt_3Nq6c11v'},
 {t:'Hier, 19 h 14',ev:'prelevement.rejete',w:'w1',code:200,ms:176,tr:1,id:'evt_3Nq1kLm9'},
 {t:'Hier, 17 h 30',ev:'soin.en_retard',w:'w2',code:200,ms:88,tr:1,id:'evt_3Nq0yT4a'}];

P.css(`
.pfc-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.04fr);gap:26px;padding:28px;overflow:hidden;align-items:center}
.pfc-hero .glow{position:absolute;left:-90px;bottom:-120px;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--strass) 34%,transparent),transparent 66%);pointer-events:none}
.pfc-hl{display:flex;flex-direction:column;gap:16px;position:relative;min-width:0}
.pfc-hero h2{font-size:34px;line-height:1.04;letter-spacing:-.04em;color:var(--navy-ink)}
.pfc-hero p{font-size:15px;line-height:1.5;color:color-mix(in srgb,var(--navy-ink) 78%,transparent);max-width:46ch}
.pfc-url{display:flex;align-items:center;gap:8px;padding:5px 5px 5px 14px;border-radius:var(--r-md);background:color-mix(in srgb,var(--navy-ink) 9%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--navy-ink) 16%,transparent);min-width:0;max-width:460px}
.pfc-url code{flex:1;min-width:0;font:500 13.5px var(--f-mono);color:var(--navy-ink);overflow-wrap:anywhere}
.pfc-nb{background:color-mix(in srgb,var(--navy-ink) 11%,transparent)!important;color:var(--navy-ink)!important;box-shadow:none!important}
.pfc-nb:hover{background:color-mix(in srgb,var(--navy-ink) 18%,transparent)!important}
.pfc-pts{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:13px;color:color-mix(in srgb,var(--navy-ink) 74%,transparent)}
.pfc-pts span{display:inline-flex;align-items:center;gap:6px}.pfc-pts svg.i{color:color-mix(in srgb,var(--navy-ink) 80%,transparent);width:15px;height:15px}
.pfc-demo{position:relative;background:var(--surface);color:var(--ink);border-radius:var(--r-lg);box-shadow:var(--shadow-3);display:flex;flex-direction:column;height:404px;min-width:0;overflow:hidden}
.pfc-dh{display:flex;align-items:center;gap:10px;padding:10px 10px 10px 14px;border-bottom:1px solid var(--line);font-size:13px;flex:none}
.pfc-dh .dots{display:flex;gap:5px}.pfc-dh .dots i{width:9px;height:9px;border-radius:50%;background:var(--line-2)}
.pfc-db{flex:1;min-height:0;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px;scrollbar-width:none;scroll-behavior:smooth}
.pfc-db>*{animation:rise var(--t-3) var(--e-out) both;flex:none}
.pfc-du{align-self:flex-end;max-width:86%;background:var(--bg-2);padding:8px 12px;border-radius:14px 14px 4px 14px;font-size:13.5px;min-height:36px}
.pfc-du.typing::after{content:"";display:inline-block;width:2px;height:14px;background:var(--acc);margin-left:2px;vertical-align:-2px;animation:pulse 1s infinite}
.pfc-dt{display:flex;align-items:center;gap:8px;font:500 13px var(--f-mono);color:var(--mut);padding:6px 10px;border-radius:var(--r-sm);box-shadow:inset 0 0 0 1px var(--line);background:var(--surface-2);min-width:0}
.pfc-dt b{color:var(--ink);font-weight:500}.pfc-dt .arg{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.pfc-dt .spin{width:12px;height:12px;border-radius:50%;border:1.6px solid var(--line-2);border-top-color:var(--acc);animation:pfcS .7s linear infinite;flex:none}
.pfc-dt svg.i{width:14px;height:14px;color:var(--ok);stroke-width:2.2}
@keyframes pfcS{to{transform:rotate(360deg)}}
.pfc-da{font-size:13.5px;line-height:1.5}
.pfc-dc{border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);padding:10px 12px;font-size:13px;display:flex;flex-direction:column;gap:6px}
.pfc-dc .r{display:flex;justify-content:space-between;gap:10px}.pfc-dc .r+.r{border-top:1px solid var(--line);padding-top:6px}
.pfc-dq{border-radius:var(--r-md);box-shadow:inset 0 0 0 1.5px var(--acc-line);overflow:hidden;font-size:13px}
.pfc-dq .h{display:flex;align-items:center;gap:7px;padding:7px 10px;background:var(--acc-pale);font-weight:600}
.pfc-dq .h svg.i{color:var(--acc);width:15px;height:15px}
.pfc-dq .b2{padding:9px 10px;display:flex;flex-direction:column;gap:8px}
.card.navy .pfc-demo .mut{color:var(--mut)}
.pfc-df{display:flex;align-items:center;gap:10px;padding:8px 12px 10px 14px;border-top:1px solid var(--line);font-size:13px;color:var(--mut);flex:none}
.pfc-df .sc{display:flex;gap:4px;margin-left:auto}
.pfc-df .sc button{width:22px;height:22px;display:grid;place-items:center}
.pfc-df .sc i{display:block;width:6px;height:6px;border-radius:3px;background:var(--line-2);transition:width var(--t-3) var(--e-out),background var(--t-2)}
.pfc-df .sc button[aria-current="true"] i{width:18px;background:var(--acc)}
.pfc-dom{display:flex;align-items:center;gap:8px;width:100%;padding:11px 16px;border-top:1px solid var(--line);text-align:left;min-height:44px;transition:background var(--t-1)}
.pfc-dom:hover{background:var(--surface-2)}
.pfc-dom>svg:last-child{margin-left:auto;color:var(--mut);transition:transform var(--t-2) var(--e-out)}
.pfc-dom[aria-expanded="true"]>svg:last-child{transform:rotate(180deg)}
.pfc-dom[aria-expanded="true"]{background:var(--surface-2)}
.pfc-tools[hidden]{display:none}
.pfc-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px;padding:0 16px 8px}
.pfc-tool{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:11px 0;border-top:1px solid var(--line);cursor:pointer;min-width:0}
.pfc-tool:hover .nm{color:var(--acc)}
.pfc-tool .nm{font:500 13px var(--f-mono);color:var(--ink);transition:color var(--t-1);display:flex;align-items:center;gap:8px;min-width:0}
.pfc-tool .ds{font-size:13px;color:var(--mut);grid-column:1;line-height:1.4}
.pfc-tool .tg{grid-row:1/3;grid-column:2;display:flex;align-items:center;gap:8px}
.pfc-le{font:600 13px var(--f-text);letter-spacing:.05em;text-transform:uppercase;padding:2px 6px;border-radius:5px;background:var(--bg-2);color:var(--mut);flex:none}
.pfc-le.w{background:var(--acc-pale);color:var(--acc)}.pfc-le.d{background:var(--warn-pale);color:var(--warn)}
.pfc-mx th.sc{font:500 13px var(--f-mono);text-transform:none;letter-spacing:0;color:var(--ink-2);text-align:center}
.pfc-mx td.c{text-align:center}
.pfc-cl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:13px 16px}
.pfc-cl+.pfc-cl{border-top:1px solid var(--line)}
.pfc-add{margin:12px 16px 16px;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;text-align:left;box-shadow:inset 0 0 0 1.5px var(--line);background:var(--surface-2);transition:box-shadow var(--t-2),background var(--t-2)}
.pfc-add b{display:block;font-size:14.5px}.pfc-add small{display:block;font-size:13px;color:var(--mut);margin-top:1px}
.pfc-add>svg.i{color:var(--mut-2);transition:transform var(--t-2) var(--e-out),color var(--t-2)}
.pfc-add:hover{box-shadow:inset 0 0 0 1.5px var(--acc-line);background:var(--surface)}.pfc-add:hover>svg.i{transform:translateX(3px);color:var(--acc)}
.pfc-call{display:grid;grid-template-columns:96px 150px minmax(0,1.1fr) minmax(0,1fr) max-content;gap:12px;align-items:center;padding:10px 16px;font-size:13px}
.pfc-call+.pfc-call{border-top:1px solid var(--line)}
.pfc-call.h{font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);padding-top:4px}
.pfc-how{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:8px 20px 14px}.pfc-how>div{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:var(--r-md);background:var(--surface-2);font-size:14px;color:var(--ink-2);line-height:1.35}.pfc-how .n{font:800 18px/1 var(--f-display);color:var(--acc)}.pfc-how svg.i{display:none}
@container main (max-width:760px){.pfc-how{grid-template-columns:minmax(0,1fr);padding:8px 16px 12px}.pfc-how>div{flex-direction:row;align-items:center;gap:10px}}
.pfc-df .sc{gap:8px}
.pfc-call .a{font:400 13px var(--f-mono);color:var(--mut);overflow-wrap:anywhere}
.pfc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(258px,1fr));gap:12px}
.pfc-k{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;padding:14px;text-align:left;align-items:start;min-height:112px}
.pfc-k .pf-lg{grid-row:1/3}
.pfc-k .nm{font-weight:650;font-size:14px;letter-spacing:-.01em;display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.pfc-k .ct{font-size:13px;color:var(--mut)}
.pfc-k .ds{grid-column:1/3;font-size:13px;color:var(--mut);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:6px}
.pfc-k .dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--line-2)}
.pfc-k .dot.on{background:var(--ok);box-shadow:0 0 0 3px var(--ok-pale)}.pfc-k .dot.assist{background:var(--acc);box-shadow:0 0 0 3px var(--acc-pale)}.pfc-k .dot.agr{background:var(--warn);box-shadow:0 0 0 3px var(--warn-pale)}
.pfc-cg{font:650 15px var(--f-display);letter-spacing:-.015em;display:flex;align-items:baseline;gap:8px;margin:10px 0 -2px}
.pfc-cg span{font:500 13px var(--f-text);color:var(--mut)}
.pfc-filter{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.pfc-cats{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}
.pfc-cats .tag{flex:none}
.pfc-doc{display:grid;grid-template-columns:270px minmax(0,1fr);min-height:420px}
.pfc-doc nav{border-right:1px solid var(--line);padding:8px;display:flex;flex-direction:column;gap:2px}
.pfc-ep{display:flex;flex-direction:column;gap:3px;padding:9px 10px;border-radius:var(--r-sm);text-align:left;min-width:0}
.pfc-ep:hover{background:var(--surface-2)}.pfc-ep[aria-current="true"]{background:var(--acc-pale)}
.pfc-ep .p{font:500 13px var(--f-mono);display:flex;gap:8px;align-items:center;min-width:0}
.pfc-ep .p span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfc-ep small{font-size:13px;color:var(--mut)}
.pfc-m{font:600 13px var(--f-mono);padding:2px 5px;border-radius:4px;background:var(--ok-pale);color:var(--ok);flex:none}
.pfc-m.POST{background:var(--acc-pale);color:var(--acc)}.pfc-m.SIG{background:var(--warn-pale);color:var(--warn)}
.pfc-dbody{padding:16px 18px 18px;display:flex;flex-direction:column;gap:12px;min-width:0}
.pfc-res{transition:opacity var(--t-3)}
.pfc-wl{display:grid;grid-template-columns:96px minmax(0,1fr) minmax(0,1.2fr) auto;gap:12px;align-items:center;padding:10px 16px;font-size:13px;cursor:pointer}
.pfc-wl:hover{background:var(--surface-2)}
.pfc-wl>*{text-align:left}.pfc-wl>:last-child{justify-self:end}
.pfc-wl+.pfc-wl{border-top:1px solid var(--line)}
.pfc-code{font:600 13px var(--f-mono);padding:2px 7px;border-radius:5px;background:var(--ok-pale);color:var(--ok)}
.pfc-code.e{background:var(--bad-pale);color:var(--bad)}
.pfc-ok{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;padding:26px 10px}
.pfc-ok .big{width:72px;height:72px;border-radius:22px;background:var(--acc-pale);display:grid;place-items:center;position:relative}
.pfc-ok .big .strass{position:absolute;right:-5px;top:-5px;width:16px;height:16px}
.pfc-ok .big svg.i{width:30px;height:30px;color:var(--acc);stroke-width:2.2}
@container main (max-width:1000px){.pfc-hero{grid-template-columns:minmax(0,1fr);padding:22px}.pfc-hero h2{font-size:28px}.pfc-tools{grid-template-columns:minmax(0,1fr)}.pfc-call{grid-template-columns:90px 130px minmax(0,1fr) max-content}.pfc-call .a{display:none}}
@container main (max-width:760px){
 .pfc-hero{padding:18px;gap:18px}.pfc-hero h2{font-size:25px}.pfc-hero p{font-size:14px}.pfc-demo{height:380px}
 .pfc-doc{grid-template-columns:minmax(0,1fr)}.pfc-doc nav{border-right:0;border-bottom:1px solid var(--line);flex-direction:row;overflow-x:auto;scrollbar-width:none}.pfc-ep{flex:none;max-width:230px}
 .pfc-call{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px}.pfc-call.h{display:none}.pfc-call .w1{grid-column:1;order:2;color:var(--mut)}.pfc-call .t1{order:1}.pfc-call .tm{order:3;grid-column:1/3;color:var(--mut)}.pfc-call .s1{grid-row:1;grid-column:2}.pfc-call .r1{order:4;grid-column:1/3}
 .pfc-wl{grid-template-columns:minmax(0,1fr) auto;gap:3px 10px}.pfc-wl .tm{order:3;color:var(--mut)}.pfc-wl .u{order:4;grid-column:1/3}
 .pfc-grid{grid-template-columns:minmax(0,1fr)}.pfc-k{min-height:0}
 .pfc-cl{grid-template-columns:auto minmax(0,1fr)}.pfc-cl .r{grid-column:1/3;display:flex;justify-content:flex-end}
}
`);

var CX={open:{'Le club':1,'Ajouts':1},tab:'mcp',cat:'Tous',st:'all',q:'',tf:'all',ep:0,lang:'curl',role:0};

/* ---------- Démonstration animée : une IA externe interroge l’écurie ---------- */
/* club réel : les réponses de la démonstration sont calculées sur les vraies données du club, sans nom inventé */
var DEMO=!D.me||(D.me.gerant==='s01'&&!(window.PL&&PL.personIds))||!!(window.PL&&PL.sandbox);
function gFirstC(){var id=D.me&&D.me.gerant,p=id&&(D.staffer(id)||D.person(id));return (p&&p.first)||(window.PL&&PL.user&&PL.user.first)||''}
function plL(n,s,p){return n+' '+(n>1?(p||s+'s'):s)}
function dueLeft(i){var L=D.facts&&D.facts.leaInvoice;return L&&i.id===L.id?L.left:+i.amount||0}
function scenariosL(){var club=D.club.name||'votre club',late=D.invoices.filter(function(i){return i.status==='en retard'}),by={};late.forEach(function(i){by[i.member]=(by[i.member]||0)+dueLeft(i)});
  var top=Object.keys(by).sort(function(a,b){return by[b]-by[a]}).slice(0,3),tot=sum(late,function(i){return dueLeft(i)}),RK=[['vacc','Vaccin',365],['farrier','Maréchal',49],['worm','Vermifuge',120]],due=[];
  D.horses.forEach(function(h){RK.forEach(function(k){if(!h[k[0]])return;var d=new Date(h[k[0]]+'T12:00:00');d.setDate(d.getDate()+k[2]);var n=F.days(D.iso(d));if(n<=21)due.push([h,k[1],n])})});due.sort(function(a,b){return a[2]-b[2]});
  var l5=D.lessons[0],nf=l5?(l5.riders||[]).length:0;
  return [
   {t:'Lire',steps:[{u:'Qui n’a pas payé sa pension ou son forfait ?'},{tool:'club',args:'{}',ms:88},{tool:'facturation_impayes',args:'{}',ms:212},
     {a:late.length?'<b>'+plL(Object.keys(by).length,'famille doit','familles doivent')+' '+F.eur(tot)+'</b> à '+esc(club)+'. Les plus gros retards :':'<b>Aucune facture en retard</b> à '+esc(club)+' aujourd’hui.'}].concat(late.length?[{card:top.map(function(k){return '<div class="r"><span>'+esc(D.name(k))+'</span><b class="num">'+F.eur(by[k])+'</b></div>'}).join('')},{a:'Voulez-vous que je prépare les relances ? Vous les validerez dans Stabl.'}]:[])},
   {t:'Croiser',steps:[{u:'Quels chevaux sont à vacciner, vermifuger ou ferrer d’ici trois semaines ?'},{tool:'soins_a_venir',args:'{"jours":21}',ms:164},
     {a:due.length?'<b>'+plL(due.length,'échéance')+'</b> dans les trois semaines :':'<b>Aucune échéance</b> de vaccin, de vermifuge ou de maréchal dans les trois semaines, d’après les dates saisies.'}].concat(due.length?[{card:due.slice(0,4).map(function(x){return '<div class="r"><span>'+esc(x[0].name)+(x[0].box?' ('+esc(x[0].box)+')':'')+'</span><span class="mut">'+x[1]+', '+(x[2]<0?(-x[2])+' j de retard':x[2]===0?'aujourd’hui':'dans '+x[2]+' j')+'</span></div>'}).join('')}]:[])},
   {t:'Ajouter',steps:[{u:'Note le vermifuge de '+(D.horses[0]?esc(D.horses[0].name):'mon cheval')+', fait ce matin.'},{tool:'chevaux',args:'{}',ms:97},{a:'J’ajoute au registre : vermifuge, fait aujourd’hui. Je confirme ?'},{u:'Oui'},{tool:'ajouter_soin',args:'{"type":"Vermifuge","confirme":true}',ms:240},{a:'C’est noté. L’assistant demande toujours votre accord avant un ajout, et rien n’est supprimé. Rien n’est modifié dans cette démonstration.'}]}]}
function scenarios(){if(!DEMO)return scenariosL();
  var by={},late=D.invoices.filter(function(i){return i.status==='en retard'});late.forEach(function(i){by[i.member]=(by[i.member]||0)+dueLeft(i)});
  var top=Object.keys(by).sort(function(a,b){return by[b]-by[a]}).slice(0,3),tot=sum(late,function(i){return dueLeft(i)});
  var l5=D.lessons.filter(function(x){return x.dow===2})[1],vac=D.care.filter(function(c){return c.kind==='Vaccin'&&F.days(c.date)>=0})[0]||{horse:''};
  return [
   {t:'Lire',steps:[{u:'Qui n’a pas payé sa pension ou son forfait de novembre ?'},{tool:'club',args:'{}',ms:88},{tool:'facturation_impayes',args:'{}',ms:212},
     {a:'<b>'+Object.keys(by).length+' familles doivent '+F.eur(tot)+'</b> aux Tilleuls. Les trois plus gros retards :'},
     {card:top.map(function(k){return '<div class="r"><span>'+D.name(k)+'</span><b class="num">'+F.eur(by[k])+'</b></div>'}).join('')},{a:'Voulez-vous le détail facture par facture ?'}]},
   {t:'Croiser',steps:[{u:'Quels chevaux sont à vacciner ou à ferrer d’ici trois semaines ?'},{tool:'soins_a_venir',args:'{"jours":21}',ms:164},{tool:'chevaux',args:'{"cheval":"'+D.horse(vac.horse).name.split(' ')[0]+'"}',ms:97},
     {a:'<b>'+D.horse(vac.horse).name+'</b> a son rappel de vaccin '+F.rel(vac.date)+' avec le Dr Leclerc. Deux ferrures sont en retard :'},
     {card:[['Lune d’Or (B12)','Maréchal, 9 j de retard'],['Ulysse de la Roche (B01)','Ferrure jeudi 9 h'],[D.horse(vac.horse).name+' ('+D.horse(vac.horse).box+')','Vaccin grippe et tétanos']].map(function(x){return '<div class="r"><span>'+x[0]+'</span><span class="mut">'+x[1]+'</span></div>'}).join('')}]},
   {t:'Ajouter',steps:[{u:'Note le vermifuge de Tornado, fait ce matin.'},{tool:'chevaux',args:'{"cheval":"Tornado"}',ms:97},{a:'J’ajoute au registre de <b>Tornado (B04)</b> : vermifuge, fait aujourd’hui. Je confirme ?'},{u:'Oui'},{tool:'ajouter_soin',args:'{"cheval":"h04","type":"Vermifuge","confirme":true}',ms:240},{a:'C’est noté dans le registre de Tornado. Rien n’est jamais supprimé par l’assistant.'}]}];
}
function demo(box){
  var SC=scenarios(),body=$('.pfc-db',box),tok=0,paused=false,cur=0,RM=P.RM;
  function wait(ms,my){return new Promise(function(res,rej){(function tick(){if(my!==tok||!box.isConnected)return rej(0);if(paused)return setTimeout(tick,160);setTimeout(function(){if(my!==tok||!box.isConnected)rej(0);else if(paused)tick();else res()},RM?0:ms)})()})}
  function add(cls,html){var d=document.createElement('div');d.className=cls;d.innerHTML=html||'';body.appendChild(d);body.scrollTop=body.scrollHeight;return d}
  function mark(){$$('.pfc-df .sc button',box).forEach(function(b,i){b.setAttribute('aria-current',i===cur)});$('.pfc-df [data-lbl]',box).textContent='Démonstration '+(cur+1)+' sur '+SC.length+' · '+SC[cur].t}
  async function play(i,loop){var my=++tok;cur=i;body.innerHTML='';mark();
    try{var S=SC[i].steps;await wait(350,my);
      for(var k=0;k<S.length;k++){var s=S[k];
        if(s.u){var u=add('pfc-du typing');for(var c=1;c<=s.u.length;c+=RM?s.u.length:2){u.textContent=s.u.slice(0,c);await wait(22,my)}u.textContent=s.u;u.classList.remove('typing');await wait(450,my)}
        else if(s.tool){var t=add('pfc-dt','<span class="spin"></span><b>stabl.'+s.tool+'</b><span class="arg">'+esc(s.args)+'</span><span class="ms"></span>');await wait(s.wait?500:520,my);
          if(s.wait){t.querySelector('.ms').textContent='accord demandé'}else{t.querySelector('.spin').outerHTML=ICON('check');t.querySelector('.ms').textContent=s.ms+' ms'}await wait(260,my)}
        else if(s.a){add('pfc-da',s.a);await wait(700,my)}
        else if(s.card){add('pfc-dc',s.card);await wait(900,my)}
        else if(s.confirm){var q=add('pfc-dq','<div class="h">'+ICON('shield')+'Stabl demande votre accord</div><div class="b2"><b>'+s.confirm.title+'</b>'+s.confirm.rows.map(function(r){return '<div class="hrow sp"><span class="mut">'+r[0]+'</span><span>'+r[1]+'</span></div>'}).join('')+'<div class="hrow" data-cf><span class="btn sm pri" style="pointer-events:none">Valider dans Stabl</span><span class="btn sm ghost" style="pointer-events:none">Refuser</span></div></div>');
          await wait(1500,my);q.querySelector('[data-cf]').innerHTML='<span class="chip ok dot lg">Validé par '+esc(DEMO?'Claire':gFirstC()||'vous')+' dans Stabl</span>';var pt=body.querySelectorAll('.pfc-dt');pt=pt[pt.length-1];if(pt){pt.querySelector('.spin').outerHTML=ICON('check');pt.querySelector('.ms').textContent='validé'}await wait(500,my)}
        body.scrollTop=body.scrollHeight}
      if(RM||loop===false)return;await wait(3600,my);play((i+1)%SC.length)}catch(e){}}
  on(box,'.pfc-df .sc button',function(b){paused=false;pp();play(+b.getAttribute('data-sc'))});
  function pp(){var b=$('[data-pp]',box);b.innerHTML=ICON(paused?'play':'pause','sm');b.title=paused?'Reprendre la démonstration':'Mettre en pause'}
  $('[data-pp]',box).onclick=function(){paused=!paused;pp()};
  play(0);return {play:play}}

/* ---------- Feuilles ---------- */
function connectSheet(who){
  var N={claude:['Claude','Cl','var(--c4)',['Dans Claude, ouvrez Réglages puis Connecteurs, et choisissez « Ajouter un connecteur personnalisé ».','Collez l’adresse du serveur.','Cliquez sur Se connecter : Stabl s’ouvre, vous acceptez, c’est relié.']],
         chatgpt:['ChatGPT','GP','var(--c7)',['Dans ChatGPT, ouvrez Réglages puis Applications et connecteurs, et créez un connecteur.','Collez l’adresse du serveur.','Cliquez sur Se connecter : Stabl s’ouvre, vous acceptez, c’est relié.']],
         cle:['une clé d’API','pk','var(--c5)',['Créez une clé d’API dans Réglages, avec le droit lecture (et écriture pour les ajouts).','Dans votre outil, ajoutez un serveur MCP distant avec cette adresse.','Envoyez la clé dans l’en-tête Authorization : Bearer pk_live_…']]}[who]||null;
  if(!N)N=['Claude','Cl','var(--c4)',[]];
  P.sheet({title:who==='cle'?'Relier un outil avec une clé d’API':'Connecter '+N[0],icon:'mcp',body:function(b){
    b.innerHTML='<div class="stack" style="--g:16px"><div class="hrow" style="--g:12px">'+lg(N[1],N[2],'lg')+'<div class="hrow" style="--g:6px;color:var(--mut-2)">'+ICON('swap')+'</div><span class="pf-lg lg" style="--c:var(--ink);background:var(--navy);box-shadow:none">'+LOGO(24,'var(--navy-ink)','var(--strass)')+'</span><div class="grow"><div class="b">'+(who==='cle'?'Votre outil':N[0])+' et '+esc(D.club.name)+'</div><div class="s mut">Trois étapes, environ une minute</div></div></div>'+
      '<div class="stack" style="--g:10px">'+N[3].map(function(s,i){return '<div class="hrow" style="align-items:flex-start;--g:12px"><span class="pf-step'+(i===0?' on':'')+'" data-st="'+i+'">'+(i+1)+'</span><div class="grow s" style="font-size:14px;padding-top:3px">'+s+(i===1?'<div class="pf-code" style="margin-top:8px"><div class="pf-ct"><span>Adresse du serveur MCP</span><button class="btn ghost sm" data-cp>'+ICON('copy','sm')+'Copier</button></div><pre>'+MCP_URL+'</pre></div>':'')+'</div></div>'}).join('')+'</div>'+
      (who==='cle'?pre('{\n  "mcpServers": {\n    "stabl": {\n      "type": "http",\n      "url": "'+MCP_URL+'",\n      "headers": { "Authorization": "Bearer pk_live_…" }\n    }\n  }\n}',{title:'Configuration type'}):
      '<div><div class="b s" style="margin-bottom:8px">Ce que vous accordez</div><div class="card flat list"><div class="li"><span class="chip ok">'+ICON('check','sm')+'Toujours</span><div class="grow"><div class="t">Lecture</div><div class="s">L’assistant lit l’écurie avec vos droits, jamais plus.</div></div></div><label class="li pf-tap" style="cursor:pointer">'+U.chk(false,'sc1')+'<div class="grow"><div class="t">Permettre aussi les ajouts</div><div class="s">Ajouter un soin, réserver une place, cocher une tâche. L’assistant vous demande votre accord à chaque fois, et rien n’est supprimé.</div></div></label></div><div class="xs mut" style="margin-top:8px">Cette case est aussi proposée sur la page de connexion de Stabl. Vous pouvez couper l’accès à tout moment.</div></div>')+'</div>'},
   foot:'<button class="btn" data-c>Plus tard</button><button class="btn pri" data-go2>'+ICON(who==='cle'?'key':'shield','sm')+(who==='cle'?'Créer une clé d’API':'Autoriser '+N[0])+'</button>'});
  var sh=sheet();sh.querySelector('[data-cp]').onclick=function(){clip(MCP_URL,'Adresse du serveur MCP copiée');sh.querySelector('[data-st="0"]').className='pf-step ok';sh.querySelector('[data-st="0"]').innerHTML=ICON('check');sh.querySelector('[data-st="1"]').classList.add('on')};
  sh.querySelector('[data-c]').onclick=function(){sh.close()};
  if(who==='cle'){sh.querySelector('[data-go2]').onclick=function(){sh.close();if(P.mods['lv-cles'])P.go('lv-cles');else{CX.tab='api';P.go('connecteurs',{tab:'api'})}};return}
  sh.querySelector('[data-go2]').onclick=function(){var btn=this;btn.disabled=true;btn.innerHTML='Autorisation en cours';var w=sh.querySelector('#sc1').getAttribute('aria-checked')==='true',sc=w?[0,1]:[0];
    var i=0;(function step(){if(!sh.isConnected)return;if(i<3){var s=sh.querySelector('[data-st="'+i+'"]');s.className='pf-step ok';s.innerHTML=ICON('check');i++;setTimeout(step,P.RM?0:380);return}
      D.mcpClients=D.mcpClients.filter(function(c){return !(c.n===N[0]&&c.user==='s01')});D.mcpClients.unshift({id:'mc'+Date.now(),n:N[0],l:N[1],c:N[2],user:'s01',sc:sc,last:'à l’instant',calls:0,since:'aujourd’hui',fresh:true});
      sh.querySelector('.sb').innerHTML='<div class="pfc-ok pop"><div class="big">'+ICON('check')+'<span class="strass"></span></div><h3 style="font-size:20px">'+N[0]+' est relié à '+esc(D.club.short||D.club.name)+'</h3><p class="s mut" style="max-width:38ch">Il lit l’écurie avec vos droits'+(w?' et peut faire des ajouts, toujours après votre accord':'')+'. Essayez de lui demander :</p><div class="pfa-quote" style="text-align:left">« Qui n’a pas payé sa pension de novembre, et depuis quand ? »</div></div>';
      sh.querySelector('.sf').innerHTML='<button class="btn pri" data-end>Voir les assistants connectés</button>';sh.querySelector('[data-end]').onclick=function(){sh.close();P.rerender()}})()};
}
function toolSheet(t){
  var call='POST '+MCP_URL+'\nAuthorization: Bearer …\nContent-Type: application/json\n\n{\n  "jsonrpc": "2.0",\n  "id": 7,\n  "method": "tools/call",\n  "params": {\n    "name": "'+t.n+'",\n    "arguments": '+t.args+'\n  }\n}';
  var res='{\n  "jsonrpc": "2.0",\n  "id": 7,\n  "result": {\n    "structuredContent": {\n      "donnees_du": "2026-11-17T09:41:00+01:00",\n      '+(t.w?'"fait": true,\n      "message": "'+(t.n==='ajouter_soin'?'Soin ajouté au registre de Tornado':t.n==='reserver_place'?'Zoé Laurent est inscrite':'Tâche cochée')+'"':'"resultats": […]')+'\n    }\n  }\n}';
  P.sheet({title:t.n,icon:TIC[t.dom],wide:true,body:'<div class="stack" style="--g:14px"><p style="font-size:15px">'+t.d+'</p><dl class="pf-kv"><dt>Famille</dt><dd>'+t.dom+'</dd><dt>Type</dt><dd>'+(t.w?'Ajout dans Stabl':'Lecture seule')+'</dd><dt>Qui peut l’utiliser</dt><dd>'+t.roles+'</dd><dt>Droit requis</dt><dd class="pf-mono">'+(t.w?'ecriture':'lecture')+'</dd><dt>Confirmation</dt><dd>'+(t.w?'L’assistant demande votre accord, puis appelle l’outil avec confirme: true':'Aucune, l’outil ne modifie rien')+'</dd></dl>'+pre(call,{title:'Appel'})+pre(res,{title:'Réponse'})+
    (t.w?'<div class="note">'+ICON('shield','sm')+'<span>Disponible seulement si « Permettre aussi les ajouts » est coché. Rien n’est jamais supprimé, et chaque ajout est inscrit au journal.</span></div>':'<div class="note">'+ICON('clock','sm')+'<span>Chaque réponse porte donnees_du : l’assistant sait de quand datent les données.</span></div>')+'</div>',
   foot:'<button class="btn pri" data-c>Fermer</button>'});
  var sh=sheet();X.bindCopy(sh);sh.querySelector('[data-c]').onclick=function(){sh.close()};
}
function connSheet(k){
  var s=kst(k),st=STL[s],dir=DIRL[k.dir],ffe=k.cat==='Fédéral et public'&&/FFE/.test(k.n),rep=k.cat==='Reprise de données',live=s==='on'&&!k.ic&&k.n==='Stripe';
  var body='<div class="stack" style="--g:16px"><div class="hrow" style="--g:14px">'+klogo(k,'lg')+'<div class="grow"><div class="b" style="font-size:16px">'+k.n+'</div><div class="s mut">'+k.cat+'</div></div>'+(s==='soon'?P.soon('Pas encore disponible'):U.chip(st[0],st[1],true))+'</div><p style="font-size:14.5px;line-height:1.5">'+k.d+'</p>'+
   (s==='agr'?'<div class="note warn">'+ICON('info','sm')+'<span>La FFE ne propose pas d’accès public à ses services. La prise de licence depuis un logiciel est réservée aux solutions agréées. Stabl prépare sa demande d’agrément : nous n’annonçons pas de date. En attendant, Stabl prépare la liste et vous la saisissez sur FFE Club SIF.</span></div>':'')+
   (s==='assist'&&ffe?'<div class="note">'+ICON('info','sm')+'<span>Il n’existe pas de connexion directe avec la FFE. Vous exportez le fichier depuis votre espace club, Stabl le lit. Dans l’autre sens, Stabl prépare la liste et vous la saisissez côté FFE.</span></div>':'')+
   (s==='soon'?P.soonBox('Pas encore disponible','Cette liaison n’existe pas encore dans Stabl. Elle est montrée pour que vous puissiez nous dire si elle vous serait utile : les demandes des clubs décident de l’ordre.'):'')+
   (s==='dem'?'<div class="note">'+ICON('chat','sm')+'<span>Pas de liaison toute prête. Dites-nous ce dont vous avez besoin : l’équipe Stabl regarde avec vous ce qui est possible, souvent par un fichier.</span></div>':'')+
   '<div><div class="b s" style="margin-bottom:8px">Ce qui circule</div><div class="card flat list">'+k.sync.map(function(x){return '<div class="li">'+ICON(dir[1],'sm')+'<div class="grow t" style="font-weight:500">'+x+'</div><span class="xs mut">'+dir[0]+'</span></div>'}).join('')+'</div></div>'+
   (s==='on'?'<dl class="pf-kv"><dt>État</dt><dd>En service, sans erreur</dd><dt>Activé par</dt><dd>Claire Dumont</dd><dt>Compte</dt><dd>'+D.club.name+'</dd></dl>'+(live?'<div class="card flat list"><div class="li"><div class="grow"><div class="t">M’alerter en cas d’erreur</div><div class="s">Par e-mail à la gérante</div></div>'+U.tog(true)+'</div></div>':''):'')+'</div>';
  var foot=s==='on'?'<button class="btn danger" data-off>Désactiver</button><span class="grow"></span><button class="btn pri" data-c>Fermer</button>'
   :s==='agr'?'<button class="btn" data-alt>Utiliser les fichiers FFE</button><button class="btn pri" data-warn>'+ICON('bell','sm')+'Me prévenir par e-mail</button>'
   :s==='assist'?'<button class="btn" data-c>Fermer</button><button class="btn pri" data-imp>'+ICON('upload','sm')+(rep?'Reprendre mes données':'Importer un fichier')+'</button>'
   :s==='soon'?'<button class="btn" data-c>Fermer</button><button class="btn pri" data-want>'+ICON('bell','sm')+'Ça m’intéresse</button>'
   :s==='dem'?'<button class="btn" data-c>Fermer</button><button class="btn pri" data-want>'+ICON('send','sm')+'Demander à l’équipe Stabl</button>'
   :'<button class="btn" data-c>Fermer</button><button class="btn pri" data-on>'+ICON('plug','sm')+'Activer '+k.n+'</button>';
  P.sheet({title:k.n,icon:'plug',body:body,foot:foot});var sh=sheet(),q=function(x){return sh.querySelector(x)};
  if(q('[data-c]'))q('[data-c]').onclick=function(){sh.close()};
  if(q('[data-off]'))q('[data-off]').onclick=function(){k.st='off';sh.close();P.rerender();P.toast(k.n+' est désactivé',{undo:function(){k.st='on';P.rerender()}})};
  if(q('[data-on]'))q('[data-on]').onclick=function(){if(k.ic==='bell'&&P.real()&&window.PL&&PL.push){sh.close();PL.push.sheet();return}var b=this;b.disabled=true;b.innerHTML='Activation de '+k.n;setTimeout(function(){k.st='on';if(sh.isConnected)sh.close();P.rerender();P.toast(k.n+' est activé')},P.RM?0:900)};
  if(q('[data-imp]'))q('[data-imp]').onclick=function(){sh.close();P.go('import',{src:k.id})};
  if(q('[data-want]'))q('[data-want]').onclick=function(){sh.close();P.toast(s==='dem'?'Demande envoyée à l’équipe Stabl : « '+k.n+' »':'Noté : nous vous écrirons quand « '+k.n+' » sera prêt',{icon:'send'})};
  if(q('[data-alt]'))q('[data-alt]').onclick=function(){sh.close();connSheet(D.connectors.find(function(x){return x.n==='FFE, fichiers'}))};
  if(q('[data-warn]'))q('[data-warn]').onclick=function(){sh.close();P.toast('Vous serez prévenue par e-mail dès que la FFE aura répondu',{icon:'mail'})};
}
var KSC=[['import','Envoyer des adhérents, chevaux, forfaits et factures à Stabl'],['lecture','Lire les données du club par programme',1]];
function keySheet(){
  P.sheet({title:'Créer une clé API',icon:'key',body:'<div class="stack" style="--g:14px"><label class="field"><span>Nom de la clé</span><input class="in" data-n value="Reprise depuis mon ancien logiciel"></label>'+
    
    '<div class="field"><span>Portée : ce que la clé a le droit de faire</span><div class="card flat list">'+KSC.map(function(s,i){return '<div class="li">'+(s[2]?'<span>'+P.soon('Pas encore disponible')+'</span>':U.chk(true,'ks'+i))+'<div class="grow"><div class="pf-mono">'+s[0]+'</div><div class="s">'+s[1]+'</div></div></div>'}).join('')+'</div></div>'+
    '<label class="field"><span>Expiration</span><select class="in" data-exp><option>Dans 90 jours</option><option>Dans 1 an</option><option>Sans expiration</option></select></label><div data-out></div></div>',
   foot:'<button class="btn" data-c>Annuler</button><button class="btn pri" data-mk>'+ICON('key','sm')+'Créer la clé</button>'});
  var sh=sheet();sh.querySelector('[data-c]').onclick=function(){sh.close()};
  sh.querySelector('[data-mk]').onclick=function(){var env='live',sc=['import'];
    if(!sc.length){P.toast('Choisissez au moins un droit pour cette clé',{icon:'alert'});return}
    var key='pk_'+env+'_Tq4n8ZrL2vXc7HyB9mKd3WfA',name=sh.querySelector('[data-n]').value||'Nouvelle clé';
    D.apiKeys.unshift({id:'k'+Date.now(),n:name,pre:key.slice(0,12),sc:sc,made:'aujourd’hui',last:'jamais utilisée',exp:sh.querySelector('[data-exp]').value==='Sans expiration'?'Sans expiration':'Expire '+sh.querySelector('[data-exp]').value.toLowerCase(),st:'on',calls:0,fresh:true});
    sh.querySelector('.sb').innerHTML='<div class="stack pop" style="--g:14px"><div class="note ok">'+ICON('checkc','sm')+'<span><b>Clé créée.</b> Copiez-la maintenant : pour votre sécurité, elle ne sera plus jamais affichée en entier.</span></div>'+pre(key,{title:name})+'<dl class="pf-kv"><dt>Portée</dt><dd class="pf-mono">'+sc.join(', ')+'</dd><dt>Limite</dt><dd>600 appels par minute</dd></dl>'+pre('curl -X POST '+API_URL+'/import/jobs \\\n  -H "Authorization: Bearer '+key+'"',{title:'Premier appel'})+'</div>';X.bindCopy(sh);
    sh.querySelector('.sf').innerHTML='<button class="btn pri" data-end>J’ai copié la clé</button>';sh.querySelector('[data-end]').onclick=function(){sh.close();P.rerender()}};
}
function hookSheet(w){
  var nw=!w;w=w||{n:'',url:'https://',ev:['facture.payee'],on:true};
  P.sheet({title:nw?'Ajouter un webhook':w.n,icon:'webhook',body:'<div class="stack" style="--g:14px"><label class="field"><span>Nom</span><input class="in" data-n value="'+esc(w.n||'Mon outil')+'"></label><label class="field"><span>Adresse qui reçoit les événements</span><input class="in pf-mono" data-u value="'+esc(nw?'https://exemple.fr/webhooks/stabl':w.url)+'"></label>'+
    '<div class="field"><span>Événements envoyés</span><div class="hrow wrap" style="--g:6px">'+EVENTS.map(function(e){return '<button class="tag pf-mono" aria-pressed="'+(w.ev.indexOf(e)>=0)+'" data-ev="'+e+'">'+e+'</button>'}).join('')+'</div></div>'+
    pre('whsec_9fK2mQ7xT4bV8nLc1Zr6',{title:'Secret de signature (HMAC SHA-256)'})+'<div class="xs mut">Chaque envoi est signé et horodaté. En cas d’échec, Stabl réessaie pendant 72 heures avec des délais croissants.</div></div>',
   foot:(nw?'':'<button class="btn danger" data-del>Supprimer</button>')+'<button class="btn" data-test>'+ICON('send','sm')+'Envoyer un test</button><button class="btn pri" data-save>'+(nw?'Ajouter le webhook':'Enregistrer')+'</button>'});
  var sh=sheet();X.bindCopy(sh);
  sh.querySelector('[data-test]').onclick=function(){D.webhookLog.unshift({t:'9 h 41',ev:'test.ping',w:w.id||'w1',code:200,ms:120,tr:1,id:'evt_test_'+String(Date.now()).slice(-6),fresh:true});P.toast('Événement de test reçu : 200 en 120 ms')};
  sh.querySelector('[data-save]').onclick=function(){w.n=sh.querySelector('[data-n]').value;w.url=sh.querySelector('[data-u]').value;w.ev=$$('[data-ev][aria-pressed="true"]',sh).map(function(b){return b.getAttribute('data-ev')});if(nw){w.id='w'+Date.now();w.ok=100;w.last='jamais';D.webhooks.unshift(w)}sh.close();P.rerender();P.toast(nw?'Webhook ajouté':'Webhook enregistré')};
  if(!nw)sh.querySelector('[data-del]').onclick=function(){var i=D.webhooks.indexOf(w);D.webhooks.splice(i,1);sh.close();P.rerender();P.toast('Webhook supprimé',{undo:function(){D.webhooks.splice(i,0,w);P.rerender()}})};
}
function logSheet(l){var w=D.webhooks.find(function(x){return x.id===l.w})||D.webhooks[0],inv=D.invoices[3];
  P.sheet({title:l.ev,icon:'webhook',wide:true,body:'<div class="stack" style="--g:14px"><div class="hrow wrap" style="--g:8px"><span class="pfc-code'+(l.code>=400?' e':'')+'">'+l.code+'</span><span class="chip">'+l.ms+' ms</span><span class="chip">'+l.tr+(l.tr>1?' essais':' essai')+'</span>'+(l.next?'<span class="chip warn dot">'+l.next+'</span>':'')+'</div>'+
    pre('POST '+w.url+'\nContent-Type: application/json\nStabl-Signature: t=1795077540,v1=5f2a9c0e7b…d41\nStabl-Event-Id: '+l.id,{title:'Requête envoyée'})+
    pre(JSON.stringify({id:l.id,type:l.ev,cree_le:'2026-11-17T09:29:02+01:00',ecurie:'ecu_tilleuls',donnees:{facture:inv.id,client:inv.member,montant_centimes:inv.amount*100,montant:F.eur(inv.amount),mode:'prelevement_sepa'}},null,2),{title:'Contenu'})+
    (l.code>=400?'<div class="note bad">'+ICON('alert','sm')+'<span>Le serveur du site web a répondu « 500 Internal Server Error » après 3 secondes. Stabl réessaiera automatiquement.</span></div>':'')+'</div>',
   foot:'<button class="btn" data-c>Fermer</button><button class="btn pri" data-re>'+ICON('refresh','sm')+'Rejouer cet envoi</button>'});
  var sh=sheet();X.bindCopy(sh);sh.querySelector('[data-c]').onclick=function(){sh.close()};sh.querySelector('[data-re]').onclick=function(){l.code=200;l.ms=212;l.tr++;l.next=null;sh.close();P.rerender();P.toast('Envoi rejoué : 200 en 212 ms')};
}

/* ---------- Documentation intégrée ---------- */
function endpoints(){
  var ms=D.members.slice(0,2);
  return [
   {m:'POST',p:'/import/jobs',t:'Ouvrir un import',d:'Un import regroupe tout ce que vous envoyez. Avec dry_run, Stabl simule sans rien écrire et vous rend le rapport.',body:{source:'kavalog',dry_run:true},code:201,res:{job_id:'imp_4Hq2mX',statut:'ouvert'}},
   {m:'POST',p:'/import/jobs/{id}/items',t:'Envoyer des fiches',d:'Jusqu’à 500 fiches par appel, autant d’appels que nécessaire. Chaque fiche garde l’identifiant de votre ancien logiciel : renvoyer la même fiche la met à jour, sans doublon.',path:'/import/jobs/imp_4Hq2mX/items',
    body:{coll:'members',items:ms.map(function(m,i){return {external_id:'K-'+(1234+i),data:{first:m.first,last:m.last,galop:m.galop,lic:m.lic}}})},res:{recus:2,total:2}},
   {m:'POST',p:'/import/jobs/{id}/commit',t:'Appliquer l’import',d:'Crée ou met à jour les fiches. La réponse donne le compte par type de fiche, les doublons repérés et les champs manquants.',path:'/import/jobs/imp_4Hq2mX/commit',body:{},
    res:{statut:'termine',crees:{members:146,horses:38},mis_a_jour:{members:2},avertissements:[{coll:'members',external_id:'K-1301',message:'Adresse e-mail en double avec K-1188'}]}},
   {m:'GET',p:'/import/jobs/{id}',t:'Suivre un import',d:'État et rapport complet d’un import.',path:'/import/jobs/imp_4Hq2mX',res:{job_id:'imp_4Hq2mX',source:'kavalog',statut:'termine',objets:186}},
   {m:'POST',p:'/import/jobs/{id}/rollback',t:'Annuler un import',d:'Retire tout ce que cet import a créé. Le reste de votre club ne bouge pas.',path:'/import/jobs/imp_4Hq2mX/rollback',body:{},res:{statut:'annule',retires:184}},
   {m:'POST',p:'/import/csv',t:'Importer un fichier',d:'Un fichier CSV ou Excel exporté d’un autre logiciel : Stabl reconnaît les colonnes (nom, galop, n° de licence, SIRE…).',body:{fichier:'adherents.csv'},res:{coll:'members',lignes:148,colonnes_reconnues:9}}];
}
function reqCode(e,lang){
  var url=API_URL+(e.path||e.p)+(e.q||''),key='pk_live_7Fq2…',b=e.body?JSON.stringify(e.body,null,2):null;
  if(e.sig)return lang==='py'?'import hmac, hashlib\n\ndef verifier(corps, entete, secret):\n    t, v1 = [p.split("=")[1] for p in entete.split(",")]\n    attendu = hmac.new(secret.encode(), f"{t}.{corps}".encode(), hashlib.sha256).hexdigest()\n    return hmac.compare_digest(attendu, v1)':lang==='js'?'import { createHmac, timingSafeEqual } from "node:crypto";\n\nfunction verifier(corps, entete, secret) {\n  const [t, v1] = entete.split(",").map((p) => p.split("=")[1]);\n  const attendu = createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex");\n  return timingSafeEqual(Buffer.from(attendu), Buffer.from(v1));\n}':'# En-tête reçu avec chaque envoi\nStabl-Signature: t=1795077540,v1=5f2a9c0e7b…d41\n\n# Signature attendue\nHMAC_SHA256(secret, "1795077540." + corps_de_la_requete)';
  if(lang==='js')return 'const reponse = await fetch("'+url+'", {\n'+(e.m==='POST'?'  method: "POST",\n':'')+'  headers: {\n    Authorization: "Bearer '+key+'",'+(e.idem?'\n    "Idempotency-Key": "ins-m044-l23",':'')+(b?'\n    "Content-Type": "application/json",':'')+'\n  },'+(b?'\n  body: JSON.stringify('+b.replace(/\n/g,'\n  ')+'),':'')+'\n});\nconst donnees = await reponse.json();';
  if(lang==='py')return 'import requests\n\nreponse = requests.'+e.m.toLowerCase()+'(\n    "'+url+'",\n    headers={"Authorization": "Bearer '+key+'"'+(e.idem?', "Idempotency-Key": "ins-m044-l23"':'')+'},'+(b?'\n    json='+b.replace(/\n/g,'\n    ').replace(/true/g,'True')+',':'')+'\n)\ndonnees = reponse.json()';
  return 'curl '+(e.m==='POST'?'-X POST ':'')+'"'+url+'" \\\n  -H "Authorization: Bearer '+key+'"'+(e.idem?' \\\n  -H "Idempotency-Key: ins-m044-l23"':'')+(b?' \\\n  -H "Content-Type: application/json" \\\n  -d \''+b.replace(/\n\s*/g,' ')+'\'':'')}

/* ---------- Onglets ---------- */
function tabMCP(ctx){
  var TL=TOOLS.filter(function(t){return CX.tf==='all'||(CX.tf==='E'?t.w:!t.w)}),nW=TOOLS.filter(function(t){return t.w}).length;
  var h='<div class="stack'+(X.q?'':' rise')+'" style="--g:14px">'+
   '<div class="card navy pfc-hero"><div class="pfc-hl"><div class="hrow" style="--g:8px"><span class="eyebrow" style="color:color-mix(in srgb,var(--navy-ink) 72%,transparent)">Serveur MCP Stabl</span></div>'+
     '<h2>Votre écurie, dans Claude ou ChatGPT</h2><p>Ajoutez cette adresse comme connecteur, puis connectez-vous avec votre compte Stabl : un clic suffit. L’assistant lit vos chevaux, vos reprises et vos impayés avec vos droits. Il n’ajoute rien sans votre accord.</p>'+
     '<div class="pfc-url"><code>'+MCP_URL+'</code><button class="btn sm pfc-nb" data-cpurl>'+ICON('copy','sm')+'Copier</button></div>'+
     '<div class="hrow wrap" style="--g:8px"><button class="btn pri" data-con="claude" data-do="connect">'+ICON('plug','sm')+'Connecter à Claude</button><button class="btn pfc-nb" data-con="chatgpt">ChatGPT</button><button class="btn pfc-nb" data-con="cle">'+ICON('key','sm')+'Clé d’API</button></div>'+
     '<div class="pfc-pts"><span>'+ICON('shield')+'Lecture seule par défaut</span><span>'+ICON('check')+'Accord demandé avant chaque ajout</span><span>'+ICON('lock')+'Rien n’est jamais supprimé</span></div></div>'+
    '<div class="pfc-demo" data-demo><div class="pfc-dh"><span class="dots"><i></i><i></i><i></i></span><b class="grow ellip">Claude</b><span class="chip ok dot">Stabl connecté</span><button class="btn ghost icon sm" data-pp title="Mettre en pause">'+ICON('pause','sm')+'</button></div><div class="pfc-db"></div><div class="pfc-df"><span data-lbl>Démonstration</span><span class="sc">'+[0,1,2].map(function(i){return '<button data-sc="'+i+'" title="Scénario '+(i+1)+'"><i></i></button>'}).join('')+'</span></div></div></div>';

  h+='<div class="g3"><div class="card span2" style="display:flex;flex-direction:column"><div class="ch" style="padding-bottom:6px"><div><h3>Assistants connectés</h3><div class="xs mut" style="margin-top:2px">Chacun agit au nom d’une personne, avec ses droits dans Stabl</div></div><span class="chip">'+D.mcpClients.length+'</span></div>'+
    D.mcpClients.map(function(c,i){var p=D.person(c.user),w=c.sc.indexOf(1)>=0;return '<div class="pfc-cl'+(c.fresh?' pop':'')+'">'+lg(c.l,c.c)+'<div style="min-width:0"><div class="b" style="font-size:15px">'+c.n+' <span class="mut" style="font-weight:500">pour '+p.first+' '+p.last+'</span></div><div class="xs mut">'+(w?'Lecture et ajouts':'Lecture seule')+' · '+c.calls+' appels depuis le '+c.since+'</div></div><div class="r hrow" style="--g:8px"><span class="xs mut hide-s">'+c.last+'</span><button class="btn sm" data-scopes="'+i+'">Droits</button><button class="btn sm danger" data-cut="'+i+'">Couper</button></div></div>'}).join('')+
    (D.mcpClients.length?'':'<div class="cb">'+U.empty('mcp','Aucun assistant relié','Connectez Claude ou ChatGPT en une minute.')+'</div>')+
    '<div style="flex:1"></div><div class="pfc-how">'+[['copy','Copiez l’adresse du serveur'],['plug','Ajoutez-la comme connecteur dans Claude ou ChatGPT'],['shield','Connectez-vous à Stabl et acceptez']].map(function(x,i){return '<div><span class="n">'+(i+1)+'</span>'+ICON(x[0],'sm')+'<span>'+x[1]+'</span></div>'}).join('')+'</div><button class="pfc-add" data-con="chatgpt"><span class="ico sm">'+ICON('plus','sm')+'</span><span class="grow"><b>Relier un autre assistant</b><small>Claude et ChatGPT sont pris en charge. Pour un autre outil, utilisez une clé d’API.</small></span>'+ICON('arrow','sm')+'</button></div>'+
   '<div class="card"><div class="ch" style="padding-bottom:4px"><h3>Garde-fous</h3>'+ICON('shield')+'</div><div class="list">'+
    '<div class="li"><div class="grow"><div class="t">Lecture seule par défaut</div><div class="s">Ajouts seulement si la case est cochée</div></div><span class="chip ok">'+ICON('lock','sm')+'Toujours</span></div>'+
    '<div class="li"><div class="grow"><div class="t">Accord avant chaque ajout</div><div class="s">L’assistant demande « Je confirme ? »</div></div><span class="chip ok">'+ICON('lock','sm')+'Toujours</span></div>'+
    '<div class="li"><div class="grow"><div class="t">60 appels par minute</div><div class="s">Par assistant relié</div></div><span class="chip">Limite</span></div>'+
    '<div class="li"><div class="grow"><div class="t">Journal gardé 90 jours</div><div class="s">Qui, quel outil, quel résultat</div></div><span class="chip">90 j</span></div></div>'+
    '<div class="cb" style="padding-top:8px"><div class="xs mut" style="margin-bottom:6px">Jamais possible par un assistant</div><div class="hrow wrap" style="--g:5px">'+['Supprimer','Payer ou rembourser','Voir un IBAN','Changer les accès','Ouvrir les caméras','Lire un certificat médical'].map(function(x){return '<span class="chip line">'+x+'</span>'}).join('')+'</div></div></div></div>';

  h+='<div class="card"><div class="ch" style="padding-bottom:12px;flex-wrap:wrap"><div><h3>Les 18 outils de l’assistant</h3><div class="xs mut" style="margin-top:2px">'+(TOOLS.length-nW)+' en lecture, '+nW+' ajouts (seulement si « Permettre aussi les ajouts » est coché). Un employé ne voit pas les outils réservés au gérant.</div></div>'+U.seg([['all','Tous'],['L','Lecture'],['E','Ajouts']],CX.tf,'data-tf')+'</div>'+
   TDOM.map(function(d){var l=TL.filter(function(t){return t.dom===d});if(!l.length)return '';var op=CX.open[d]||CX.tf!=='all';return '<button class="pfc-dom" data-dom="'+d+'" aria-expanded="'+!!op+'">'+ICON(TIC[d],'sm')+'<b class="s">'+d+'</b><span class="xs mut">'+l.length+' outil'+(l.length>1?'s':'')+'</span>'+ICON('down','sm')+'</button><div class="pfc-tools"'+(op?'':' hidden')+'>'+l.map(function(t){return '<div class="pfc-tool" data-tool="'+t.n+'"><div class="nm"><span class="ellip">'+t.n+'</span><span class="pfc-le'+(t.w?' w':'')+'">'+(t.w?'Ajout':'Lecture')+'</span>'+(t.mgr?'<span class="pfc-le d">Gérant</span>':'')+'</div><div class="tg">'+ICON('right','sm')+'</div><div class="ds">'+t.d+'</div></div>'}).join('')+'</div>'}).join('')+'</div>';

  /* qui peut relier un assistant */
  h+='<div class="g3"><div class="card span2"><div class="ch" style="padding-bottom:10px"><div><h3>Qui peut relier un assistant</h3><div class="xs mut" style="margin-top:2px">Les droits suivent le rôle de la personne dans Stabl</div></div></div><div class="list">'+
   MROLES.map(function(r){return '<div class="li">'+(r[1]?'<span class="av sq sm" style="--c:var(--ok-pale);color:var(--ok)">'+ICON('check','sm')+'</span>':'<span class="av sq sm" style="--c:var(--surface-2);color:var(--mut)">'+ICON('x','sm')+'</span>')+'<div class="grow"><div class="t">'+r[0]+'</div><div class="s">'+r[2]+(r[1]?' · ajouts : '+r[3].toLowerCase():'')+'</div></div></div>'}).join('')+'</div></div>';
  h+='<div class="card"><div class="ch"><h3>Bon à savoir</h3></div><div class="cb stack" style="--g:10px"><div class="s" style="line-height:1.5">Chaque réponse porte <span class="pf-mono">donnees_du</span> : l’assistant sait de quand datent les données.</div><div class="s" style="line-height:1.5">Sans OAuth, une clé d’API du club (<span class="pf-mono">pk_live_…</span>) suffit : droit lecture, et écriture pour les ajouts.</div><div class="hr"></div><div><div class="xs mut" style="margin-bottom:6px">Questions à essayer</div><div class="hrow wrap" style="--g:6px">'+['Fais le point du jour','Quels soins cette semaine ?','Qui n’a pas payé ?',(P.feat&&!P.feat('reprises'))?'Quels boxes sont libres ?':'Où reste-t-il de la place mercredi ?'].map(function(p){return '<button class="tag" style="white-space:normal;text-align:left;line-height:1.3;padding:8px 14px;max-width:100%" data-prompt="'+esc(p)+'">'+p+'</button>'}).join('')+'</div></div></div></div></div>';

  /* journal des appels */
  var ST={ok:['Lecture',''],conf:['Ajouté','ok'],no:['Refusé','bad']};
  h+='<div class="card"><div class="ch" style="padding-bottom:10px"><div><h3>Journal des appels</h3><div class="xs mut" style="margin-top:2px">Gardé 90 jours : qui, quel assistant, quel outil, quel résultat</div></div><button class="btn sm" data-go="assistant" data-p-tab="journal">Journal complet'+ICON('arrow','sm')+'</button></div><div class="pfc-call h"><span>Heure</span><span>Assistant</span><span>Outil et arguments</span><span>Résultat</span><span></span></div>'+
   D.mcpCalls.map(function(c){var p=D.person(c.who),s=ST[c.st];return '<div class="pfc-call"><span class="tm num">'+c.t+'</span><span class="w1 ellip"><b>'+c.cl+'</b> · '+p.first+'</span><span class="t1" style="min-width:0"><div class="pf-mono ellip">'+c.tool+'</div><div class="a">'+esc(c.args)+'</div></span><span class="r1 ellip'+(c.st==='no'?' badc':'')+'">'+c.res+'</span><span class="s1" style="text-align:right">'+U.chip(c.st==='ok'?c.ms+' ms':s[0],s[1])+'</span></div>'}).join('')+'</div></div>';
  return h}

function kfilter(){return KL().filter(function(k){var s=kst(k);return (CX.cat==='Tous'||k.cat===CX.cat)&&(CX.st==='all'||(CX.st==='on'?s==='on':CX.st==='soon'?/^(soon|dem|agr)$/.test(s):s==='off'||s==='assist'))&&(!CX.q||norm(k.n+' '+k.cat+' '+k.d).indexOf(norm(CX.q))>=0)})}
function tabCat(){
  var L=kfilter(),K=KL(),cats=CATS.filter(function(c){return K.some(function(k){return k.cat===c})}),
   nOn=K.filter(function(k){return kst(k)==='on'}).length,nRd=K.filter(function(k){var s=kst(k);return s==='off'||s==='assist'}).length,nSo=K.filter(function(k){return /^(soon|dem|agr)$/.test(kst(k))}).length;
  var h='<div class="stack" style="--g:14px"><div class="pfc-sum">'+
   '<button class="card tint d-acc pfc-st" data-kst="on"><span class="ico sm">'+ICON('plug')+'</span><b class="big num"><span data-count="'+nOn+'">'+nOn+'</span></b><span>en service aux Tilleuls</span><div class="lgs">'+K.filter(function(k){return kst(k)==='on'&&!k.ic}).slice(0,5).map(function(k){return klogo(k,'sm')}).join('')+'</div></button>'+
   '<button class="card tint d-argent pfc-st" data-kst="off"><span class="ico sm">'+ICON('check')+'</span><b class="big num"><span data-count="'+nRd+'">'+nRd+'</span></b><span>prêts, en un clic ou par fichier</span></button>'+
   '<button class="card tint d-cavaliers pfc-st" data-kst="soon"><span class="ico sm">'+ICON('clock')+'</span><b class="big num"><span data-count="'+nSo+'">'+nSo+'</span></b><span>bientôt ou sur demande</span></button>'+
   '<div class="card tint d-chevaux pfc-st pfc-ask"><span class="ico sm">'+ICON('bulb')+'</span><b class="t">Il vous manque un outil ?</b><span>Dites-le-nous : les demandes des clubs décident de ce que nous relions ensuite.</span><button class="btn sm dark" data-ask2>'+ICON('send','sm')+'Demander un connecteur</button></div></div>'+
   '<div class="note">'+ICON('shield','sm')+'<span>Ce catalogue dit les choses telles qu’elles sont : « Connecté » et « Disponible » marchent aujourd’hui, « Par fichier » passe par un export, « Bientôt » et « Sur demande » ne sont pas encore reliés.</span></div>'+
   '<div class="pfc-filter"><div class="search grow" style="min-width:0;max-width:380px"><span>'+ICON('search','sm')+'</span><input class="in" data-kq placeholder="Stripe, FEC, Google Agenda…" value="'+esc(CX.q)+'"></div>'+U.seg([['all','Tous'],['on','En service'],['off','Prêts'],['soon','Bientôt']],CX.st,'data-kst')+'</div>'+
   '<div class="pfc-cats scroll-x">'+['Tous'].concat(cats).map(function(c){var n=c==='Tous'?K.length:K.filter(function(k){return k.cat===c}).length;return '<button class="tag" data-manual data-kc="'+c+'" aria-pressed="'+(c===CX.cat)+'">'+c+' <span style="opacity:.6">'+n+'</span></button>'}).join('')+'</div><div data-klist>';
  h+=catList(L)+'</div></div>';return h}
function catList(L){
  if(!L.length)return U.empty('plug','Aucun connecteur ne correspond','Dites-nous ce qu’il vous manque, nous le notons pour la suite.','<button class="btn sm pri" data-ask>Demander un connecteur</button>');
  var h='';(CX.cat==='Tous'&&!CX.q?CATS:[null]).forEach(function(c){var l=c?L.filter(function(k){return k.cat===c}):L;if(!l.length)return;
    var n=l.filter(function(k){return kst(k)==='on'}).length;
    if(c)h+='<div class="pfc-cg"><span class="ico sm">'+ICON(CICO[c]||'plug')+'</span>'+c+'<span>'+n+' en service sur '+l.length+'</span></div>';
    h+='<div class="pfc-grid" style="margin-top:12px">'+l.map(function(k){var dl=DIRL[k.dir],s=kst(k);return '<button class="card hover pfc-k st-'+s+'" data-k="'+k.id+'"><div class="tp">'+klogo(k,'lg')+(s==='soon'?P.soon('Pas encore disponible'):'<span class="chip pfc-sc '+STL[s][1]+'">'+STL[s][0]+'</span>')+'</div><div class="nm">'+k.n+'</div><div class="ds">'+k.d+'</div><div class="ft"><span class="ct">'+ICON(dl[1],'sm')+(c?dl[0]:k.cat)+'</span><span class="go">'+(s==='off'?'Activer':s==='soon'||s==='dem'?'En savoir plus':'Ouvrir')+ICON('arrow','sm')+'</span></div></button>'}).join('')+'</div>'});
  return h}

function tabAPI(ctx){
  var EP=endpoints(),e=EP[CX.ep]||EP[0];if(!EP[CX.ep])CX.ep=0;
  var ok=function(t,soon){return '<div class="hrow" style="--g:10px;align-items:flex-start">'+ICON(soon?'clock':'checkc','sm')+'<span class="s">'+t+(soon?' '+P.soon('Pas encore disponible'):'')+'</span></div>'};
  var h='<div class="stack'+(X.q?'':' rise')+'" style="--g:14px"><div class="g3"><div class="card span2"><div class="ch" style="padding-bottom:6px"><div><h3>Clés d’API</h3><div class="xs mut" style="margin-top:2px">Pour envoyer vos données à Stabl par programme. Une clé par usage.</div></div><button class="btn sm pri" data-do="key">'+ICON('plus','sm')+'Créer une clé</button></div>'+
    D.apiKeys.map(function(k,i){return '<div class="pf-row'+(k.fresh?' pop':'')+'" style="'+(k.st==='off'?'opacity:.55':'')+'"><span class="av sq" style="--c:var(--surface-2);color:var(--mut);box-shadow:inset 0 0 0 1px var(--line)">'+ICON('key')+'</span><div class="grow" style="min-width:0"><div class="t ellip">'+esc(k.n)+'</div><div class="hrow wrap" style="--g:6px;margin-top:3px"><span class="pf-mono" style="color:var(--mut)">'+k.pre+'…</span>'+k.sc.map(function(x){return '<span class="pfc-le" style="text-transform:none;letter-spacing:0;font-family:var(--f-mono);font-weight:500">'+x+'</span>'}).join('')+'</div></div><div class="hide-s" style="text-align:right;flex:none"><div class="s">'+k.last+'</div><div class="xs mut">'+k.exp+'</div></div>'+(k.st==='on'?'<button class="btn sm danger" data-rev="'+i+'">Révoquer</button>':'<span class="chip bad">Révoquée</span>')+'</div>'}).join('')+'</div>'+
   '<div class="card"><div class="ch"><h3>Ce que l’API fait aujourd’hui</h3></div><div class="cb stack" style="--g:10px">'+ok('Import des adhérents, chevaux, forfaits, factures, soins et stocks')+ok('Simulation avant d’écrire, annulation d’un import')+ok('Lecture des données par programme',1)+'<div class="xs mut">600 appels par minute au plus. Au-delà, l’API répond 429.</div></div></div></div>';
  h+='<div class="card"><div class="ch" style="padding-bottom:6px;flex-wrap:wrap"><div><div class="hrow" style="--g:8px"><h3>Webhooks</h3>'+P.soon('Pas encore disponible')+'</div><div class="xs mut" style="margin-top:2px">Prévenir vos outils dès qu’une facture est payée ou qu’un cavalier s’inscrit.</div></div><button class="btn sm" data-do="hook">'+ICON('bell','sm')+'Ça m’intéresse</button></div><div class="cb">'+P.soonBox('Pas encore disponible','Les webhooks ne sont pas encore en service. Dites-nous quel outil vous voulez prévenir : les demandes des clubs décident de l’ordre.')+'</div></div>';
  D.apiKeys.forEach(function(k){k.fresh=false});
  h+='<div class="card" style="overflow:hidden"><div class="ch" style="padding-bottom:12px;border-bottom:1px solid var(--line);flex-wrap:wrap"><div><h3>Documentation de l’API d’import</h3><div class="xs mut" style="margin-top:2px;overflow-wrap:anywhere"><span class="pf-mono">'+API_URL+'</span> · JSON · clé avec le droit import</div></div><div class="hrow wrap" style="--g:8px">'+U.seg([['curl','cURL'],['js','JavaScript'],['py','Python']],CX.lang,'data-lang')+'<button class="btn sm" data-oas>'+ICON('download','sm')+'OpenAPI</button></div></div>'+
   '<div class="pfc-doc"><nav>'+EP.map(function(x,i){return '<button class="pfc-ep" data-ep="'+i+'" aria-current="'+(i===CX.ep)+'"><span class="p"><span class="pfc-m '+x.m+'">'+x.m+'</span><span>'+x.p+'</span></span><small>'+x.t+'</small></button>'}).join('')+'</nav>'+
   '<div class="pfc-dbody"><div><h3 style="font-size:17px">'+e.t+'</h3><p class="s mut" style="margin-top:4px;font-size:13.5px;max-width:70ch">'+e.d+'</p></div>'+
    pre(reqCode(e,CX.lang),{title:'Requête'})+'<div class="pfc-res">'+pre(JSON.stringify(e.res,null,2),{title:(e.code||200)+' '+({200:'OK',201:'Created'}[e.code||200])})+'</div></div></div></div></div>';
  return h}

function renderConn(el,ctx){
  if(ctx.params.tab){CX.tab=ctx.params.tab;delete ctx.params.tab}
  var nOn=KL().filter(function(k){return kst(k)==='on'}).length;
  el.innerHTML=U.ph('Connecteurs','Reliez l’écurie à votre IA, à votre comptable et à vos outils. '+nOn+' en service, et ce qui arrive bientôt.','<button class="btn hide-s" data-go="assistant" data-p-tab="journal">'+ICON('shield','sm')+'Journal des actions</button>')+
   '<div style="margin:-6px 0 18px">'+U.tabs([['mcp',ICON('mcp','sm')+' Serveur MCP'],['cat',ICON('plug','sm')+' Catalogue <span class="chip" style="margin-left:4px">'+KL().length+'</span>'],['api',ICON('api','sm')+' API']],CX.tab,'data-cx')+'</div><div data-body>'+(CX.tab==='mcp'?tabMCP(ctx):CX.tab==='cat'?tabCat():tabAPI(ctx))+'</div>';
  on(el,'[data-cx]',function(b){if(CX.tab===b.getAttribute('data-cx'))return;CX.tab=b.getAttribute('data-cx');CX.sw=1;P.rerender()});
  if(CX.sw){CX.sw=0;var bd=el.querySelector('[data-body]');if(bd)bd.classList.add('pf-sw')}
  var q=function(s){return el.querySelector(s)};
  if(CX.tab==='mcp'){
    demo(q('[data-demo]'));
    q('[data-cpurl]').onclick=function(){clip(MCP_URL,'Adresse du serveur MCP copiée');this.innerHTML=ICON('check','sm')+'Copiée'};
    on(el,'[data-con]',function(b){connectSheet(b.getAttribute('data-con'))});
    on(el,'[data-cut]',function(b){var i=+b.getAttribute('data-cut'),c=D.mcpClients[i];D.mcpClients.splice(i,1);P.rerender();P.toast(c.n+' n’a plus accès à l’écurie',{undo:function(){D.mcpClients.splice(i,0,c);P.rerender()}})});
    on(el,'[data-scopes]',function(b){var c=D.mcpClients[+b.getAttribute('data-scopes')],p=D.person(c.user);P.sheet({title:'Droits de '+c.n,icon:'shield',body:'<div class="hrow" style="--g:12px;margin-bottom:14px">'+lg(c.l,c.c)+'<div><div class="b">'+c.n+' pour '+p.first+' '+p.last+'</div><div class="s mut">'+(p.role||'')+' · relié depuis le '+c.since+'</div></div></div><div class="card flat list"><div class="li"><span class="chip ok">'+ICON('check','sm')+'Toujours</span><div class="grow"><div class="t">Lecture</div><div class="s">'+MSCOPES[0][1]+'</div></div></div><label class="li pf-tap" style="cursor:pointer">'+U.chk(c.sc.indexOf(1)>=0,'cs1')+'<div class="grow"><div class="t">Permettre aussi les ajouts</div><div class="s">'+MSCOPES[1][1]+'</div></div></label></div>',foot:'<button class="btn pri" data-sv>Enregistrer</button>'});
      var sh=sheet();sh.querySelector('[data-sv]').onclick=function(){c.sc=sh.querySelector('#cs1').getAttribute('aria-checked')==='true'?[0,1]:[0];sh.close();P.rerender();P.toast('Droits de '+c.n+' mis à jour')}});
    on(el,'[data-tf]',function(b){CX.tf=b.getAttribute('data-tf');var vv=el.closest('.view'),y=vv.scrollTop;X.quiet();vv.style.scrollBehavior='auto';vv.scrollTop=y;vv.style.scrollBehavior=''});
    on(el,'[data-dom]',function(b){var d=b.getAttribute('data-dom'),o=b.getAttribute('aria-expanded')!=='true';CX.open[d]=o?1:0;b.setAttribute('aria-expanded',o);b.nextElementSibling.hidden=!o});
    on(el,'[data-tool]',function(b){toolSheet(TOOLS.find(function(x){return x.n===b.getAttribute('data-tool')}))});
    on(el,'[data-prompt]',function(b){clip('/'+b.getAttribute('data-prompt'),'Demande « '+b.getAttribute('data-prompt')+' » copiée')});
    D.mcpClients.forEach(function(c){c.fresh=false});
  }else if(CX.tab==='cat'){
    var list=q('[data-klist]');
    function bindK(){on(list,'[data-k]',function(b){connSheet(D.connectors.find(function(k){return k.id===b.getAttribute('data-k')}))});var a=list.querySelector('[data-ask]');if(a)a.onclick=function(){P.toast('Demande envoyée à l’équipe Stabl : « '+CX.q+' »',{icon:'send'})}}
    function refresh(){list.innerHTML=catList(kfilter());bindK()}
    bindK();q('[data-kq]').oninput=function(){CX.q=this.value;refresh()};
    on(el,'[data-kc]',function(b){CX.cat=b.getAttribute('data-kc');$$('[data-kc]',el).forEach(function(x){x.setAttribute('aria-pressed',x===b)});refresh()});
    on(el,'[data-kst]',function(b){CX.st=b.getAttribute('data-kst');$$('.seg [data-kst]',el).forEach(function(x){x.setAttribute('aria-selected',x.getAttribute('data-kst')===CX.st)});refresh();if(b.classList.contains('pfc-st')){var t=q('.pfc-filter');if(t)t.scrollIntoView({behavior:P.RM?'auto':'smooth',block:'start'})}});
    var a2=q('[data-ask2]');if(a2)a2.onclick=function(){P.sheet({title:'Demander un connecteur',icon:'plug',body:'<div class="stack" style="--g:14px"><p class="s mut">Dites-nous quel outil vous utilisez. Nous vous écrivons si nous le relions. Les demandes des clubs décident de l’ordre.</p><label class="field"><span>Nom de l’outil</span><input class="in" placeholder="Par exemple : Equisoft, Horsepay…"></label><label class="field"><span>Ce que vous voulez relier</span><textarea class="in" rows="3" placeholder="Les factures, les licences, les paiements…"></textarea></label></div>',foot:'<button class="btn pri" data-sd>'+ICON('send','sm')+'Envoyer la demande</button>'});var sh=sheet();sh.querySelector('[data-sd]').onclick=function(){sh.close();P.toast('Demande envoyée à l’équipe Stabl',{icon:'send'})}};
  }else{
    X.bindCopy(el);
    on(el,'[data-rev]',function(b){var k=D.apiKeys[+b.getAttribute('data-rev')],o=k.exp;k.st='off';k.exp='Révoquée aujourd’hui';P.rerender();P.toast('Clé « '+k.n+' » révoquée, elle ne fonctionne plus',{undo:function(){k.st='on';k.exp=o;P.rerender()}})});
    on(el,'[data-won]',function(b,e){e.stopPropagation();var w=D.webhooks[+b.getAttribute('data-won')];w.on=!w.on;b.setAttribute('aria-checked',w.on);P.toast(w.on?'Webhook actif':'Webhook suspendu, les événements sont mis en attente')});
    on(el,'[data-hook]',function(b){hookSheet(D.webhooks[+b.getAttribute('data-hook')])});
    on(el,'[data-wl]',function(b){logSheet(D.webhookLog[+b.getAttribute('data-wl')])});
    q('[data-do="key"]').onclick=keySheet;q('[data-do="hook"]').onclick=function(){P.toast('Noté : nous vous écrirons quand les webhooks seront prêts',{icon:'send'})};
    function keepY(){var v=el.closest('.view'),y=v.scrollTop;X.quiet();v.style.scrollBehavior='auto';v.scrollTop=y;v.style.scrollBehavior=''}
    on(el,'[data-ep]',function(b){CX.ep=+b.getAttribute('data-ep');keepY()});
    on(el,'[data-lang]',function(b){CX.lang=b.getAttribute('data-lang');keepY()});
    q('[data-oas]').onclick=function(){P.XF('file','stabl-import-openapi.json',JSON.stringify({openapi:'3.1.0',info:{title:'API d’import Stabl',version:'1.0.0'},servers:[{url:API_URL}],components:{securitySchemes:{cle:{type:'http',scheme:'bearer'}}},security:[{cle:[]}],paths:{'/import/jobs':{post:{summary:'Ouvrir un import'}},'/import/jobs/{id}':{get:{summary:'Suivre un import'}},'/import/jobs/{id}/items':{post:{summary:'Envoyer des fiches'}},'/import/jobs/{id}/commit':{post:{summary:'Appliquer l’import'}},'/import/jobs/{id}/rollback':{post:{summary:'Annuler un import'}},'/import/csv':{post:{summary:'Importer un fichier CSV ou Excel'}}}},null,2),'Description OpenAPI téléchargée')};
      }
  if(ctx.params.do){var d=ctx.params.do;delete ctx.params.do;setTimeout(function(){var b=el.querySelector('[data-do="'+d+'"]');if(b)b.click()},80)}
}
P.mod({id:'connecteurs',role:'gerant',group:'Plateforme',title:'Connecteurs',icon:'plug',n:20,phoneTitle:'Connecteurs',short:'Connecteurs',render:renderConn});
P.pf.CX=CX;
})();

/* =====================================================================
   Écran · Arrivée et reprise des données
   ===================================================================== */
(function(){
var D=P.D,F=P.fmt,U=P.ui,$=P.$,$$=P.$$,esc=F.esc,X=P.pf,on=X.on,lg=X.lg,sheet=X.sheet,go=X.go;
P.css(`
.pfi-ob{display:grid;grid-template-columns:auto minmax(0,1fr);gap:22px;align-items:center;padding:18px 20px}
.pfi-steps{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));position:relative}
.pfi-s{display:flex;flex-direction:column;align-items:center;gap:7px;padding:4px 2px;position:relative;font-size:13px;font-weight:600;color:var(--ink-2);min-width:0;border-radius:var(--r-sm)}
.pfi-s::before{content:"";position:absolute;top:17px;right:50%;width:100%;height:2px;background:var(--line);z-index:0}
.pfi-s:first-child::before{display:none}
.pfi-s.ok::before,.pfi-s.cur::before{background:var(--ok)}
.pfi-s .c{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--surface);box-shadow:inset 0 0 0 2px var(--line-2);color:var(--mut);position:relative;z-index:1;font-size:13px;transition:transform var(--t-2) var(--e-spring)}
.pfi-s:hover .c{transform:scale(1.08)}
.pfi-s.ok .c{background:var(--ok);box-shadow:none;color:var(--acc-ink)}
.pfi-s.ok .c svg.i{width:15px;height:15px;stroke-width:2.6}
.pfi-s.cur .c{box-shadow:inset 0 0 0 2px var(--acc),0 0 0 4px var(--acc-pale);color:var(--acc)}
.pfi-s small{font-size:13px;font-weight:500;color:var(--mut);line-height:1.3;max-width:100%;text-align:center;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.pfi-hb{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.pfi-lay{display:grid;grid-template-columns:minmax(0,1fr) 336px;gap:14px;align-items:start}
.pfi-wh{display:flex;align-items:center;gap:6px;padding:14px 18px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}
.pfi-ws{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--mut);white-space:nowrap;flex:none;padding:4px 6px 4px 4px;border-radius:99px}
.pfi-ws.on{color:var(--ink)}.pfi-ws.ok{color:var(--ink-2)}
.pfi-wh>svg.i{color:var(--line-2);width:14px;height:14px}
.pfi-wb{padding:20px;display:flex;flex-direction:column;gap:16px}
.pfi-wf{display:flex;align-items:center;gap:10px;padding:12px 20px;border-top:1px solid var(--line);flex-wrap:wrap}
.pfi-src{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.pfi-t{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:12px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);background:var(--surface);transition:box-shadow var(--t-2),background var(--t-2);min-height:72px}
.pfi-t:hover{box-shadow:inset 0 0 0 1px var(--line-2)}
.pfi-t[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px var(--acc);background:var(--acc-pale)}
.pfi-t b{display:block;font-size:13.5px}.pfi-t span.d{display:block;font-size:13px;color:var(--mut);line-height:1.35;margin-top:2px}
.pfi-drop{border-radius:var(--r-lg);border:1.5px dashed var(--line-2);background:var(--surface-2);padding:26px 18px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;cursor:pointer;transition:border-color var(--t-2),background var(--t-2)}
.pfi-drop:hover,.pfi-drop.over{border-color:var(--acc);background:var(--acc-pale)}
.pfi-drop .ic{width:48px;height:48px;border-radius:14px;background:var(--surface);box-shadow:var(--shadow-1),inset 0 0 0 1px var(--line);display:grid;place-items:center;color:var(--acc)}
.pfi-file{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 12px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line)}
.pfi-file .bar{margin-top:6px;height:4px}
.pfi-scan{position:relative;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.pfi-scan::after{content:"";position:absolute;top:0;bottom:0;width:90px;left:-90px;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--acc) 16%,transparent),transparent);animation:pfiScan 1.5s var(--e-in-out) infinite}
.pfi-scan.done::after{display:none}
@keyframes pfiScan{to{left:100%}}
.pfi-cols{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
.pfi-col{padding:10px 10px 12px;border-right:1px solid var(--line);min-width:0;display:flex;flex-direction:column;gap:6px}
.pfi-col:last-child{border-right:0}
.pfi-col .h{font:500 13px var(--f-mono);color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfi-col .v{font-size:13px;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfi-col .m{min-height:22px;display:flex;align-items:center}
.pfi-col .m .chip{white-space:normal!important;line-height:1.25!important;padding-top:3px;padding-bottom:3px;height:auto}
.pfi-dot{width:8px;height:8px;border-radius:50%;background:var(--acc);flex:none}
.pfi-col .m .chip{animation:pop var(--t-3) var(--e-spring) both;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:inline-block;line-height:22px}
.pfi-map{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr) 20px minmax(0,1.25fr) 92px;gap:10px;align-items:center;padding:8px 16px;min-height:52px}
.pfi-map+.pfi-map{border-top:1px solid var(--line)}
.pfi-map.h{min-height:0;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);padding-top:12px;padding-bottom:8px}
.pfi-map .ex{font-size:13px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfi-map .in{height:34px;font-size:13px}
.pfi-map.w{background:color-mix(in srgb,var(--warn-pale) 55%,transparent)}
.pfi-conf{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.pfi-conf .bar{flex:1;height:4px}
.pfi-dup{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px;align-items:center;padding:12px 14px}
.pfi-dup .p{padding:10px 12px;border-radius:var(--r-sm);background:var(--surface-2);min-width:0}
.pfi-dup .p small{display:block;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);margin-bottom:4px}
.pfi-dupf{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px 12px}
.pfi-dupf>.hrow{flex:1}.pfi-dupf>.seg{flex:none}
.pfi-run{display:flex;flex-direction:column;gap:14px;padding:8px 0}
.pfi-log{font:400 13px/1.7 var(--f-mono);color:var(--mut);min-height:124px}
.pfi-log div{animation:rise var(--t-3) var(--e-out) both}
.pfi-log b{color:var(--ok);font-weight:500}
.pfi-big{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.pfi-big>div{padding:16px;border-radius:var(--r-md);background:var(--surface-2);min-width:0}
.pfi-big b{display:block;font:700 34px/1 var(--f-display);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.pfi-big>div>span{font-size:13px;color:var(--mut)}
.pfi-done{display:flex;align-items:center;gap:14px}
.pfi-done .ok{width:52px;height:52px;border-radius:16px;background:var(--ok-pale);color:var(--ok);display:grid;place-items:center;position:relative;flex:none}
.pfi-done .ok svg.i{width:26px;height:26px;stroke-width:2.4}
.pfi-done .ok .strass{position:absolute;right:-5px;top:-5px;width:15px;height:15px}
.pfi-board{position:relative;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 6px var(--line-2),inset 0 0 0 7px var(--line);padding:20px 22px;overflow:hidden;font-family:var(--f-display);color:var(--ink-2)}
.pfi-board h5{margin:0 0 10px;font-size:17px;transform:rotate(-1.2deg);color:var(--acc)}
.pfi-board div{font-size:14px;line-height:1.9;transform:rotate(var(--r,-.6deg));white-space:nowrap}
.pfi-board .ln{position:absolute;left:0;right:0;height:46px;top:-46px;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--acc) 22%,transparent));border-bottom:2px solid var(--acc);animation:pfiLn 1.6s var(--e-in-out) 2 both;transform:none}
@keyframes pfiLn{to{top:100%}}
.pfi-mini{height:74px;border-radius:var(--r-sm);background:var(--surface-2);box-shadow:inset 0 0 0 4px var(--line-2);padding:10px 12px;display:flex;flex-direction:column;gap:6px;justify-content:center}
.pfi-mini i{display:block;height:5px;border-radius:3px;background:var(--line-2)}
@container main (max-width:1060px){.pfi-lay{grid-template-columns:minmax(0,1fr)}.pfi-ob{grid-template-columns:minmax(0,1fr);gap:14px}}
@container main (max-width:760px){
 .pfi-steps{grid-template-columns:repeat(8,84px);overflow-x:auto;scrollbar-width:none;margin:0 -20px;padding:0 12px}
 .pfi-src{grid-template-columns:repeat(2,minmax(0,1fr))}.pfi-t{flex-direction:column;gap:8px;min-height:0}
 .pfi-wb{padding:14px}.pfi-wf{padding:10px 14px}.pfi-wf .btn{flex:1}
 .pfi-cols{grid-template-columns:repeat(3,minmax(0,1fr))}.pfi-col:nth-child(n+4){display:none}
 .pfi-map{grid-template-columns:minmax(0,1fr) 84px;gap:6px 10px;padding:10px 14px}.pfi-map.h,.pfi-map>svg{display:none}.pfi-map .ex{grid-column:1/3;order:3}.pfi-map .sel{grid-column:1/3;order:4}
 .pfi-dup{grid-template-columns:minmax(0,1fr)}.pfi-dup>svg{display:none}.pfi-dupf{flex-direction:column;align-items:stretch}.pfi-dupf .seg button{flex:1;justify-content:center;height:36px}
 .pfi-big{grid-template-columns:repeat(2,minmax(0,1fr))}.pfi-big b{font-size:28px}
}
`);

var NH=D.horses.length,NS=D.staff.length-1,NL=148+NH+1240;
function kinds(k){return D.horses.filter(function(h){return h.kind===k}).length}
var OBD=['Identité vérifiée',D.club.arenas.length+' installations',D.club.boxes+' boxes',NH+' chevaux','148 adhérents','6 forfaits',NS+' salariés et la gérante','Carte et SEPA actifs'];
var OB=[['Club','stable',OBD[0],1],['Pistes','arena',OBD[1],1],['Boxes','grid',OBD[2],1],['Chevaux','horse',OBD[3],1],['Adhérents','members',OBD[4],1],['Tarifs','tag',OBD[5],1],['Équipe','team',(NS-2)+' sur '+NS+' inscrits',2],['Paiement','card','À activer',0]];
var SRC=[['kavalog','Kavalog','Ka','var(--c5)','Correspondance des colonnes déjà connue'],['equimondo','Equimondo','Em','var(--c3)','Adhérents, chevaux et réservations'],['excel','Excel ou CSV','Xl','var(--c7)','N’importe quel tableau, Stabl le comprend'],['ffe','Export FFE (CSV)','FFE','var(--c1)','Vos fichiers exportés : licenciés, concours'],['autre','Autre logiciel','Au','var(--c4)','GCE, Horse-Manager, AssoConnect…'],['photo','Photo ou PDF','Ph','var(--c6)','Tableau papier, cahier, livret']];
var FILES=[['adherents_kavalog.xlsx','Adhérents',148,'members'],['chevaux_kavalog.csv','Chevaux',NH,'horse'],['factures_2026.csv','Factures',1240,'invoice']];
var FIELDS=['Nom et prénom','Date de naissance','Téléphone mobile','E-mail','Numéro de licence FFE','Galop','Représentant légal','Forfait','Solde du compte','Note','Nom du cheval','Numéro SIRE','Propriétaire','Box','Race','Numéro de facture','Client','Montant TTC','Taux de TVA','Échéance','Statut','Ne pas importer'];
function maps(){var m=D.members,h=D.horses,iv=D.invoices,up=function(x){return x.last.toUpperCase()+' '+x.first},tel=function(x){return x.phone.replace(/ /g,'')};
  return [[['NOM_PRENOM',up(m[0]),0,99],['DATE_NAISS','14/03/1999',1,99],['TEL_PORT',tel(m[0]),2,98],['MAIL',m[0].email,3,99],['NUM_LIC',m[0].lic,4,97],['NIV','G'+m[0].galop,5,96],['RESP_LEGAL',up(m[3]),6,92],['FORMULE','FORF AN 1H',7,71,'Deux forfaits possibles : 1 h ou 2 h par semaine. Vérifiez.'],['SOLDE',String(m[0].balance)+',00',8,95],['OBS','allergie au foin',21,88,'Donnée de santé : non importée par défaut.']],
   [['NOM',h[0].name.toUpperCase(),10,99],['N_SIRE',h[0].sire,11,99],['PROPRIO',up(m[0]),12,94],['BOX',h[0].box,13,99],['RACE','SF',14,90],['OBS','plaques antérieurs',9,84]],
   [['NUM_FACT',iv[0].id,15,99],['CLIENT',up(m[0]),16,97],['TTC',String(iv[0].amount)+',00',17,99],['TVA','20',18,96],['ECHEANCE','15/11/2026',19,99],['ETAT','NP',20,74,'« NP » lu comme « non payée ». Vérifiez.']]]}
var MAPS=null;
function dups(){var m=D.members;return [
  {a:m[7],why:'Même numéro de licence FFE',sure:1,diff:'Téléphone différent : le fichier est plus récent'},
  {a:m[21],why:'Même e-mail',sure:1,diff:'Adresse complétée dans le fichier'},
  {a:m[40],why:'Nom proche et même date de naissance',sure:0,diff:'« '+m[40].last+' » dans Stabl, « '+m[40].last.slice(0,-1)+' » dans le fichier'},
  {a:m[63],why:'Même nom, même famille',sure:0,diff:'Peut-être un frère ou une sœur : prénoms différents'}]}
var IM={step:0,src:'kavalog',file:0,dup:['f','f','f','c'],ran:false};
var LOTS=D.importLots=D.importLots||[
 {id:'IMP-1109-02',t:'Chevaux, complétés par les données de l’IFCE',n:NH+' lignes',d:'9 nov.',who:'Claire Dumont',left:22},
 {id:'IMP-1109-01',t:'Adhérents et familles depuis Kavalog',n:'148 lignes',d:'9 nov.',who:'Claire Dumont',left:22},
 {id:'IMP-1103-01',t:'Licenciés FFE Club SIF (fichier exporté)',n:'139 lignes',d:'3 nov.',who:'Manon Lemoine',left:16}];

function stepHTML(ctx){
  var s=IM.step;
  if(s===0)return '<div><div class="b" style="font-size:15px;margin-bottom:10px">D’où viennent vos données ?</div><div class="pfi-src">'+SRC.map(function(x){return '<button class="pfi-t" data-src="'+x[0]+'" aria-pressed="'+(x[0]===IM.src)+'">'+lg(x[2],x[3],'sm')+'<span><b>'+x[1]+'</b><span class="d">'+x[4]+'</span></span></button>'}).join('')+'</div></div>'+
    '<div class="pfi-drop" data-drop>'+'<span class="ic">'+ICON('upload','lg')+'</span><div><b style="font-size:15px">Glissez vos fichiers ici</b><div class="s mut" style="margin-top:2px">Excel, CSV, XML de la FFE, PDF ou photo. Plusieurs fichiers à la fois, jusqu’à 50 Mo.</div></div><div class="hrow wrap" style="--g:8px;justify-content:center"><span class="btn sm">Choisir des fichiers</span><span class="btn sm pri" data-ex>'+ICON('play','sm')+'Essayer avec un export d’exemple</span></div></div>'+
    '<div class="note">'+ICON('shield','sm')+'<span>Rien n’est écrit pendant l’analyse. Vous voyez un essai à blanc avant d’importer, et chaque import peut être annulé en bloc pendant 30 jours.</span></div>';
  if(s===1)return '<div class="stack" style="--g:8px">'+FILES.map(function(f,i){return '<div class="pfi-file" data-f="'+i+'"><span class="av sq" style="--c:var(--acc-pale);color:var(--acc)">'+ICON(f[3])+'</span><div style="min-width:0"><div class="hrow sp"><b class="s ellip pf-mono">'+f[0]+'</b><span class="xs mut num" data-fs style="white-space:nowrap;flex:none">0 %</span></div><div class="bar"><i style="--v:0%"></i></div></div><span data-fok style="width:20px"></span></div>'}).join('')+'</div>'+
    '<div><div class="hrow" style="--g:8px;margin-bottom:10px"><span class="pfi-dot"></span><b style="font-size:15px;white-space:nowrap" data-at>Lecture des colonnes</b><span class="s mut" data-as>adherents_kavalog.xlsx</span></div><div class="pfi-scan"><div class="pfi-cols">'+MAPS[0].slice(0,5).map(function(c,i){return '<div class="pfi-col"><div class="h">'+c[0]+'</div><div class="m" data-m="'+i+'"><span class="skel" style="width:70%;height:14px"></span></div><div class="v">'+esc(c[1])+'</div><div class="v mut">'+esc(['DUBOIS Emma','02/09/2012','0698112233','emma.dubois@exemple.fr','0398112A'][i])+'</div></div>'}).join('')+'</div></div><div class="xs mut" style="margin-top:8px" data-an>Encodage, séparateur, ligne d’en-tête, formats de date et de téléphone</div></div>';
  if(s===2){var M=MAPS[IM.file],warn=M.filter(function(c){return c[4]}).length;
    return '<div class="hrow sp wrap">'+U.seg(FILES.map(function(f,i){return [String(i),f[1]+' <span class="mut" style="font-weight:500">'+F.num(f[2])+'</span>']}),String(IM.file),'data-file')+'<span class="chip acc" style="white-space:normal;height:auto;min-height:24px;padding-top:3px;padding-bottom:3px">'+ICON('swap','sm')+'Correspondance proposée'+(IM.src==='kavalog'?', mémorisée pour Kavalog':'')+'</span></div>'+
    '<div class="card flat"><div class="pfi-map h"><span>Colonne du fichier</span><span>Exemple</span><span></span><span>Champ dans Stabl</span><span>Confiance</span></div>'+M.map(function(c,i){return '<div class="pfi-map'+(c[4]?' w':'')+'"><span class="pf-mono ellip">'+c[0]+'</span><span class="ex">'+esc(c[1])+'</span>'+ICON('arrow','sm')+'<span class="sel"><select class="in" data-mp="'+i+'" aria-label="Champ pour '+c[0]+'">'+FIELDS.map(function(f,k){return '<option'+(k===c[2]?' selected':'')+'>'+f+'</option>'}).join('')+'</select>'+(c[4]?'<span class="xs warnc" style="display:block;margin-top:4px">'+c[4]+'</span>':'')+'</span><span class="pfi-conf"><span class="'+(c[3]<80?'warnc':'')+'">'+c[3]+' %</span>'+U.bar(c[3],c[3]<80?'var(--warn)':'var(--ok)')+'</span></div>'}).join('')+'</div>'+
    (IM.file===0?'<div><div class="b s" style="margin-bottom:8px">Après nettoyage, voici ce qui sera enregistré</div><div class="tw card flat"><table class="tbl"><thead><tr><th>Dans le fichier</th><th>Dans Stabl</th><th>Règle appliquée</th></tr></thead><tbody>'+[[MAPS[0][0][1],D.members[0].first+' '+D.members[0].last,'Nom et prénom séparés, casse corrigée'],[MAPS[0][2][1],'+33 '+D.members[0].phone.slice(1),'Téléphone au format international'],['14/03/1999','14 mars 1999','Date reconnue (jour, mois, année)'],['G7','Galop 7','Niveau rapproché du référentiel FFE']].map(function(r){return '<tr><td class="pf-mono" style="color:var(--mut)">'+esc(r[0])+'</td><td class="b">'+r[1]+'</td><td class="mut">'+r[2]+'</td></tr>'}).join('')+'</tbody></table></div></div>':'')+
    (warn?'<div class="note warn">'+ICON('alert','sm')+'<span><b>'+warn+' colonne'+(warn>1?'s':'')+' à vérifier</b> dans ce fichier. Stabl propose, c’est vous qui décidez.</span></div>':'<div class="note ok">'+ICON('checkc','sm')+'<span>Toutes les colonnes de ce fichier sont reconnues avec une confiance élevée.</span></div>')}
  if(s===3){var DU=dups(),L={f:'Fusionner',c:'Créer une fiche',i:'Ignorer'};
    return '<div class="pfi-big"><div><b class="okc">'+F.num(NL-9)+'</b><span>lignes prêtes : '+F.num(NL-48)+' créations, 39 mises à jour</span></div><div><b class="warnc">'+DU.length+'</b><span>doublons possibles à décider</span></div><div><b class="badc">3</b><span>lignes à corriger, mises de côté</span></div></div>'+
    '<div><div class="hrow sp" style="margin-bottom:8px"><b style="font-size:15px">Doublons possibles</b><button class="btn sm" data-allf>Fusionner les 2 certains</button></div><div class="stack" style="--g:10px">'+DU.map(function(d,i){var a=d.a;return '<div class="card flat"><div class="pfi-dup"><div class="p"><small>Dans votre fichier</small><div class="b s" style="font-size:13.5px">'+a.first+' '+(i===2?a.last.slice(0,-1):a.last)+'</div><div class="xs mut">'+(i===3?'Prénom : '+D.members[64].first:a.email)+'</div></div>'+ICON('swap')+'<div class="p"><small>Déjà dans Stabl</small><div class="hrow" style="--g:8px">'+U.av(a.id,'sm')+'<div style="min-width:0"><div class="b s ellip" style="font-size:13.5px">'+a.first+' '+a.last+'</div><div class="xs mut ellip">Galop '+a.galop+' · licence '+a.lic+'</div></div></div></div></div><div class="pfi-dupf"><div class="hrow wrap" style="--g:6px"><span class="chip '+(d.sure?'ok':'warn')+' dot">'+d.why+'</span><span class="xs mut">'+d.diff+'</span></div>'+U.seg([['f','Fusionner'],['c','Créer'],['i','Ignorer']],IM.dup[i],'data-dp="'+i+'" data-dv')+'</div></div>'}).join('')+'</div></div>'+
    '<div class="card flat"><div class="ch" style="padding-bottom:6px"><h3>3 lignes à corriger</h3><button class="btn sm ghost" data-rej>'+ICON('download','sm')+'Télécharger ces lignes</button></div><div class="list">'+[['Adhérents, ligne 47','Date de naissance impossible : 31/02/2011'],['Adhérents, ligne 92','E-mail sans arobase : « paul.girardexemple.fr »'],['Factures, ligne 131','Client introuvable : « ECURIE DU PARC »']].map(function(r){return '<div class="li"><span class="av sq sm" style="--c:var(--bad-pale);color:var(--bad)">'+ICON('alert','sm')+'</span><div class="grow"><div class="t">'+r[0]+'</div><div class="s">'+r[1]+'</div></div></div>'}).join('')+'</div></div>'+
    '<div class="note">'+ICON('family','sm')+'<span><b>61 familles regroupées</b> à partir de l’adresse, de l’e-mail et du payeur. Les soldes sont repris au 17 novembre avec une écriture d’ouverture.</span></div>';}
  if(IM.ran)return '<div class="pfi-done"><span class="ok">'+ICON('check')+'<span class="strass"></span></span><div><h3 style="font-size:21px">Import terminé en 38 secondes</h3><div class="s mut">Lot <span class="pf-mono">IMP-1117-01</span> · annulable en bloc jusqu’au 17 décembre</div></div></div>'+
    '<div class="pfi-big"><div><b><span data-count="148">148</span></b><span>adhérents importés</span></div><div><b><span data-count="'+NH+'">'+NH+'</span></b><span>chevaux importés</span></div><div><b><span data-count="1240">1 240</span></b><span>factures importées</span></div><div><b><span data-count="61">61</span></b><span>familles regroupées</span></div><div><b><span data-count="'+IM.dup.filter(function(x){return x==='f'}).length+'">3</span></b><span>doublons fusionnés</span></div><div><b><span data-count="6">6</span></b><span>forfaits reconnus</span></div></div>'+
    '<div class="card flat list"><div class="li">'+ICON('horse')+'<div class="grow"><div class="t">'+NH+' fiches de chevaux reprises</div><div class="s">Race, robe, origines et numéro SIRE repris de votre ancien fichier</div></div><span class="chip ok dot">Fait</span></div><div class="li">'+ICON('wallet')+'<div class="grow"><div class="t">Soldes repris au 17 novembre</div><div class="s">9 impayés pour '+F.eur(X.sum(D.invoices.filter(function(i){return i.status==='en retard'}),function(i){return i.amount}))+', 14 cartes de séances en cours</div></div><span class="chip ok dot">Fait</span></div><div class="li">'+ICON('alert')+'<div class="grow"><div class="t">3 lignes à corriger</div><div class="s">Mises de côté, à réimporter quand vous voulez</div></div><button class="btn sm" data-rej>Voir</button></div></div>';
  return '<div class="pfi-run"><div class="hrow sp"><b style="font-size:15px" data-rt>Import en cours</b><b class="num" data-rp>0 %</b></div><div class="bar" style="height:8px"><i data-rb style="--v:0%;transition:width 300ms linear"></i></div><div class="pfi-log" data-log></div></div>';
}
function footHTML(){var s=IM.step;
  if(s===0)return '<button class="btn" data-tpl>'+ICON('download','sm')+'Modèles de fichiers Stabl</button><span class="grow"></span><button class="btn pri" data-ex>Analyser un export d’exemple'+ICON('arrow','sm')+'</button>';
  if(s===1)return '<button class="btn" data-prev>Retour</button><span class="grow"></span><button class="btn pri" data-next disabled>Voir la correspondance'+ICON('arrow','sm')+'</button>';
  if(s===2)return '<button class="btn" data-prev>Retour</button><span class="grow"></span><span class="s mut hide-s">3 fichiers, '+F.num(NL)+' lignes</span><button class="btn pri" data-next>Vérifier les doublons'+ICON('arrow','sm')+'</button>';
  if(s===3)return '<button class="btn" data-prev>Retour</button><span class="grow"></span><span class="s mut hide-s">Annulable pendant 30 jours</span><button class="btn pri" data-next>'+ICON('upload','sm')+'Lancer l’import</button>';
  return IM.ran?'<button class="btn danger" data-undo>Annuler cet import</button><span class="grow"></span><button class="btn" data-again>Importer autre chose</button><button class="btn pri" data-see>Voir les adhérents'+ICON('arrow','sm')+'</button>':'<span class="s mut">Vous pouvez quitter cette page, l’import continue.</span>';
}

function obSheet(i){var o=OB[i],A=D.club.arenas,body=[
  '<dl class="pf-kv"><dt>Nom</dt><dd>'+D.club.name+'</dd><dt>Adresse</dt><dd>'+D.club.address+'</dd><dt>SIRET</dt><dd class="num">'+D.club.siret+'</dd><dt>Affiliation</dt><dd>'+D.club.ffe+'</dd><dt>Type</dt><dd>Centre équestre et écurie de propriétaires</dd></dl><div class="note ok" style="margin-top:14px">'+ICON('checkc','sm')+'<span>SIRET vérifié auprès du répertoire des entreprises.</span></div>',
  '<div class="card flat list">'+A.map(function(a){return '<div class="li">'+ICON('arena')+'<div class="grow"><div class="t">'+a.name+'</div><div class="s">'+a.kind+' · '+a.size+'</div></div><span class="chip ok dot">Réservable</span></div>'}).join('')+'</div>',
  '<div class="pfi-big" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>46</b><span>boxes, de B01 à B46</span></div><div><b>6</b><span>paddocks et prairies</span></div></div><div class="hrow wrap" style="--g:6px;margin-top:14px">'+D.club.paddocks.map(function(p){return '<span class="chip">'+p+'</span>'}).join('')+'</div>',
  '<div class="pfi-big"><div><b>'+kinds('club')+'</b><span>chevaux de club</span></div><div><b>'+kinds('proprietaire')+'</b><span>de propriétaires</span></div><div><b>'+kinds('demi')+'</b><span>en demi-pension</span></div></div><div class="note" style="margin-top:14px">'+ICON('info','sm')+'<span>Les fiches reprennent le numéro SIRE de votre fichier, avec un lien vers la fiche publique IFCE. Le remplissage automatique depuis l’IFCE arrive bientôt.</span></div>',
  '<div class="pfi-big" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>148</b><span>adhérents repris de Kavalog</span></div><div><b>61</b><span>familles regroupées</span></div></div>',
  '<div class="card flat list">'+D.forfaits.map(function(f){return '<div class="li"><div class="grow t">'+f.name+'</div><b class="num s">'+(f.price?F.eur(f.price):'Inclus')+'</b></div>'}).join('')+'</div>',
  '<div class="card flat list">'+D.staff.map(function(s,k){return '<div class="li">'+U.av(s.id)+'<div class="grow"><div class="t">'+s.first+' '+s.last+'</div><div class="s">'+s.role+'</div></div>'+(k<7||OB[6][3]===1?'<span class="chip ok dot">'+(k?'A rejoint':'Gérante')+'</span>':'<button class="btn sm" data-inv="'+s.first+'">Relancer</button>')+'</div>'}).join('')+'</div>',
  '<div class="card flat list">'+[['card','Carte bancaire en ligne','Stripe, connecté',1],['bank','Prélèvement SEPA','GoCardless, 14 mandats signés',1],['ticket','Chèques-vacances','À activer : convention ANCV à joindre',0],['wallet','Terminal de l’accueil','SumUp, à appairer',0]].map(function(x){return '<div class="li">'+ICON(x[0])+'<div class="grow"><div class="t">'+x[1]+'</div><div class="s">'+x[2]+'</div></div>'+(x[3]?'<span class="chip ok dot">Actif</span>':'<button class="btn sm" data-pay>Activer</button>')+'</div>'}).join('')+'</div>'][i];
  P.sheet({title:'Étape '+(i+1)+' · '+o[0],icon:o[1],body:'<div class="hrow" style="--g:8px;margin-bottom:14px">'+U.chip(o[3]===1?'Terminée':o[3]===2?'En cours':'À faire',o[3]===1?'ok':o[3]===2?'acc':'warn',true)+'<span class="s mut">'+o[2]+'</span></div>'+body,
   foot:'<button class="btn" data-set>Modifier dans les réglages</button>'+(o[3]===1?'<button class="btn pri" data-c>Fermer</button>':'<button class="btn pri" data-fin>'+ICON('check','sm')+'Marquer l’étape comme terminée</button>')});
  var sh=sheet(),q=function(s){return sh.querySelector(s)};
  q('[data-set]').onclick=function(){sh.close();P.go('reglages',{sec:['club','inst','inst','club','club','tarifs','roles','abo'][i]})};
  if(q('[data-c]'))q('[data-c]').onclick=function(){sh.close()};
  if(q('[data-fin]'))q('[data-fin]').onclick=function(){o[3]=1;o[2]=OBD[i];var nx=OB.findIndex(function(x){return x[3]!==1});if(nx>=0&&OB[nx][3]===0)OB[nx][3]=2;sh.close();P.rerender();var all=nx<0;P.toast(all?'Mise en route terminée : bienvenue dans Stabl':'Étape « '+o[0]+' » terminée'+(NC.replay&&nx>=0?', place à « '+OB[nx][0]+' »':''),{icon:all?'checkc':'check'});if(NC.replay&&nx>=0)setTimeout(function(){obSheet(nx)},P.RM?0:450)};
  on(sh,'[data-inv]',function(b){b.outerHTML='<span class="chip acc dot">Invitation renvoyée</span>';P.toast('Invitation renvoyée à '+b.getAttribute('data-inv'))});
  on(sh,'[data-pay]',function(b){b.outerHTML='<span class="chip acc dot">Demande envoyée</span>';P.toast('Activation demandée, nous revenons vers vous sous 24 h')});
}
function photoSheet(){
  var rows=[['17 h','Galop 1-2','Emma B.','Vanille',98],['17 h','Galop 1-2','Lucas M.','Câline',62],['17 h','Galop 1-2','Zoé L.','Pistache',95],['18 h','Galop 6-7 CSO','Hugo D.','Sirius',97],['18 h','Galop 6-7 CSO','Manon R.','Tango',71],['18 h','Galop 6-7 CSO','Lina P.','Opale',96]];
  P.sheet({title:'Lire une photo de tableau',icon:'image',wide:true,body:'<div class="stack" style="--g:14px"><div class="pfi-board"><span class="ln"></span><h5>MARDI 17, reprises du soir</h5>'+[['17h  Galop 1-2 (Inès, manège)','-.8deg'],['Emma B. : Vanille     Lucas M. : Caline ?','.4deg'],['Zoé L. : Pistache','-.3deg'],['18h  G 6-7 CSO (Thomas, carrière)','.6deg'],['Hugo D. : Sirius    Manon R. : Tang…    Lina P. : Opale','-.5deg']].map(function(r){return '<div style="--r:'+r[1]+'">'+r[0]+'</div>'}).join('')+'</div>'+
    '<div data-out><div class="hrow" style="--g:10px;color:var(--mut)"><span class="typing"><i></i><i></i><i></i></span><span class="s">Lecture du tableau : écriture manuscrite, noms de chevaux, horaires</span></div></div></div>',
   foot:'<button class="btn" data-c>Annuler</button><button class="btn pri" data-add disabled>'+ICON('planning','sm')+'Ajouter au planning</button>'});
  var sh=sheet();sh.querySelector('[data-c]').onclick=function(){sh.close()};
  setTimeout(function(){if(!sh.isConnected)return;sh.querySelector('[data-out]').innerHTML='<div class="pop"><div class="hrow sp wrap" style="margin-bottom:8px"><b style="font-size:15px">6 attributions lues</b><span class="chip warn dot">2 cases à vérifier</span></div><div class="tw card flat"><table class="tbl"><thead><tr><th>Heure</th><th>Reprise</th><th>Cavalier</th><th>Cheval</th><th class="n">Confiance</th></tr></thead><tbody>'+rows.map(function(r){var w=r[4]<80;return '<tr><td class="num">'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td><td>'+(w?'<input class="in" value="'+r[3]+'" style="height:30px;width:110px;box-shadow:inset 0 0 0 1.5px var(--warn)" aria-label="Cheval à vérifier">':'<b>'+r[3]+'</b>')+'</td><td class="n"><span class="'+(w?'warnc b':'mut')+'">'+r[4]+' %</span></td></tr>'}).join('')+'</tbody></table></div><div class="xs mut" style="margin-top:8px">Les noms sont rapprochés de vos chevaux et de vos adhérents. Ce qui est incertain reste à valider par vous.</div></div>';sh.querySelector('[data-add]').disabled=false},P.RM?50:2600);
  sh.querySelector('[data-add]').onclick=function(){sh.close();LOTS.unshift({id:'IMP-1117-02',t:'Tableau papier du mardi soir (photo)',n:'6 lignes',d:'aujourd’hui',who:'Claire Dumont',left:30});P.rerender();P.toast('6 attributions ajoutées au planning de ce soir')};
}
function helpSheet(){
  var sl=[['Aujourd’hui','14 h 30'],['Aujourd’hui','17 h 00'],['Demain','9 h 00'],['Demain','11 h 30'],['Jeudi','10 h 00'],['Jeudi','15 h 30']];
  P.sheet({title:'Se faire accompagner',icon:'phone',body:'<div class="stack" style="--g:16px"><div class="hrow" style="--g:12px"><span class="av lg" style="--c:var(--c6)">ML</span><div><div class="b" style="font-size:15px">Marion Lefort</div><div class="s mut">Votre accompagnatrice, ancienne gérante de centre équestre</div></div></div><p style="font-size:14px;line-height:1.5">Marion reprend vos données avec vous en partage d’écran, ou s’en charge à votre place à partir de vos exports. C’est compris dans votre abonnement, sans limite de temps.</p><div><div class="b s" style="margin-bottom:8px">Choisissez un créneau de 30 minutes</div><div class="g3" style="--g:8px">'+sl.map(function(s,i){return '<button class="pfi-t" data-sl="'+i+'" aria-pressed="'+(i===2)+'" style="min-height:0;flex-direction:column;gap:2px;padding:10px 12px"><span class="xs mut">'+s[0]+'</span><b>'+s[1]+'</b></button>'}).join('')+'</div></div><label class="field"><span>Un mot pour Marion (facultatif)</span><textarea class="in" rows="2" placeholder="Par exemple : je viens de Kavalog et j’ai aussi un cahier de soins papier"></textarea></label></div>',
   foot:'<button class="btn" data-give>Lui confier mes fichiers</button><button class="btn pri" data-book>Réserver l’appel</button>'});
  var sh=sheet(),cur=2;on(sh,'[data-sl]',function(b){cur=+b.getAttribute('data-sl');$$('[data-sl]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)})});
  sh.querySelector('[data-book]').onclick=function(){sh.close();P.toast('Appel réservé avec Marion : '+sl[cur][0].toLowerCase()+' à '+sl[cur][1])};
  sh.querySelector('[data-give]').onclick=function(){sh.close();P.toast('Fichiers transmis à Marion, réponse sous 24 h ouvrées',{icon:'send'})};
}

/* ---------- Rejouer l'arrivée d'un nouveau club : trois questions, le menu obtenu, puis les 8 étapes ---------- */
P.css(`
.pfn-st{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:var(--mut);flex-wrap:wrap;margin-bottom:18px}
.pfn-st>span:not(.pfn-bar){display:inline-flex;align-items:center;gap:7px}
.pfn-st b{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:13px;box-shadow:inset 0 0 0 1.5px var(--line-2);color:var(--ink-2);transition:background var(--t-3),box-shadow var(--t-3)}
.pfn-st .on{color:var(--ink)}.pfn-st .on b{background:var(--acc);color:var(--acc-ink);box-shadow:none}
.pfn-st .ok b{background:var(--ok);color:var(--surface);box-shadow:none}
.pfn-st .ok b svg.i{width:13px;height:13px;stroke-width:2.6}
.pfn-bar{width:28px;height:2px;border-radius:2px;background:var(--line-2);position:relative;overflow:hidden}
.pfn-bar::after{content:"";position:absolute;inset:0;background:var(--ok);transform:scaleX(0);transform-origin:left;transition:transform .5s var(--e-out)}
.pfn-bar.ok::after{transform:none}
.pfn-sw.fwd{animation:pfnF .42s var(--e-out) both}.pfn-sw.back{animation:pfnB .42s var(--e-out) both}
@keyframes pfnF{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}
@keyframes pfnB{from{opacity:0;transform:translateX(-22px)}to{opacity:1;transform:none}}
.pfn-blk{margin-bottom:22px;animation:pksIn .5s var(--e-out) both;animation-delay:calc(var(--i,0)*50ms)}
.pfn-q{font:750 17px var(--f-display);letter-spacing:-.01em;margin-bottom:6px}
.pfn-qs{margin:0 0 12px;line-height:1.5}
.pfn-ty{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:10px}
.pfn-ty button,.pfn-sz button{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:14px 14px 14px;border-radius:var(--r-md);text-align:left;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line-2);transition:transform .35s var(--e-spring),box-shadow var(--t-2) var(--e-out),background var(--t-2) var(--e-out);min-width:0}
.pfn-ty button{animation:pksIn .5s var(--e-out) both;animation-delay:calc(var(--i,0)*60ms)}
.pfn-ty button:hover,.pfn-sz button:hover{box-shadow:inset 0 0 0 1px var(--acc-line,var(--line-2))}
.pfn-ty button[aria-pressed="true"],.pfn-sz button[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--acc),0 10px 24px -14px color-mix(in srgb,var(--acc) 60%,transparent);background:var(--acc-pale);transform:translateY(-3px)}
.pfn-tyi{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--surface-2);color:var(--mut);transition:background var(--t-2),color var(--t-2)}
.pfn-ty button[aria-pressed="true"] .pfn-tyi{background:var(--surface);color:var(--acc)}
.pfn-ty b,.pfn-sz b{font-size:15px;padding-right:26px}.pfn-ty small,.pfn-sz small{font-size:13px;color:var(--mut);line-height:1.4}
.pfn-tick{position:absolute;top:12px;right:12px;width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--line-2);display:grid;place-items:center;transition:background var(--t-2),box-shadow var(--t-2)}
button[aria-pressed="true"] .pfn-tick{background:var(--acc);box-shadow:none}
.pfn-ck{width:15px;height:15px;fill:none;stroke:var(--on-acc,#fff);stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .34s var(--e-out) .08s}
button[aria-pressed="true"] .pfn-ck{stroke-dashoffset:0}
.pfn-sz{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:10px}
.pfn-hwn{margin-top:10px;animation:pksIn .4s var(--e-out) both}
.pfn-done .ok{background:var(--ok)}.pfn-done .pfn-ck{width:28px;height:28px;stroke-dashoffset:22;animation:pfnDraw .5s var(--e-out) .25s forwards}
@keyframes pfnDraw{to{stroke-dashoffset:0}}
.pfn-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;margin-top:16px}
.pfn-sc{display:flex;flex-direction:column;gap:3px;padding:14px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);animation:pksIn .45s var(--e-out) both .15s}
.pfn-sc small{font-size:13px;color:var(--mut)}.pfn-sc b{font-size:15px}
.pfn-li{animation:pksIn .45s var(--e-out) both;animation-delay:calc(var(--i)*50ms + .2s)}
@media (prefers-reduced-motion:reduce){.pfn-sw,.pfn-blk,.pfn-ty button,.pfn-li,.pfn-hwn{animation:none!important}.pfn-done .pfn-ck{animation:none;stroke-dashoffset:0}}
.pfn-sf .btn,.app.mobile .sheet .sf.pfn-sf .btn,.app.mobile .sheet .sf.pfn-sf .btn.pri{flex:0 0 auto;white-space:nowrap}
.sheet.bottom.wide.pfn-sh{width:auto}
@media (max-width:560px){.pfn-sf [data-ncc]{display:none}}
.pfn-banner{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;border-radius:var(--r-md);background:var(--acc-pale);box-shadow:inset 0 0 0 1px var(--acc-line);font-size:13px}

`);
/* ===== Choix des écrans d'un club (P.setup) =====
   Même code dans demo/modules/95-plateforme.js (Arrivée d'un nouveau club) et dans
   app/web/live/60-onboarding.js (création réelle d'un club, avant le chargement des modules).
   Le premier chargé l'emporte. Catalogue statique : il marche même sans les modules. */
(function(){
if(window.P&&P.setup)return;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
/* [id, titre, icône, groupe du menu, description, 1 = toujours actif, 1 = pas encore disponible, vue] */
var S=[
 ['cockpit','Aujourd’hui','today','Pilotage','Le résumé du matin et les actions prêtes',1],
 ['rapports','Rapports','report','Pilotage','Chiffre d’affaires, remplissage des reprises, tendances'],
 ['rapporte','Gains du mois','gains','Pilotage','Le temps et l’argent gagnés, avec le calcul détaillé'],
 ['meteo','Météo','sun','Pilotage','La météo du club et ce qu’elle change pour la journée'],
 ['assistant','Stabl AI','assistant','Plateforme','Questions sur vos données, réponses avec leurs sources'],
 ['chevaux','Chevaux','horse','Écurie','Fiches, propriétaires, SIRE et puce, charge de travail',1],
 ['ecurie3d','Plan de l’écurie','cube','Écurie','Les boxes et les chevaux sur un plan'],
 ['cameras','Caméras et capteurs','camera','Écurie','Vidéo des boxes, abreuvoirs, sondes',0,1],
 ['soins','Soins','care','Écurie','Vaccins, vermifuges, maréchal, registre de soins'],
 ['pres','Prés et paddocks','paddock','Écurie','Qui est dans quel pré, rotation et repos des parcelles'],
 ['alimentation','Alimentation','feed','Écurie','Rations et stocks de foin, de paille et d’aliments'],
 ['entretien','Entretien et stocks','upkeep','Écurie','Tâches, matériel, installations'],
 ['praticiens','Véto et maréchal','care','Écurie','Vétérinaires, maréchaux, dentistes et leurs visites'],
 ['ventes','Vente de chevaux','tag','Écurie','Chevaux à vendre, annonces et acheteurs'],
 ['certificats','Certificats d’engagement','doc','Écurie','Documents des chevaux engagés en concours'],
 ['elevage','Élevage','heart','Écurie','Juments, saillies, poulinage : onglet Reproduction des fiches'],
 ['planning','Planning','planning','Club','Reprises, stages, réservations en ligne'],
 ['cours','Cours en direct','live','Club','L’appel et le suivi de la reprise en cours'],
 ['adherents','Adhérents','members','Club','Familles, forfaits, licences FFE et galops',1],
 ['pensions','Pensions','owner','Club','Pensions, demi-pensions, soins facturés aux propriétaires'],
 ['coachs','Coachs','coach','Club','Coachs extérieurs réservables par les cavaliers'],
 ['competitions','Compétitions','compet','Club','Engagements, transport, résultats'],
 ['boutique','Boutique et stages','shop','Club','Stages de vacances, anniversaires, vente au club'],
 ['communication','Communication','chat','Club','Messages et e-mails aux familles'],
 ['facturation','Facturation','invoice','Finances','Factures, paiements en ligne, relances',1],
 ['aides','Aides','percent','Finances','Pass’Sport, ANCV, CAF, CSE déduits des factures'],
 ['compta','Comptabilité','accounting','Finances','Exports pour le comptable, TVA, trésorerie'],
 ['contrats','Contrats','contract','Finances','Contrats signés en ligne, avec date et empreinte'],
 ['tva','TVA claire','accounting','Finances','Le bon taux pour chaque prestation, expliqué'],
 ['equipe','Équipe','team','Équipe','Plannings, pointages, congés'],
 ['site','Site du club','globe','Croissance','Page du club, horaires, demandes d’inscription'],
 ['avis','Avis Google','star','Croissance','Demander un avis aux familles contentes'],
 ['cadeaux','Cadeaux','gift','Croissance','Cartes cadeaux et parrainage'],
 ['sondages','Satisfaction','checkc','Croissance','Avis après un stage, note par moniteur'],
 ['connecteurs','Connecteurs','plug','Plateforme','Claude, ChatGPT, Stripe, agendas, comptable'],
 ['import','Import et arrivée','import','Plateforme','Reprise de vos données'],
 ['reglages','Réglages','settings','Plateforme','Tout se change ici, à tout moment',1],
 ['emp-jour','Aujourd’hui','today','Ma journée','Ce que je dois faire maintenant',1,0,'employe'],
 ['emp-tournee','Tournée des boxes','stable','Ma journée','La tournée des boxes, dans l’ordre',0,0,'employe'],
 ['emp-planning','Mon planning','planning','Ma journée','Mes reprises et mes horaires',0,0,'employe'],
 ['emp-cours','Cours en direct','live','Ma journée','L’appel de la reprise depuis le téléphone',0,0,'employe'],
 ['emp-chevaux','Chevaux','horse','Écurie','Les fiches, en lecture rapide',0,0,'employe'],
 ['emp-soins','Soins du jour','care','Écurie','Soins à faire et à noter',0,0,'employe'],
 ['emp-pres','Sorties au pré','paddock','Écurie','Qui sort, où et jusqu’à quand',0,0,'employe'],
 ['emp-signaler','Signaler','alert','Écurie','Un problème, avec photo',0,0,'employe'],
 ['emp-pointage','Pointage','clockin','Moi','Arrivée, départ, pauses',0,0,'employe'],
 ['emp-messages','Messages','chat','Moi','L’équipe et les familles',0,0,'employe'],
 ['emp-conges','Congés et documents','holiday','Moi','Demandes de congés, fiches de paie déposées',0,0,'employe'],
 ['adh-accueil','Accueil','today','Moi','Mes prochaines reprises',1,0,'adherent'],
 ['adh-reserver','Réserver','calendar_add','Équitation','Reprises, stages, rattrapages',0,0,'adherent'],
 ['adh-coachs','Coachs','coach','Équitation','Réserver un coach',0,0,'adherent'],
 ['adh-concours','Concours','trophy','Équitation','Engagements et covoiturage',0,0,'adherent'],
 ['adh-progression','Progression','trend','Équitation','Galops et objectifs',0,0,'adherent'],
 ['adh-cheval','Mon cheval','horse','Cheval','Soins et journal du cheval, pour les propriétaires',0,0,'adherent'],
 ['adh-demipension','Demi-pension','swap','Cheval','Offres et planning partagé',0,0,'adherent'],
 ['adh-pre','Au pré','paddock','Cheval','Où est mon cheval aujourd’hui',0,0,'adherent'],
 ['adh-paiements','Paiements','wallet','Compte','Factures et moyens de paiement',0,0,'adherent'],
 ['adh-contrats','Contrats','contract','Compte','Documents à signer',0,0,'adherent'],
 ['adh-messages','Messages','chat','Compte','Le club et mon moniteur',0,0,'adherent'],
 ['adh-boutique','Boutique','shop','Compte','Stages et articles du club',0,0,'adherent'],
 ['adh-avantages','Avantages','gift','Compte','Parrainage et cartes cadeaux',0,0,'adherent'],
 ['adh-profil','Profil','user','Compte','Mes informations',0,0,'adherent'],
 ['coach-agenda','Agenda','planning','Coaching','Mes cours et réservations',1,0,'coach'],
 ['coach-eleves','Élèves','members','Coaching','Suivi et notes de séance',0,0,'coach'],
 ['coach-dispo','Disponibilités','calendar_add','Coaching','Mes créneaux réservables',0,0,'coach'],
 ['coach-concours','Concours','compet','Coaching','Mes élèves engagés',0,0,'coach'],
 ['coach-revenus','Revenus','wallet','Compte','Encaissements et factures',0,0,'coach'],
 ['coach-profil','Profil','user','Compte','Ma page publique',0,0,'coach']];
var BY={};S.forEach(function(s){BY[s[0]]=s});
function roleOf(id){return BY[id][7]||'gerant'}
/* ce qui n'existe pas encore : le club peut demander à être prévenu */
var SOON=[['sms','SMS et WhatsApp','chat','Rappels et urgences par SMS. Aujourd’hui : notification sur le téléphone et e-mail.'],
 ['ffe','Liaison directe avec la FFE','flag','Licences et galops envoyés à la FFE. Demande d’agrément en préparation. Aujourd’hui : liste prête à saisir sur FFE Club SIF.'],
 ['ifce','Liaison IFCE et SIRE','horse','Identité vérifiée, lieu de détention. Aujourd’hui : n° SIRE saisi et lien vers la fiche publique.'],
 ['banque','Banque reliée','bank','Opérations lues et pointées seules. Aujourd’hui : pointage des factures payées.'],
 ['paie','Envoi des heures à la paie','team','Vers PayFit ou votre cabinet. Aujourd’hui : export des heures en tableur.'],
 ['signature','Signature avancée par un prestataire','sign','Yousign ou équivalent. Aujourd’hui : signature en ligne avec date, heure et empreinte.'],
 ['capteurs','Capteurs et ceintures cardio','sensor','Abreuvoirs, silos, sondes, capteurs de séance.']];
/* domaines proposés au club */
var DOMS=[
 ['Cours et reprises','planning',['planning','cours','coachs']],
 ['Cavaliers et familles','members',['adherents','communication','aides','sondages']],
 ['Poney-club et stages','helmet',['boutique','cadeaux']],
 ['Pensions et propriétaires','owner',['pensions','contrats']],
 ['Concours','trophy',['competitions','certificats']],
 ['Élevage et vente','heart',['elevage','ventes']],
 ['Chevaux et soins','horse',['chevaux','soins','praticiens','alimentation','pres','entretien']],
 ['Écurie équipée','cube',['ecurie3d','cameras']],
 ['Équipe','team',['equipe']],
 ['Finances','invoice',['facturation','compta','tva']],
 ['Pilotage','today',['cockpit','rapports','rapporte','meteo','assistant']],
 ['Visibilité','globe',['site','avis']],
 ['Plateforme','plug',['connecteurs','import','reglages']]];
var GORD={gerant:['Pilotage','Écurie','Club','Finances','Équipe','Croissance','Plateforme'],employe:['Ma journée','Écurie','Moi'],adherent:['Moi','Équitation','Cheval','Compte'],coach:['Coaching','Compte']};
var RL={gerant:['Gérant','Vous et vos associés'],employe:['Équipe','Moniteurs, palefreniers, accueil'],adherent:['Cavaliers','Cavaliers, parents, propriétaires'],coach:['Coachs','Coachs extérieurs réservables']};
/* écrans des autres vues qui suivent un écran du gérant */
var LINK={planning:{employe:['emp-planning'],adherent:['adh-reserver','adh-progression']},cours:{employe:['emp-cours']},coachs:{adherent:['adh-coachs']},
 pensions:{adherent:['adh-demipension','adh-cheval']},competitions:{adherent:['adh-concours'],coach:['coach-concours']},boutique:{adherent:['adh-boutique']},cadeaux:{adherent:['adh-avantages']},pres:{employe:['emp-pres'],adherent:['adh-pre']}};
var ROLES=['gerant','employe','adherent','coach'];
function hasMods(){return !!(P.mods&&Object.keys(P.mods).length)}
function has(id){return !hasMods()||id==='elevage'||!!P.mods[id]}
function title(id){var m=P.mods&&P.mods[id];return m&&!m.hidden?m.title:BY[id][1]}
function isOff(st,id){return (st.off[roleOf(id)]||[]).indexOf(id)>=0}
function inMenu(st,r){return S.filter(function(s){return roleOf(s[0])===r&&has(s[0])&&s[0]!=='elevage'&&!isOff(st,s[0])&&(r==='gerant'||st.roles[r]!==false)})}
function count(st,r){return inMenu(st,r||'gerant').length}
function setOn(st,id,on){var r=roleOf(id),g=st.off[r]=st.off[r]||[],i=g.indexOf(id);if(on&&i>=0)g.splice(i,1);if(!on&&i<0)g.push(id);
  var l=LINK[id]||{};Object.keys(l).forEach(function(rr){l[rr].forEach(function(x){setOn(st,x,on)})})}
function blank(){return {pf:'',hw:false,off:{gerant:[],employe:[],adherent:[],coach:[]},feats:{},roles:{employe:true,adherent:true,coach:true},notify:[],ans:{}}}
/* départ : un type de club de P.profiles */
function fromProfile(id,hw){var p=(P.profiles||[]).filter(function(x){return x.id===id})[0],st=blank();st.pf=id;
  if(p){ROLES.forEach(function(r){st.off[r]=((p.off||{})[r]||[]).slice()});Object.keys(p.feats||{}).forEach(function(k){st.feats[k]=p.feats[k]});
    if(p.feats.elevage===0&&st.off.gerant.indexOf('elevage')<0)st.off.gerant.push('elevage');
    if(p.feats.pensions===0)setOn(st,'pensions',false);if(p.feats.compet===0)setOn(st,'competitions',false);if(p.feats.reprises===0){setOn(st,'planning',false);setOn(st,'cours',false)}
    st.ans={pensions:p.feats.pensions?1:0,shop:st.off.gerant.indexOf('boutique')<0?1:0,staff:p.id==='pension'?2:p.id==='domaine'?12:4,horses:p.id==='domaine'?80:p.id==='poney'?30:p.id==='pension'?35:25,mount:p.id==='poney'?'poneys':p.id==='pension'?'chevaux':'les deux',coach:st.off.gerant.indexOf('coachs')<0?1:0}}
  hardware(st,!!hw);return st}
function hardware(st,hw){st.hw=hw;setOn(st,'cameras',hw);st.feats.cameras=hw?1:0;st.feats.capteurs=hw?1:0;var i=st.notify.indexOf('capteurs');if(hw&&i<0)st.notify.push('capteurs')}
function role(st,r,on){st.roles[r]=on;S.forEach(function(s){if(roleOf(s[0])===r&&!s[5]){var o=st.off[r],i=o.indexOf(s[0]);if(!on&&i<0)o.push(s[0]);if(on&&i>=0)o.splice(i,1)}})}
/* questions pratiques : chaque réponse règle des écrans précis */
function answer(st,k,v){st.ans[k]=v;
  if(k==='pensions'){setOn(st,'pensions',!!v);setOn(st,'contrats',true);st.feats.pensions=v?1:0}
  if(k==='shop'){setOn(st,'boutique',!!v)}
  if(k==='staff'){var on=+v>0;setOn(st,'equipe',on);role(st,'employe',on)}
  if(k==='coach'){setOn(st,'coachs',!!v);role(st,'coach',!!v)}
  if(k==='mount'){st.feats.poneys=v!=='chevaux'?1:0}}
/* fonctions déduites des écrans gardés */
function feats(st){var f={};Object.keys(st.feats).forEach(function(k){f[k]=st.feats[k]});
  f.reprises=isOff(st,'planning')&&isOff(st,'cours')?0:1;f.pensions=isOff(st,'pensions')?0:1;f.compet=isOff(st,'competitions')?0:1;f.elevage=isOff(st,'elevage')?0:1;
  if(f.poneys==null)f.poneys=isOff(st,'boutique')&&isOff(st,'cadeaux')?0:1;f.cameras=st.hw?1:0;f.capteurs=st.hw?1:0;return f}
/* applique au club : fonctions, écrans masqués de chaque vue (o.save=false : seulement en mémoire locale) */
function apply(st,o){o=o||{};var f=feats(st);
  if(st.pf&&P.store)P.store.set('profil',st.pf);
  if(P.setFeat)Object.keys(f).forEach(function(k){P.setFeat(k,f[k])});
  if(P.prefs&&P.prefs.set)P.prefs.set('elevage',!!f.elevage);
  if(P.store)P.store.set('notify',st.notify.slice());
  ROLES.forEach(function(r){var l=(st.off[r]||[]).slice();if(o.save===false||!P.prefs||!P.prefs.setOff)P.store.set('off:'+r,l);else P.prefs.setOff(r,l)})}
function modulesOff(st){var o={};ROLES.forEach(function(r){o[r]=(st.off[r]||[]).slice()});return o}
var CK='<svg class="pks-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function soonChip(){return P.soon?P.soon('Pas encore disponible'):'<span class="chip">Bientôt</span>'}
function itemHTML(st,id,i){var s=BY[id],on=!isOff(st,id),lk=!!s[5],sn=!!s[6];
  return '<button type="button" class="pks-it'+(on?' on':'')+(lk?' lk':'')+'" data-pk="'+id+'" aria-pressed="'+on+'" style="--i:'+i+'"><span class="pks-ic">'+ICON(s[2])+'</span><span class="pks-tx"><b>'+esc(title(id))+(sn?' '+soonChip():'')+'</b><small>'+esc(s[4])+'</small></span>'+(lk?'<span class="pks-lk" title="Toujours actif">'+ICON('lock','sm')+'</span>':'<span class="pks-bx">'+CK+'</span>')+'</button>'}
function menuHTML(st,r){var on=inMenu(st,r),h='';
  (GORD[r]||[]).forEach(function(g){var l=on.filter(function(s){return s[3]===g});if(!l.length)return;h+='<div class="pks-mg" data-mg="'+esc(g)+'">'+esc(g)+'</div>'+l.map(function(s){return '<div class="pks-mi" data-mi="'+s[0]+'">'+ICON(s[2])+'<span>'+esc(title(s[0]))+'</span></div>'}).join('')});
  return h||'<div class="pks-mt">Cette vue n’est pas utilisée.</div>'}
function picker(box,st,opt){opt=opt||{};var R=opt.role||'gerant';
  function domHTML(d,di){var ids=d[2].filter(has);if(!ids.length)return '';var n=ids.filter(function(id){return !isOff(st,id)}).length;
    return '<section class="pks-d" style="--i:'+di+'"><header><span class="pks-di">'+ICON(d[1])+'</span><b>'+esc(d[0])+'</b><span class="pks-dn" data-dn="'+di+'">'+n+' sur '+ids.length+'</span>'+(ids.some(function(id){return !BY[id][5]})?'<button type="button" class="pks-all" data-pall="'+di+'">'+(n?'Tout retirer':'Tout ajouter')+'</button>':'')+'</header><div class="pks-g">'+ids.map(function(id,i){return itemHTML(st,id,i)}).join('')+'</div></section>'}
  function roleHTML(){var ids=S.filter(function(s){return roleOf(s[0])===R&&has(s[0])}).map(function(s){return s[0]}),used=st.roles[R]!==false;
    return '<section class="pks-d"><div class="pks-ru"><div class="grow"><b>Vos '+esc(RL[R][1].toLowerCase())+' utilisent l’application</b><small>Chacun reçoit son accès par e-mail, sur son téléphone.</small></div><button type="button" class="tog" role="switch" aria-checked="'+used+'" data-manual data-prole title="Vue utilisée ou non"></button></div>'+
      (used?'<div class="pks-g">'+ids.map(function(id,i){return itemHTML(st,id,i)}).join('')+'</div>':'<div class="pks-mt">Cette vue est coupée : ses écrans n’apparaissent nulle part. Vous pourrez l’ouvrir plus tard.</div>')+'</section>'}
  function soonHTML(){return '<section class="pks-d pks-soon"><header><span class="pks-di">'+ICON('clock')+'</span><b>Bientôt dans Stabl</b><span class="pks-dn">Pas encore disponible</span></header><p class="pks-sp">Cochez ce qui vous intéresse : nous vous prévenons quand c’est prêt. Ce qui marche déjà est écrit dessous.</p><div class="pks-g">'+
    SOON.map(function(x,i){var on=st.notify.indexOf(x[0])>=0;return '<button type="button" class="pks-it'+(on?' on':'')+'" data-pn="'+x[0]+'" aria-pressed="'+on+'" style="--i:'+i+'"><span class="pks-ic">'+ICON(x[2])+'</span><span class="pks-tx"><b>'+esc(x[1])+' '+soonChip()+'</b><small>'+esc(x[3])+'</small></span><span class="pks-bx">'+CK+'</span></button>'}).join('')+'</div></section>'}
  function tabs(){return '<div class="pks-tabs" role="tablist">'+ROLES.map(function(r){return '<button type="button" role="tab" data-prt="'+r+'" aria-selected="'+(r===R)+'"><b>'+RL[r][0]+'</b><span data-prc="'+r+'">'+(r==='gerant'||st.roles[r]!==false?count(st,r):'Coupée')+'</span></button>'}).join('')+'</div>'}
  function left(){return R==='gerant'?DOMS.map(domHTML).join('')+soonHTML():roleHTML()}
  box.innerHTML='<div class="pks'+(P.RM?' rm':'')+'">'+(opt.roles===false?'':tabs())+'<div class="pks-b"><div class="pks-l" data-pkl>'+left()+'</div><aside class="pks-p"><div class="pks-ph"><span class="pks-dots"><i></i><i></i><i></i></span><span data-pkt>Menu : '+RL[R][0].toLowerCase()+'</span></div><div class="pks-cnt"><b class="num" data-pkn>'+count(st,R)+'</b><span>écrans dans le menu</span></div><div class="pks-m" data-pkm>'+menuHTML(st,R)+'</div><div class="pks-note">'+ICON('info','sm')+'<span>Rien n’est perdu : un écran retiré revient d’un geste dans Réglages.</span></div></aside></div></div>';
  var nEl=box.querySelector('[data-pkn]'),mEl=box.querySelector('[data-pkm]'),cur=count(st,R),raf=0;
  function roll(to){var from=cur;cur=to;if(P.RM||from===to){nEl.textContent=to;return}cancelAnimationFrame(raf);var t0=0;nEl.classList.remove('bump');void nEl.offsetWidth;nEl.classList.add('bump');
    (function step(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/380),e=1-Math.pow(1-k,3);nEl.textContent=Math.round(from+(to-from)*e);if(k<1)raf=requestAnimationFrame(step)})(performance.now())}
  function menu(){var before={};Array.prototype.forEach.call(mEl.querySelectorAll('[data-mi]'),function(x){before[x.getAttribute('data-mi')]=1});
    var now={};inMenu(st,R).forEach(function(s){now[s[0]]=1});var gone=Object.keys(before).filter(function(id){return !now[id]});
    mEl.innerHTML=menuHTML(st,R);
    if(!P.RM){Array.prototype.forEach.call(mEl.querySelectorAll('[data-mi]'),function(x){if(!before[x.getAttribute('data-mi')])x.classList.add('in')});
      gone.forEach(function(id){var s=BY[id],g=null;Array.prototype.forEach.call(mEl.querySelectorAll('[data-mg]'),function(h){if(h.getAttribute('data-mg')===s[3])g=h});
        var d=document.createElement('div');d.className='pks-mi out';d.innerHTML=ICON(s[2])+'<span>'+esc(title(id))+'</span>';
        if(g)mEl.insertBefore(d,g.nextSibling);else mEl.appendChild(d);setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d)},420)})}
    roll(count(st,R))}
  function sync(){DOMS.forEach(function(d,di){var ids=d[2].filter(has),n=ids.filter(function(id){return !isOff(st,id)}).length,e=box.querySelector('[data-dn="'+di+'"]'),a=box.querySelector('[data-pall="'+di+'"]');if(e)e.textContent=n+' sur '+ids.length;if(a)a.textContent=n?'Tout retirer':'Tout ajouter'});
    Array.prototype.forEach.call(box.querySelectorAll('[data-pk]'),function(b){var on=!isOff(st,b.getAttribute('data-pk'));b.setAttribute('aria-pressed',on);b.classList.toggle('on',on)});
    ROLES.forEach(function(r){var c=box.querySelector('[data-prc="'+r+'"]');if(c)c.textContent=r==='gerant'||st.roles[r]!==false?count(st,r):'Coupée'});
    menu();if(opt.onChange)opt.onChange(st)}
  function swap(){var l=box.querySelector('[data-pkl]');l.innerHTML=left();box.querySelector('[data-pkt]').textContent='Menu : '+RL[R][0].toLowerCase();mEl.innerHTML=menuHTML(st,R);cur=count(st,R);nEl.textContent=cur;
    Array.prototype.forEach.call(box.querySelectorAll('[data-prt]'),function(t){t.setAttribute('aria-selected',t.getAttribute('data-prt')===R)});if(!P.RM){l.classList.remove('pks-sw');void l.offsetWidth;l.classList.add('pks-sw')}}
  box.addEventListener('click',function(e){var b=e.target.closest('[data-pk],[data-pall],[data-pn],[data-prt],[data-prole]');if(!b||!box.contains(b))return;
    if(b.hasAttribute('data-prt')){R=b.getAttribute('data-prt');swap();return}
    if(b.hasAttribute('data-prole')){role(st,R,st.roles[R]===false);swap();sync();return}
    if(b.hasAttribute('data-pn')){var k=b.getAttribute('data-pn'),i=st.notify.indexOf(k);if(i<0)st.notify.push(k);else st.notify.splice(i,1);b.setAttribute('aria-pressed',i<0);b.classList.toggle('on',i<0);if(opt.onChange)opt.onChange(st);return}
    if(b.hasAttribute('data-pk')){var id=b.getAttribute('data-pk');if(BY[id][5]){if(P.toast)P.toast('« '+title(id)+' » reste toujours dans le menu',{icon:'lock'});return}
      var on=isOff(st,id);setOn(st,id,on);if(id==='cameras'&&on!==st.hw){st.hw=on;st.feats.cameras=st.feats.capteurs=on?1:0}sync();return}
    var d=DOMS[+b.getAttribute('data-pall')],ids=d[2].filter(function(id){return has(id)&&!BY[id][5]}),any=ids.some(function(id){return !isOff(st,id)});
    ids.forEach(function(id){setOn(st,id,!any)});if(ids.indexOf('cameras')>=0){st.hw=!any;st.feats.cameras=st.feats.capteurs=st.hw?1:0}sync()});
  return {count:function(){return count(st,'gerant')}}}
/* questions pratiques (rendu commun) */
var QS=[['horses','Combien de chevaux et de poneys ?','num'],['mount','Vous accueillez surtout','opt',[['chevaux','Des chevaux'],['poneys','Des poneys'],['les deux','Les deux']]],
 ['pensions','Avez-vous des chevaux de propriétaires en pension ?','yn'],['shop','Proposez-vous des stages, anniversaires ou une boutique ?','yn'],
 ['staff','Combien de salariés ou de moniteurs ?','num'],['coach','Des coachs extérieurs donnent-ils des cours chez vous ?','yn']];
function questions(box,st,opt){opt=opt||{};
  function seg(k,list){return '<div class="pks-seg">'+list.map(function(o){return '<button type="button" data-qk="'+k+'" data-qv="'+esc(o[0])+'" aria-pressed="'+(String(st.ans[k])===String(o[0]))+'">'+esc(o[1])+'</button>'}).join('')+'</div>'}
  box.innerHTML='<div class="pks-qs">'+QS.map(function(q,i){var c=q[2]==='num'?'<div class="pks-num"><button type="button" data-qn="'+q[0]+'" data-d="-1" title="Moins">'+ICON('minus','sm')+'</button><b class="num" data-qv-of="'+q[0]+'">'+(st.ans[q[0]]||0)+'</b><button type="button" data-qn="'+q[0]+'" data-d="1" title="Plus">'+ICON('plus','sm')+'</button></div>':q[2]==='yn'?seg(q[0],[[1,'Oui'],[0,'Non']]):seg(q[0],q[3]);
    return '<div class="pks-q" style="--i:'+i+'"><span>'+esc(q[1])+'</span>'+c+'</div>'}).join('')+'</div>';
  box.addEventListener('click',function(e){var b=e.target.closest('[data-qk],[data-qn]');if(!b)return;
    if(b.hasAttribute('data-qn')){var k=b.getAttribute('data-qn'),stp=k==='horses'?5:1,v=Math.max(0,(+st.ans[k]||0)+stp*(+b.getAttribute('data-d')));answer(st,k,v);box.querySelector('[data-qv-of="'+k+'"]').textContent=v}
    else{var k2=b.getAttribute('data-qk'),raw=b.getAttribute('data-qv'),v2=/^\d+$/.test(raw)?+raw:raw;answer(st,k2,v2);Array.prototype.forEach.call(box.querySelectorAll('[data-qk="'+k2+'"]'),function(x){x.setAttribute('aria-pressed',x===b)})}
    if(opt.onChange)opt.onChange(st)})}
var CSS=`
.pks{container-type:inline-size;min-width:0}
.pks-b{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:18px;align-items:start}
.pks-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:5px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:16px}
.pks-tabs button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 6px;border-radius:calc(var(--r-md) - 4px);font-size:14px;min-width:0;transition:background var(--t-2),box-shadow var(--t-2)}
.pks-tabs button b{font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.pks-tabs button span{font-size:13px;color:var(--mut)}
.pks-tabs button[aria-selected="true"]{background:var(--surface);box-shadow:0 1px 3px color-mix(in srgb,var(--ink) 12%,transparent),inset 0 0 0 1px var(--line)}
.pks-tabs button[aria-selected="true"] span{color:var(--acc)}
.pks-l{display:flex;flex-direction:column;gap:16px;min-width:0}
.pks-sw{animation:pksIn .4s var(--e-out) both}
.pks-d{min-width:0;animation:pksIn .5s var(--e-out) both;animation-delay:calc(var(--i,0)*45ms)}
.pks-d header{display:flex;align-items:center;gap:10px;margin-bottom:8px;min-width:0;flex-wrap:wrap}
.pks-d header b{font:750 15.5px var(--f-display);letter-spacing:-.01em}
.pks-di{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:var(--acc-pale);color:var(--acc);flex:none}.pks-di svg.i{width:17px;height:17px}
.pks-dn{font-size:13px;color:var(--mut);white-space:nowrap}
.pks-all{margin-left:auto;font-size:13px;font-weight:600;color:var(--acc-deep,var(--acc));padding:6px 8px;border-radius:8px;white-space:nowrap}.pks-all:hover{background:var(--acc-pale)}
.pks-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px}
.pks-it{display:flex;align-items:center;gap:11px;text-align:left;padding:11px 12px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);min-width:0;min-height:64px;transition:transform .35s var(--e-spring),box-shadow var(--t-2) var(--e-out),background var(--t-2) var(--e-out)}
.pks-it:hover{box-shadow:inset 0 0 0 1px var(--line-2)}
.pks-it.on{background:var(--surface);box-shadow:inset 0 0 0 2px var(--acc),0 8px 20px -14px color-mix(in srgb,var(--acc) 70%,transparent);transform:translateY(-2px)}
.pks-it.lk{cursor:default}.pks-it.lk.on{box-shadow:inset 0 0 0 1px var(--line-2);transform:none;background:var(--surface)}
.pks-ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;flex:none;background:var(--surface);color:var(--mut);box-shadow:inset 0 0 0 1px var(--line);transition:background var(--t-2),color var(--t-2)}
.pks-it.on .pks-ic{background:var(--acc-pale);color:var(--acc);box-shadow:none}
.pks-tx{flex:1;min-width:0}.pks-tx b{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14.5px;line-height:1.25}
.pks-tx small{display:block;font-size:13px;color:var(--mut);line-height:1.35;margin-top:2px}
.pks-bx{width:24px;height:24px;border-radius:8px;flex:none;box-shadow:inset 0 0 0 1.5px var(--line-2);display:grid;place-items:center;transition:background var(--t-2),box-shadow var(--t-2)}
.pks-it.on .pks-bx{background:var(--acc);box-shadow:none}
.pks-ck{width:16px;height:16px;fill:none;stroke:var(--on-acc,#fff);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .32s var(--e-out) .06s}
.pks-it.on .pks-ck{stroke-dashoffset:0}
.pks-lk{color:var(--mut);flex:none}
.pks-soon .pks-it.on{box-shadow:inset 0 0 0 2px var(--warn),0 8px 20px -14px color-mix(in srgb,var(--warn) 70%,transparent)}
.pks-soon .pks-it.on .pks-bx{background:var(--warn)}.pks-soon .pks-it.on .pks-ic{background:var(--warn-pale);color:var(--warn)}
.pks-sp{font-size:13.5px;color:var(--mut);margin:-2px 0 10px;line-height:1.45}
.pks-ru{display:flex;align-items:center;gap:14px;padding:14px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:10px}
.pks-ru b{display:block;font-size:15px}.pks-ru small{display:block;font-size:13px;color:var(--mut);margin-top:2px}.pks-ru .grow{min-width:0;flex:1}
.pks-mt{font-size:13.5px;color:var(--mut);padding:10px 8px;line-height:1.45}
.pks-p{position:sticky;top:0;border-radius:var(--r-lg);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);padding:12px;min-width:0}
.pks-ph{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:650;color:var(--mut);margin-bottom:10px}
.pks-dots{display:flex;gap:4px}.pks-dots i{width:7px;height:7px;border-radius:50%;background:var(--line-2)}
.pks-cnt{display:flex;align-items:baseline;gap:8px;padding:10px 12px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:10px}
.pks-cnt b{font:800 30px var(--f-display);letter-spacing:-.03em;color:var(--acc);min-width:1.4em;display:inline-block}
.pks-cnt b.bump{animation:pksBump .45s var(--e-spring)}
.pks-cnt span{font-size:13.5px;color:var(--ink-2)}
.pks-m{display:flex;flex-direction:column;gap:2px;max-height:430px;overflow:auto}
.pks-mg{font-size:13px;font-weight:700;color:var(--mut);margin:8px 6px 2px}
.pks-mi{flex:none;display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;font-size:13.5px;color:var(--ink);overflow:hidden;white-space:nowrap}
.pks-mi svg.i{width:16px;height:16px;color:var(--acc);flex:none}.pks-mi span{overflow:hidden;text-overflow:ellipsis}
.pks-mi.in{animation:pksAdd .55s var(--e-spring) both;background:var(--acc-pale)}
.pks-mi.out{animation:pksOut .4s var(--e-out) both;color:var(--mut)}
.pks-note{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--mut);line-height:1.4;margin-top:10px}.pks-note svg.i{flex:none;width:16px;height:16px;margin-top:1px}
.pks-qs{display:grid;gap:8px}
.pks-q{display:flex;align-items:center;gap:10px 16px;justify-content:space-between;flex-wrap:wrap;padding:12px 14px;border-radius:var(--r-md);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);animation:pksIn .45s var(--e-out) both;animation-delay:calc(var(--i)*40ms)}
.pks-q>span{font-size:14.5px;font-weight:550;flex:1 1 240px;min-width:0}
.pks-seg{display:flex;gap:4px;padding:3px;border-radius:12px;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);flex-wrap:wrap}
.pks-seg button{height:34px;padding:0 12px;border-radius:9px;font-size:14px;font-weight:600;color:var(--ink-2);transition:background var(--t-2),color var(--t-2)}
.pks-seg button[aria-pressed="true"]{background:var(--acc);color:var(--acc-ink)}
.pks-num{display:flex;align-items:center;gap:4px}.pks-num b{min-width:44px;text-align:center;font:800 18px var(--f-display)}
.pks-num button{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line)}
@keyframes pksIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes pksAdd{0%{opacity:0;max-height:0;padding-top:0;padding-bottom:0;transform:translateX(-8px)}60%{opacity:1;max-height:40px}100%{max-height:40px;transform:none}}
@keyframes pksOut{0%{opacity:1;max-height:40px}100%{opacity:0;max-height:0;padding-top:0;padding-bottom:0;transform:translateX(10px)}}
@keyframes pksBump{0%{transform:scale(1)}45%{transform:scale(1.25)}100%{transform:scale(1)}}
@container (max-width:720px){.pks-b{grid-template-columns:minmax(0,1fr)}.pks-p{order:-1;position:sticky;top:0;z-index:2;padding:6px 10px;display:flex;align-items:center;gap:10px;box-shadow:inset 0 0 0 1px var(--line),0 6px 14px -10px color-mix(in srgb,var(--ink) 30%,transparent);background:var(--surface)}.pks-p .pks-ph,.pks-p .pks-m,.pks-p .pks-note{display:none}.pks-cnt{margin:0;flex:1;padding:4px 8px;box-shadow:none}.pks-cnt b{font-size:24px}.pks-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}
.pks.rm *,.pks.rm{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){.pks *,.pks{animation:none!important;transition:none!important}}
`;
if(P.css)P.css(CSS);else{var st0=document.createElement('style');st0.textContent=CSS;document.head.appendChild(st0)}
P.setup={screens:S,domains:DOMS,soon:SOON,blank:blank,fromProfile:fromProfile,hardware:hardware,role:role,answer:answer,setOn:setOn,feats:feats,apply:apply,modulesOff:modulesOff,picker:picker,questions:questions,count:count};
})();

var NSZ=[['Jusqu’à 25 chevaux','Formule Essentiel, 59 € par mois'],['De 25 à 60 chevaux','Formule Club, 149 € par mois'],['Plus de 60 chevaux ou plusieurs activités','Formule Domaine, 289 € par mois']];
var NC={step:0,pf:'simple',size:1,hw:false,st:null,replay:false,prev:null,dir:'fwd'};
function ncProfiles(){return (P.profiles||[]).filter(function(p){return p.id!=='tout'})}
function ncReset(){NC.st=P.setup.fromProfile(NC.pf,NC.hw)}
var NCK='<svg class="pfn-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function newClubSheet(st){NC.step=st||0;NC.dir='fwd';
  var cp=P.profile();if(!NC.replay&&cp&&cp.id!=='tout')NC.pf=cp.id;if(!NC.st||st===0||st==null)ncReset();var pk=null;
  function body(){var st=['Votre club','Vos écrans','C’est prêt'];
   var h='<div class="pfn-st">'+st.map(function(t,i){return (i?'<span class="pfn-bar'+(i<=NC.step?' ok':'')+'"></span>':'')+'<span class="'+(i===NC.step?'on':i<NC.step?'ok':'')+'"><b>'+(i<NC.step?ICON('check'):i+1)+'</b>'+t+'</span>'}).join('')+'</div><div class="pfn-sw '+NC.dir+'">';
   if(NC.step===0){h+='<div class="pfn-blk"><div class="pfn-q">Quel club ressemble au vôtre ?</div><p class="s mut pfn-qs">Nous préparons le menu qui lui va. Vous choisirez ensuite chaque écran, un par un.</p><div class="pfn-ty">'+ncProfiles().map(function(p,i){return '<button data-pf="'+p.id+'" aria-pressed="'+(NC.pf===p.id)+'" style="--i:'+i+'"><span class="pfn-tyi">'+ICON(p.icon)+'</span><b>'+esc(p.label)+'</b><small>'+esc(p.sub)+'</small><span class="pfn-tick">'+NCK+'</span></button>'}).join('')+'</div></div>'+
     '<div class="pfn-blk" style="--i:6"><div class="pfn-q">Avez-vous du matériel connecté (caméras, capteurs) ?</div><div class="pfn-sz pfn-hw">'+[[0,'Non','Le plus courant. Rien à brancher.'],[1,'Oui, un peu ou beaucoup','Caméras de boxes, abreuvoirs, sondes, ceintures cardio']].map(function(o){return '<button data-hw="'+o[0]+'" aria-pressed="'+(NC.hw===!!o[0])+'"><b>'+o[1]+'</b><small>'+o[2]+'</small><span class="pfn-tick">'+NCK+'</span></button>'}).join('')+'</div>'+
     (NC.hw?'<div class="soonb pfn-hwn">'+ICON('clock','sm')+'<span><b>La liaison avec le matériel arrive bientôt</b>Stabl garde une place pour vos caméras et capteurs. Aujourd’hui aucune mesure n’est lue : rien d’inventé ne s’affichera.</span></div>':'')+'</div>'+
     '<div class="pfn-blk" style="--i:7"><div class="pfn-q">Quelques questions pratiques</div><p class="s mut pfn-qs">Chaque réponse règle des écrans précis, pour le gérant, l’équipe et les cavaliers. Vous verrez le résultat à l’étape suivante.</p><div data-pq></div></div>'}
   else if(NC.step===1){var p=ncProfiles().filter(function(x){return x.id===NC.pf})[0];
     h+='<div class="pfn-blk"><div class="pfn-q">Gardez les écrans utiles à votre club</div><p class="s mut pfn-qs">Proposé pour un <b>'+esc(p?p.label.toLowerCase():'club')+'</b> et vos réponses. Touchez un écran pour le retirer ou l’ajouter, vue par vue : le menu se met à jour.</p><div data-pks></div></div>'}
   else{var n=P.modsFor('gerant').length;
     h+='<div class="pfi-done pfn-done"><span class="ok">'+NCK+'<span class="strass"></span></span><div><h3 style="font-size:20px">Votre menu est en place</h3><div class="s mut"><b class="num" data-ncn>'+n+'</b> écrans dans le menu du gérant. Tout reste modifiable dans Réglages, Fonctions et modules. Il reste les 8 étapes de mise en route, environ 10 minutes.</div></div></div>'+
     (function(){var h=+NC.st.ans.horses||0,f=h>60||NC.pf==='domaine'?NSZ[2]:h>25?NSZ[1]:NSZ[0],nt=NC.st.notify.map(function(k){return (P.setup.soon.filter(function(x){return x[0]===k})[0]||[0,k])[1]});
       return '<div class="pfn-sum"><div class="pfn-sc"><small>Formule conseillée</small><b>'+f[1]+'</b><span class="xs mut">'+f[0]+'</span></div>'+(nt.length?'<div class="pfn-sc"><small>Nous vous préviendrons pour</small><b>'+esc(nt.join(', '))+'</b><span class="xs mut">Pas encore disponible : un e-mail quand c’est prêt.</span></div>':'')+'</div>'})()+
     '<div class="card flat list" style="margin-top:16px">'+OB.map(function(o,i){return '<div class="li pfn-li" style="--i:'+i+'">'+ICON(o[1])+'<div class="grow"><div class="t">Étape '+(i+1)+' · '+o[0]+'</div><div class="s">'+o[2]+'</div></div>'+(i===0?'<span class="chip acc dot">En premier</span>':'')+'</div>'}).join('')+'</div>'}
   return h+'</div>'}
  function foot(){return NC.step===0?'<button class="btn" data-c>Annuler</button><span class="grow"></span><button class="btn pri" data-n>Choisir mes écrans'+ICON('arrow','sm')+'</button>':NC.step===1?'<button class="btn" data-b>Retour</button><span class="grow"></span><span class="s mut hide-s" style="align-self:center" data-ncc>'+P.setup.count(NC.st)+' écrans</span><button class="btn pri" data-ap>'+ICON('check','sm')+'Appliquer</button>':'<button class="btn" data-c>Plus tard</button><span class="grow"></span><button class="btn pri" data-go1>Lancer les 8 étapes'+ICON('arrow','sm')+'</button>'}
  var sh=P.sheet({title:'Arrivée d’un nouveau club',icon:'onboarding',wide:true,body:function(b){b.innerHTML=body()},foot:foot()});
  var bd=sh.querySelector('.sb'),ft=sh.querySelector('.sf');if(ft)ft.classList.add('pfn-sf');sh.classList.add('pfn-sh');
  function mount(){var box=bd.querySelector('[data-pks]');if(box)pk=P.setup.picker(box,NC.st,{onChange:function(s){var c=ft.querySelector('[data-ncc]');if(c)c.textContent=P.setup.count(s)+' écrans'}});
    var qb=bd.querySelector('[data-pq]');if(qb)P.setup.questions(qb,NC.st)}
  function re(){bd.innerHTML=body();ft.innerHTML=foot();bd.scrollTop=0;mount()}
  mount();
  function press(sel,t){Array.prototype.forEach.call(bd.querySelectorAll(sel),function(x){x.setAttribute('aria-pressed',x===t)})}
  sh.addEventListener('click',function(e){var t=e.target.closest('button');if(!t||!sh.contains(t))return;
    if(t.hasAttribute('data-pf')){NC.pf=t.getAttribute('data-pf');press('[data-pf]',t);ncReset();var qb=bd.querySelector('[data-pq]');if(qb){var nq=qb.cloneNode(false);qb.parentNode.replaceChild(nq,qb);P.setup.questions(nq,NC.st)}}
        else if(t.hasAttribute('data-hw')){var v=t.getAttribute('data-hw')==='1';if(v!==NC.hw){NC.hw=v;P.setup.hardware(NC.st,v);NC.dir='none';var y=bd.scrollTop;bd.innerHTML=body();mount();bd.scrollTop=y}}
    else if(t.hasAttribute('data-n')){NC.step=1;NC.dir='fwd';re()}
    else if(t.hasAttribute('data-b')){NC.step=0;NC.dir='back';re()}
    else if(t.hasAttribute('data-c'))sh.close();
    else if(t.hasAttribute('data-ap')){if(!NC.replay){var fs={};P.FEATS.forEach(function(f){fs[f[0]]=P.store.get('feat:'+f[0],null)});NC.prev={profil:P.store.get('profil',''),feats:fs,elev:P.prefs.get('elevage',true),off:Object.keys(P.roles).reduce(function(o,r){o[r]=P.prefs.off(r).slice();return o},{}),ob:OB.map(function(o){return o.slice()})}}NC.replay=true;
      OB.forEach(function(o,i){o[3]=i===0?2:0;o[2]=['Nom, SIRET, affiliation','Carrières et manèges','Boxes et paddocks','Fiches et numéros SIRE','Cavaliers et familles','Forfaits et cartes','Inviter vos salariés','Carte et prélèvement'][i]});
      P.setup.apply(NC.st);NC.step=2;NC.dir='fwd';if(!sh.isConnected)newClubSheet(2);else re();P.toast('Menu appliqué : '+P.modsFor('gerant').length+' écrans actifs',{icon:'checkc'})}
    else if(t.hasAttribute('data-go1')){sh.close();P.rerender();setTimeout(function(){obSheet(0)},P.RM?0:300)}});
  return sh}
function endReplay(){var p=NC.prev;NC.replay=false;
  if(p){OB.forEach(function(o,i){o[2]=p.ob[i][2];o[3]=p.ob[i][3]});P.store.set('profil',p.profil);
    Object.keys(p.feats).forEach(function(k){if(p.feats[k]===null){try{localStorage.removeItem('piaffe:feat:'+k)}catch(e){}}else P.store.set('feat:'+k,p.feats[k])});
    P.prefs.set('elevage',p.elev);Object.keys(p.off).forEach(function(r){P.store.set('off:'+r,p.off[r])});P.renderShell()}
  NC.prev=null;P.toast('Retour à l’Écurie des Tilleuls, menu et étapes rétablis',{icon:'refresh'})}

/* Petites scènes dessinées pour chaque étape de la reprise (trait 1,8, couleurs des jetons) */
var WCAP=['D’où viennent vos données','Vos exports déposés','Chaque champ à sa place','Les doubles fusionnés','Essai à blanc, puis import'];
var WPIC=[
 '<svg viewBox="0 0 64 44" aria-hidden="true"><rect class="b" x="6" y="8" width="22" height="28" rx="5"/><rect class="b" x="36" y="8" width="22" height="28" rx="5"/><path class="a" d="M28 22h8"/><circle class="d" cx="17" cy="22" r="4"/><path class="s" d="M43 17h8M43 22h8M43 27h5"/></svg>',
 '<svg viewBox="0 0 64 44" aria-hidden="true"><rect class="b" x="14" y="10" width="24" height="28" rx="4" transform="rotate(-8 26 24)"/><rect class="b" x="24" y="6" width="24" height="30" rx="4"/><path class="s" d="M30 14h12M30 19h12M30 24h8"/><path class="a" d="M48 30v8M44 34l4 4 4-4"/></svg>',
 '<svg viewBox="0 0 64 44" aria-hidden="true"><rect class="b" x="6" y="8" width="16" height="28" rx="4"/><rect class="b" x="42" y="8" width="16" height="28" rx="4"/><path class="a" d="M22 15c10 0 10 14 20 14M22 29c10 0 10-14 20-14"/><circle class="d" cx="14" cy="15" r="2.500"/><circle class="d" cx="50" cy="29" r="2.500"/></svg>',
 '<svg viewBox="0 0 64 44" aria-hidden="true"><rect class="b" x="10" y="10" width="26" height="22" rx="5"/><rect class="b" x="26" y="14" width="26" height="22" rx="5"/><circle class="d" cx="39" cy="25" r="5"/><path class="s" d="M16 17h8"/></svg>',
 '<svg viewBox="0 0 64 44" aria-hidden="true"><rect class="b" x="16" y="5" width="32" height="34" rx="5"/><path class="s" d="M22 13h20M22 18h14"/><path class="a" d="M24 27l5 5 11-10"/></svg>'];
function renderImport(el,ctx){
  MAPS=MAPS||maps();
  if(ctx.params.src){var m={'kavalog':'kavalog','equimondo':'equimondo','excel-et-csv':'excel','photos-et-pdf':'photo'}[ctx.params.src]||(/ffe/.test(ctx.params.src)?'ffe':'autre');IM.src=m;IM.step=0;delete ctx.params.src}
  var done=OB.filter(function(o){return o[3]===1}).length,WS=['Source','Fichiers','Colonnes','Doublons','Rapport'];
  el.innerHTML=U.ph('Arrivée et reprise des données','Reprenez vos adhérents, vos chevaux et vos factures sans rien ressaisir. Stabl lit vos fichiers, vous validez.','<button class="btn" data-do="new">'+ICON('onboarding','sm')+'Rejouer l’arrivée d’un nouveau club</button><button class="btn hide-s" data-do="help">'+ICON('phone','sm')+'Se faire accompagner</button>')+
   '<div class="stack'+(X.q?'':' rise')+'" style="--g:14px"><div class="card pfi-ob">'+(window.ILLU?'<div class="pfi-van">'+ILLU.van({size:null})+'</div>':'')+'<div class="hrow" style="--g:14px">'+U.ring(Math.round(done/8*100),done+'/8',done===8?'var(--ok)':'var(--acc)',58)+'<div><div class="b" style="font-size:15.5px">'+(NC.replay?'Mise en route d’un nouveau club':'Mise en route des Tilleuls')+'</div><div class="s mut">'+(done===8?'Tout est prêt. Bienvenue dans Stabl.':'Il reste '+(8-done)+' étape'+(8-done>1?'s':'')+', environ 10 minutes')+'</div></div></div>'+
     '<div class="pfi-steps scroll-x">'+OB.map(function(o,i){return '<button class="pfi-s '+(o[3]===1?'ok':o[3]===2?'cur':'')+'" data-ob="'+i+'" title="'+o[0]+' : '+o[2]+'"><span class="c">'+(o[3]===1?ICON('check'):i+1)+'</span>'+o[0]+'<small>'+o[2]+'</small></button>'}).join('')+'</div></div>'+
   (NC.replay?'<div class="pfn-banner">'+ICON('onboarding','sm')+'<span class="grow">Vous rejouez l’arrivée d’un nouveau club : menu choisi, '+OB.filter(function(o){return o[3]===1}).length+' étape'+(OB.filter(function(o){return o[3]===1}).length>1?'s':'')+' sur 8 faite'+(OB.filter(function(o){return o[3]===1}).length>1?'s':'')+'.</span><button class="btn sm" data-do="again">Modifier le menu</button><button class="btn sm pri" data-do="end">Revenir aux Tilleuls</button></div>':'')+
   '<div class="pfi-lay"><div class="card" data-wiz><div class="pfi-wh scroll-x">'+WS.map(function(w,i){var k=i===IM.step?'on':i<IM.step?'ok':'';return '<span class="pfi-ws '+k+'"><span class="pfi-pic">'+WPIC[i]+'</span><span class="pfi-wt"><span class="pf-step '+k+'">'+(i<IM.step?ICON('check'):i+1)+'</span>'+w+'</span><small>'+WCAP[i]+'</small></span>'}).join('')+'</div><div class="pfi-wb" data-wb>'+stepHTML(ctx)+'</div><div class="pfi-wf">'+footHTML()+'</div></div>'+
   '<div class="stack" style="--g:14px"><div class="card pad stack" style="--g:12px"><div class="hrow" style="--g:12px;align-items:flex-start"><div class="pfi-mini" style="width:92px;flex:none"><i style="width:70%"></i><i style="width:90%"></i><i style="width:55%"></i><i style="width:80%"></i></div><div><div class="b">Un tableau papier ?</div><div class="s mut">Prenez-le en photo. Stabl lit l’écriture, vous corrigez ce qui est incertain.</div></div></div><button class="btn block" data-do="photo">'+ICON('camera','sm')+'Lire une photo ou un PDF</button></div>'+
    '<div class="card pad stack" style="--g:12px"><div class="hrow" style="--g:12px"><span class="av lg" style="--c:var(--c6)">ML</span><div><div class="b">Marion vous accompagne</div><div class="s mut">Reprise faite avec vous, incluse dans l’abonnement</div></div></div><div class="pfi-hb"><button class="btn sm" data-do="help2">'+ICON('calendar_add','sm')+'Prendre rendez-vous</button><button class="btn sm" data-chat>'+ICON('chat','sm')+'Lui écrire</button></div></div>'+
    '<div class="card"><div class="ch" style="padding-bottom:4px"><h3>Imports précédents</h3><span class="xs mut">Annulables 30 jours</span></div><div class="list">'+LOTS.map(function(l,i){return '<div class="li" style="align-items:flex-start"><div class="grow"><div class="t" style="font-size:13px">'+l.t+'</div><div class="xs mut" style="margin-top:2px"><span class="pf-mono" style="font-size:13px">'+l.id+'</span> · '+l.n+' · '+l.d+'</div></div><button class="btn sm ghost" data-lot="'+i+'" title="Annuler cet import en bloc">Annuler</button></div>'}).join('')+'</div></div></div></div></div>';
  var wb=$('[data-wb]',el),q=function(s){return el.querySelector(s)};
  function setStep(n){IM.step=n;var v=el.closest('.view'),y=v.scrollTop;X.quiet();v.style.scrollBehavior='auto';v.scrollTop=Math.min(y,260);v.style.scrollBehavior=''}
  on(el,'[data-ob]',function(b){obSheet(+b.getAttribute('data-ob'))});
  q('[data-do="help"]').onclick=helpSheet;q('[data-do="new"]').onclick=function(){newClubSheet()};if(q('[data-do="again"]'))q('[data-do="again"]').onclick=function(){newClubSheet(0)};if(q('[data-do="end"]'))q('[data-do="end"]').onclick=endReplay;q('[data-do="help2"]').onclick=helpSheet;q('[data-do="photo"]').onclick=photoSheet;
  q('[data-chat]').onclick=function(){P.toast('Message envoyé à Marion, elle répond en moyenne en 12 minutes',{icon:'chat'})};
  on(el,'[data-lot]',function(b){var i=+b.getAttribute('data-lot'),l=LOTS[i];LOTS.splice(i,1);P.rerender();P.toast('Import '+l.id+' annulé : '+l.n+' retirées',{undo:function(){LOTS.splice(i,0,l);P.rerender()}})});
  on(el,'[data-prev]',function(){setStep(IM.step-1)});
  on(el,'[data-rej]',function(){XF('csv','lignes-a-corriger.csv',[['Fichier et ligne','Problème'],['Adhérents, ligne 47','Date de naissance impossible : 31/02/2011'],['Adhérents, ligne 92','E-mail sans arobase : paul.girardexemple.fr'],['Factures, ligne 131','Client introuvable : ECURIE DU PARC']],'Les 3 lignes à corriger sont téléchargées')});
  if(IM.step===0){
    on(el,'[data-src]',function(b){IM.src=b.getAttribute('data-src');$$('[data-src]',el).forEach(function(x){x.setAttribute('aria-pressed',x===b)});if(IM.src==='photo')photoSheet()});
    var dr=q('[data-drop]');dr.onclick=function(){setStep(1)};on(el,'[data-ex]',function(b,e){e.stopPropagation();setStep(1)});
    dr.ondragover=function(e){e.preventDefault();dr.classList.add('over')};dr.ondragleave=function(){dr.classList.remove('over')};dr.ondrop=function(e){e.preventDefault();setStep(1)};
    q('[data-tpl]').onclick=function(){P.sheet({title:'Modèles de fichiers Stabl',icon:'download',body:'<p class="s mut" style="margin-bottom:14px">Des tableaux prêts à remplir, avec un onglet d’exemples. Utiles si votre ancien logiciel n’exporte rien.</p><div class="card list">'+['Adhérents, familles et payeurs','Chevaux et propriétaires','Forfaits, cartes en cours et soldes','Reprises et inscriptions','Factures ouvertes','Salariés','Historique de santé des chevaux'].map(function(t){return '<button class="li click pf-tap" data-dl style="width:100%;text-align:left">'+ICON('grid')+'<div class="grow t">'+t+'</div><span class="xs mut">Excel</span>'+ICON('download','sm')+'</button>'}).join('')+'</div>'});on(sheet(),'[data-dl]',function(b){var t=b.querySelector('.t').textContent,H={adh:['Nom','Prénom','Date de naissance','E-mail','Téléphone','Galop','Licence FFE','Forfait'],che:['Nom','SIRE','Race','Sexe','Année de naissance','Propriétaire','Box'],fac:['Numéro','Date','Client','Objet','Montant TTC','État']},k=/cheva|sant/i.test(t)?'che':/factur|paiem/i.test(t)?'fac':'adh';XF('csv','modele-'+P.xname(t)+'.csv',[H[k]],'Modèle « '+t+' » téléchargé')})};
  }
  if(IM.step===1){var nx=q('[data-next]'),alive=function(){return wb.isConnected},T=P.RM?0:1;
    FILES.forEach(function(f,i){var row=wb.querySelector('[data-f="'+i+'"]'),p=0;setTimeout(function tick(){if(!alive())return;p=Math.min(100,p+(P.RM?100:22+i*6));row.querySelector('.bar i').style.setProperty('--v',p+'%');row.querySelector('[data-fs]').textContent=p<100?p+' %':F.num(f[2])+' lignes';if(p<100)setTimeout(tick,150);else row.querySelector('[data-fok]').innerHTML='<span class="okc">'+ICON('checkc')+'</span>'},T*(200+i*260))});
    MAPS[0].slice(0,5).forEach(function(c,i){setTimeout(function(){if(!alive())return;wb.querySelector('[data-m="'+i+'"]').innerHTML='<span class="chip acc">'+FIELDS[c[2]]+'</span>'},T*(1300+i*330))});
    setTimeout(function(){if(!alive())return;wb.querySelector('.pfi-scan').classList.add('done');wb.querySelector('[data-at]').textContent='29 colonnes reconnues sur 31';wb.querySelector('[data-as]').textContent='dans 3 fichiers, '+F.num(NL)+' lignes';wb.querySelector('[data-an]').innerHTML='<span class="okc b">Analyse terminée.</span> Encodage Windows-1252, séparateur point-virgule, dates au format jour/mois/année.';nx.disabled=false},T*3100);
    nx.onclick=function(){setStep(2)};
  }
  if(IM.step===2){on(el,'[data-file]',function(b){IM.file=+b.getAttribute('data-file');setStep(2)});
    on(el,'[data-mp]',function(b){var c=MAPS[IM.file][+b.getAttribute('data-mp')];c[2]=b.selectedIndex;c[3]=100;c[4]=null;P.toast(c[0]+' sera rangé dans « '+b.value+' »');setStep(2)},'change');
    q('[data-next]').onclick=function(){setStep(3)}}
  if(IM.step===3){on(el,'[data-dv]',function(b){IM.dup[+b.getAttribute('data-dp')]=b.getAttribute('data-dv')});
    /* la valeur du segment est portée par data-dv, on la relit à chaque clic */
    $$('.pfi-dupf .seg',el).forEach(function(sg,i){$$('button',sg).forEach(function(b,k){b.setAttribute('data-dp',i);b.setAttribute('data-dv',['f','c','i'][k]);b.setAttribute('aria-selected',IM.dup[i]===['f','c','i'][k])})});
    q('[data-allf]').onclick=function(){IM.dup[0]='f';IM.dup[1]='f';setStep(3);P.toast('2 doublons certains seront fusionnés')};
    q('[data-next]').onclick=function(){IM.ran=false;setStep(4)}}
  if(IM.step===4&&!IM.ran){var log=q('[data-log]'),L=[['Adhérents et familles','148 / 148'],['Chevaux',NH+' / '+NH],['Forfaits et soldes','6 forfaits, 14 cartes'],['Factures','1 240 / 1 240'],['Regroupement des familles','61 familles'],['Contrôle final','aucune erreur']],k=0;
    (function nxt(){if(!log.isConnected)return;if(k<L.length){var d=document.createElement('div');d.innerHTML=L[k][0]+' … <b>'+L[k][1]+'</b>';log.appendChild(d);k++;var p=Math.round(k/L.length*100);q('[data-rb]').style.setProperty('--v',p+'%');q('[data-rp]').textContent=p+' %';setTimeout(nxt,P.RM?0:430)}else setTimeout(function(){if(!log.isConnected)return;IM.ran=true;LOTS.unshift({id:'IMP-1117-01',t:'Adhérents, chevaux et factures depuis Kavalog',n:F.num(NL)+' lignes',d:'aujourd’hui',who:'Claire Dumont',left:30});setStep(4)},P.RM?0:500)})()}
  if(IM.step===4&&IM.ran){q('[data-undo]').onclick=function(){IM.step=0;IM.ran=false;var i=LOTS.findIndex(function(l){return l.id==='IMP-1117-01'});if(i>=0)LOTS.splice(i,1);P.rerender();P.toast('Import annulé en bloc : '+F.num(NL)+' lignes retirées',{icon:'refresh'})};
    q('[data-again]').onclick=function(){IM.step=0;IM.ran=false;P.rerender()};q('[data-see]').onclick=function(){go('adherents',{},'Adhérents')}}
  if(ctx.params.do){var d=ctx.params.do;delete ctx.params.do;setTimeout(function(){var b=el.querySelector('[data-do="'+d+'"]');if(b)b.click()},80)}
}
P.mod({id:'import',role:'gerant',group:'Plateforme',title:'Import et arrivée',icon:'import',n:30,phoneTitle:'Import',short:'Import',badge:function(){var n=OB.filter(function(o){return o[3]!==1}).length;return n?{v:n}:null},render:renderImport});
P.pf.IM=IM;P.pf.helpSheet=helpSheet;
})();

/* =====================================================================
   Écran · Réglages et personnalisation
   ===================================================================== */
(function(){
var D=P.D,F=P.fmt,U=P.ui,$=P.$,$$=P.$$,esc=F.esc,X=P.pf,on=X.on,lg=X.lg,sheet=X.sheet;
P.css(`
.pfr-lay{display:grid;grid-template-columns:228px minmax(0,1fr);gap:22px;align-items:start}
.pfr-nav{display:flex;flex-direction:column;gap:2px;position:sticky;top:0}
.pfr-nb{display:flex;align-items:center;gap:10px;height:38px;padding:0 10px;border-radius:var(--r-sm);font-size:13.5px;font-weight:500;color:var(--ink-2);text-align:left;white-space:nowrap;transition:background var(--t-1)}
.pfr-nb:hover{background:var(--bg-2)}
.pfr-nb svg.i{color:var(--mut)}
.pfr-nb[aria-current="true"]{background:var(--surface);box-shadow:inset 0 0 0 1px var(--line),var(--shadow-1);color:var(--ink);font-weight:600}
.pfr-nb[aria-current="true"] svg.i{color:var(--acc)}
.pfr-ng{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mut-2);padding:12px 10px 4px}
.pfr-ng:first-child{padding-top:0}
.pfr-h{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pfr-h h2{font-size:22px;letter-spacing:-.03em}
.pfr-h p{color:var(--mut);font-size:13.5px;margin-top:4px;max-width:66ch}
.pff{padding:22px;display:flex;flex-direction:column;gap:18px;margin-bottom:22px;overflow:hidden}
.pff-top{display:flex;gap:16px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.pff-ttl{display:flex;gap:14px;align-items:flex-start;min-width:0;flex:1 1 320px}
.pff-ttl h3{font:800 20px var(--f-display);letter-spacing:-.02em;margin:2px 0 4px}
.pff-ttl p{font-size:14.5px;line-height:1.5;color:var(--ink-2);margin:0;max-width:62ch}
.pff-type{display:flex;align-items:center;gap:12px;min-width:0;flex:0 1 330px;padding:10px 14px 10px 10px;border-radius:var(--r-md);background:var(--acc-pale);box-shadow:inset 0 0 0 1px var(--acc-line,var(--line));text-align:left;transition:box-shadow var(--t-2) var(--e-out),transform var(--t-2) var(--e-out)}
.pff-type:hover{box-shadow:inset 0 0 0 2px var(--acc)}.pff-type:active{transform:scale(.985)}
.pff-type small{display:block;font-size:13px;color:var(--mut)}.pff-type b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pff-type .grow{min-width:0}
.pff-chg{display:inline-flex;align-items:center;gap:4px;font-size:13.5px;font-weight:650;color:var(--acc-deep,var(--acc));flex:none}
.pff-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:10px;align-items:start}
.pff-f{display:flex;align-items:center;gap:12px;padding:14px;border-radius:var(--r-md);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line);min-width:0;transition:background var(--t-3) var(--e-out),box-shadow var(--t-3) var(--e-out)}
.pff-f.on{background:var(--surface);box-shadow:inset 0 0 0 1.5px var(--acc-line,var(--acc))}
.pff-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--surface);color:var(--mut);box-shadow:inset 0 0 0 1px var(--line);transition:background var(--t-3) var(--e-out),color var(--t-3) var(--e-out),transform .45s var(--e-spring)}
.pff-f.on .pff-ic{background:var(--acc-pale);color:var(--acc);box-shadow:none;transform:scale(1.06)}
.pff-tx{flex:1;min-width:0}.pff-n{font-weight:650;font-size:15px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.pff-d{font-size:13px;color:var(--mut);line-height:1.4;margin-top:2px}
.pff-foot{display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap;padding-top:14px;border-top:1px solid var(--line)}
.pff-cnt{font-size:14px;color:var(--ink-2);flex:none}.pff-cnt b{font:800 20px var(--f-display);color:var(--ink);margin-right:4px;display:inline-block}
.pff-bump{animation:pffBump .6s var(--e-spring)}
@keyframes pffBump{0%{transform:scale(1)}40%{transform:scale(1.35);color:var(--acc)}100%{transform:scale(1)}}
.pff-fx{display:flex;gap:6px;flex-wrap:wrap;min-width:0}
.pff-chip{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px 0 7px;border-radius:999px;font-size:13px;font-weight:600;animation:pffIn .5s var(--e-spring) both;animation-delay:calc(var(--i)*70ms)}
.pff-chip svg.i{width:15px;height:15px}
.pff-chip.add{background:var(--ok-pale);color:var(--ok)}.pff-chip.rem{background:var(--surface-2);color:var(--mut);text-decoration:line-through;box-shadow:inset 0 0 0 1px var(--line)}
@keyframes pffIn{from{opacity:0;transform:translateY(6px) scale(.9)}to{opacity:1;transform:none}}
.nv.pff-new{animation:pffNav 2.2s var(--e-out)}
@keyframes pffNav{0%{background:var(--acc-pale);box-shadow:inset 0 0 0 2px var(--acc)}70%{background:var(--acc-pale);box-shadow:inset 0 0 0 2px transparent}100%{background:transparent}}
.pfr-gh2{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 12px}.pfr-gh2 h3{font:800 17px var(--f-display)}
@container main (max-width:760px){.pff{padding:16px}.pff-type{flex:1 1 100%}.pff-g{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.pff-chip,.nv.pff-new,.pff-bump{animation:none}}
.pfr-r{display:flex;align-items:center;gap:14px;padding:13px 16px;min-width:0;min-height:60px}
.pfr-r+.pfr-r{border-top:1px solid var(--line)}
.pfr-r .t{font-weight:600;font-size:13.5px}.pfr-r .d{font-size:13px;color:var(--mut);margin-top:1px}
.pfr-r .ctl{flex:none;display:flex;align-items:center;gap:8px}
.pfr-r select.in{width:auto;min-width:150px;height:34px;font-size:13px}
.pfr-gh{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);padding:12px 16px 8px;background:var(--surface-2);border-top:1px solid var(--line);display:flex;justify-content:space-between}
.card>.pfr-gh:first-child{border-top:0;border-radius:var(--r-lg) var(--r-lg) 0 0}
.pfr-2{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:14px;align-items:start}
.pfr-prev{position:sticky;top:0;padding:14px}
.pfr-mn{display:flex;align-items:center;gap:9px;height:30px;padding:0 8px;border-radius:8px;font-size:13px;font-weight:500;color:var(--ink-2);animation:fade var(--t-3) var(--e-out) both}
.pfr-mn svg.i{width:15px;height:15px;color:var(--mut)}
.pfr-mn.on{background:var(--acc-pale);font-weight:600;color:var(--ink)}.pfr-mn.on svg.i{color:var(--acc)}
.pfr-mg{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mut-2);padding:10px 8px 3px}
.pfr-mx{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}
.pfr-mx th{font-size:13px;font-weight:600;color:var(--ink-2);padding:10px 4px;text-align:center;white-space:nowrap;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--surface)}
.pfr-mx th small{display:block;font-weight:500;color:var(--mut);font-size:13px}
.pfr-mx th:first-child,.pfr-mx td:first-child{text-align:left;padding-left:16px}
.pfr-mx td{padding:5px 4px;border-bottom:1px solid var(--line);text-align:center}
.pfr-mx tr:last-child td{border-bottom:0}
.pfr-mx tr.g td{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);background:var(--surface-2);padding:8px 16px}
.pfr-lv{display:inline-flex;align-items:center;justify-content:center;min-width:70px;height:26px;padding:0 8px;border-radius:7px;font-size:13px;font-weight:600;color:var(--mut-2);transition:background var(--t-2),color var(--t-2),transform var(--t-1) var(--e-out)}
.pfr-lv:active{transform:scale(.94)}
.pfr-lv:hover{background:var(--bg-2)}
.pfr-lv.l1{background:var(--bg-2);color:var(--ink-2)}.pfr-lv.l2{background:var(--acc-pale);color:var(--acc)}.pfr-lv.l3{box-shadow:inset 0 0 0 1px var(--line-2);color:var(--ink-2)}
.pfr-sw{width:34px;height:34px;border-radius:50%;background:var(--c);display:grid;place-items:center;color:var(--surface);transition:transform var(--t-2) var(--e-spring);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--ink) 8%,transparent)}
.pfr-sw:hover{transform:scale(1.08)}
.pfr-sw svg.i{opacity:0;width:16px;height:16px;stroke-width:2.6}
.pfr-sw[aria-pressed="true"]{box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--c)}.pfr-sw[aria-pressed="true"] svg.i{opacity:1}
.pfr-ph{--pc:var(--c1);width:100%;border-radius:26px;background:var(--bg);box-shadow:0 0 0 6px var(--ink),var(--shadow-2);overflow:hidden;display:flex;flex-direction:column}
.pfr-ph .hd{padding:26px 16px 14px;background:var(--pc);color:var(--acc-ink);transition:background var(--t-3) var(--e-out)}
.pfr-ph .hd small{opacity:.85;font-size:13px}
.pfr-ph .bd{padding:12px;display:flex;flex-direction:column;gap:8px}
.pfr-ph .cta{height:34px;border-radius:9px;background:var(--pc);color:var(--acc-ink);font-size:13px;font-weight:600;display:grid;place-items:center;transition:background var(--t-3) var(--e-out)}
.pfr-ph .tb{display:grid;grid-template-columns:repeat(4,1fr);padding:8px 8px 12px;border-top:1px solid var(--line);background:var(--surface)}
.pfr-ph .tb span{display:grid;place-items:center;color:var(--mut-2)}.pfr-ph .tb span:first-child{color:var(--pc)}
.pfr-logo{width:64px;height:64px;border-radius:16px;background:var(--navy);display:grid;place-items:center;flex:none}
.pfr-pu{display:flex;align-items:flex-start;gap:14px;padding:16px;flex-wrap:wrap}
.pfr-pu>.grow{min-width:min(100%,240px)}
.pfr-pui{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:var(--acc-pale);color:var(--acc);flex:none}
.pfr-ch .tag.pfr-off{opacity:.45;cursor:not-allowed}
.pfr-ch{display:flex;gap:6px;flex:none}
.pfr-ch .tag{width:64px;height:34px;padding:0;justify-content:center}
.pfr-ch .tag[aria-pressed="true"]{background:var(--acc-pale);color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc-line)}
.pfr-cl{display:none}
.pfr-chh{display:flex;gap:6px;flex:none;font-size:13px;font-weight:600;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
.pfr-chh span{width:64px;text-align:center}
.pfr-plan{padding:16px;border-radius:var(--r-lg);box-shadow:inset 0 0 0 1px var(--line);display:flex;flex-direction:column;gap:10px;text-align:left;transition:box-shadow var(--t-2)}
.pfr-plan[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--acc);background:var(--acc-pale)}
.pfr-plan .pr{font:700 26px/1 var(--f-display);letter-spacing:-.03em}
.pfr-plan .pr small{font:500 13px var(--f-text);color:var(--mut);letter-spacing:0}
.pfr-stp{display:flex;align-items:center;gap:2px;border-radius:var(--r-sm);box-shadow:inset 0 0 0 1px var(--line-2);padding:2px}
.pfr-stp b{min-width:34px;text-align:center;font-variant-numeric:tabular-nums;font-size:13.5px}
@container main (max-width:1100px){.pfr-lay{grid-template-columns:minmax(0,1fr);gap:14px}.pfr-nav{flex-direction:row;overflow-x:auto;scrollbar-width:none;position:static;padding:2px;margin:-2px}.pfr-ng{display:none}.pfr-nb{flex:none;height:36px}}
@container main (max-width:860px){.pfr-2{grid-template-columns:minmax(0,1fr)}.pfr-prev{display:none}.pfr-prev.keep{display:block;position:static;max-width:300px;margin:0 auto}}
@container main (max-width:760px){
 .pfr-h h2{font-size:19px}.pfr-r{padding:12px 14px}.pfr-r.col{flex-direction:column;align-items:stretch;gap:8px}.pfr-r.col .ctl{justify-content:flex-start}
 .pfr-r.col select.in{width:100%}.pfr-chh{display:none}.pfr-ch{width:100%}.pfr-ch .tag{flex:1;width:auto;height:44px;flex-direction:column;gap:2px;font-size:13px}.pfr-ch .pfr-cl{display:block}.pfr-nb{height:40px}
}
`);

/* ---------- Catalogue des écrans par vue (titres de secours si un lot n’est pas chargé) ---------- */
var CAT={gerant:[['cockpit','Aujourd’hui','today','Pilotage','Le résumé du matin et les actions prêtes',1],['rapports','Rapports','report','Pilotage','Chiffre d’affaires, remplissage, tendances'],
  ['chevaux','Chevaux','horse','Écurie','Fiches, propriétaires, charge de travail'],['ecurie3d','Écurie 3D','cube','Écurie','Le plan des boxes en direct'],['cameras','Caméras','camera','Écurie','Direct des boxes, bientôt'],['soins','Soins','care','Écurie','Vaccins, maréchal, registre d’élevage'],['elevage','Élevage','heart','Écurie','Suivi des juments, saillies, poulinage. Ajoute l’onglet Reproduction aux fiches des juments.',0,1],['alimentation','Alimentation','feed','Écurie','Rations et stocks'],['entretien','Entretien','upkeep','Écurie','Tâches, matériel, installations'],
  ['planning','Planning','planning','Club','Reprises, stages, montoir'],['adherents','Adhérents','members','Club','Familles, forfaits, licences'],['pensions','Pensions','owner','Club','Pensions et demi-pensions'],['coachs','Coachs','coach','Club','Coachs extérieurs réservables'],['competitions','Concours','compet','Club','Engagements, transport, résultats'],['boutique','Boutique','shop','Club','Vente en ligne et caisse'],['communication','Communication','chat','Club','Messages et e-mails, SMS bientôt'],
  ['facturation','Facturation','invoice','Finances','Factures, paiements, relances'],['compta','Comptabilité','accounting','Finances','Exports FEC, pointage, banque bientôt'],['contrats','Contrats','contract','Finances','Signature en ligne avec date et empreinte'],
  ['equipe','Équipe','team','Équipe','Plannings, pointages, congés'],
  ['assistant','Stabl AI','assistant','Plateforme','Questions, actions et automatisations'],['connecteurs','Connecteurs','plug','Plateforme','MCP, API et outils reliés'],['import','Import et arrivée','import','Plateforme','Reprise des données'],['reglages','Réglages','settings','Plateforme','Cet écran',1]],
 employe:[['emp-jour','Ma journée','today','Ma journée','Ce que je dois faire maintenant',1],['emp-tournee','Tournée','route','Ma journée','La tournée des boxes, dans l’ordre'],['emp-planning','Planning','planning','Ma journée','Mes reprises et mes horaires'],['emp-chevaux','Chevaux','horse','Écurie','Les fiches, en lecture rapide'],['emp-soins','Soins','care','Écurie','Soins à faire et à noter'],['emp-signaler','Signaler','alert','Écurie','Un problème, avec photo'],['emp-pointage','Pointage','clockin','Moi','Arrivée, départ, pauses'],['emp-messages','Messages','chat','Moi','L’équipe et les familles'],['emp-conges','Congés','holiday','Moi','Demandes et soldes']],
 adherent:[['adh-accueil','Accueil','today','Moi','Mes prochaines reprises',1],['adh-reserver','Réserver','planning','Équitation','Reprises, stages, rattrapages'],['adh-coachs','Coachs','coach','Équitation','Réserver un coach'],['adh-concours','Concours','compet','Équitation','Engagements et covoiturage'],['adh-progression','Progression','trend','Équitation','Galops et objectifs'],['adh-cheval','Mon cheval','horse','Cheval','Soins et journal'],['adh-demipension','Demi-pension','owner','Cheval','Offres et planning partagé'],['adh-paiements','Paiements','card','Compte','Factures et moyens de paiement'],['adh-contrats','Contrats','contract','Compte','Documents à signer'],['adh-messages','Messages','chat','Compte','Le club et mon moniteur'],['adh-profil','Profil','user','Compte','Mes informations']],
 coach:[['coach-agenda','Agenda','planning','Coaching','Mes cours et réservations',1],['coach-eleves','Élèves','members','Coaching','Suivi et notes de séance'],['coach-dispo','Disponibilités','clock','Coaching','Mes créneaux réservables'],['coach-concours','Concours','compet','Coaching','Mes élèves engagés'],['coach-revenus','Revenus','euro','Compte','Encaissements et factures'],['coach-profil','Profil','user','Compte','Ma page publique']]};
var RL={gerant:'Gérant',employe:'Employé',adherent:'Adhérent',coach:'Coach'};
/* Tous les écrans réels de la vue, dans l’ordre du menu (P.modsFor), décrits par CAT ou le catalogue d’arrivée (P.setup.screens) :
   aucun écran du menu ne manque ici, et le compte affiché est celui du menu. */
function cat(role){var C=CAT[role]||[],SC=(P.setup&&P.setup.screens)||[],out=[];
  function info(id){return C.filter(function(c){return c[0]===id})[0]||SC.filter(function(c){return c[0]===id})[0]||null}
  P.modsFor(role,true).forEach(function(m){var c=info(m.id);out.push({id:m.id,title:m.title,icon:m.icon,group:m.group||(c&&c[3])||'',d:(c&&c[4])||m.sub||'',lock:!!(c&&c[5]),sub:false});
    C.forEach(function(x,i){if(x[6]&&C[i-1]&&C[i-1][0]===m.id)out.push({id:x[0],title:x[1],icon:x[2],group:m.group||x[3],d:x[4],lock:!!x[5],sub:true})})});
  return out}
function isOn(m,off){return off.indexOf(m.id)<0&&(m.id!=='elevage'||P.prefs.get('elevage',true)!==false)}
var PRESETS=[['Centre équestre complet',[]],['Écurie de propriétaires',['planning','coachs','competitions','boutique','adherents']],['Poney-club',['pensions','ecurie3d','coachs','compta']]];

/* ---------- Rôles et droits ---------- */
var ROLES=[['Gérant','1'],['Moniteur','3'],['Soigneur','2'],['Accueil','1'],['Comptable','1'],['Coach ext.','4'],['Propriétaire','12'],['Adhérent','136']];
var RIGHTS=D.pfRights=D.pfRights||[
 ['Chevaux','Fiches des chevaux',[2,1,2,1,0,3,3,0]],['Chevaux','Santé et registre d’élevage',[2,1,2,0,0,0,3,0]],['Chevaux','Rations et stocks',[2,0,2,0,0,0,1,0]],['Chevaux','Caméras des boxes',[2,0,1,0,0,0,3,0]],
 ['Club','Planning et reprises',[2,2,1,2,0,3,1,1]],['Club','Adhérents et familles',[2,1,0,2,0,3,0,3]],['Club','Concours et engagements',[2,2,0,1,0,3,3,3]],['Club','Messages aux familles',[2,2,0,2,0,3,0,0]],
 ['Finances','Factures et paiements',[2,0,0,2,1,3,3,3]],['Finances','Comptabilité et banque',[2,0,0,0,2,0,0,0]],['Finances','Contrats et signatures',[2,0,0,1,1,3,3,3]],
 ['Équipe','Plannings et pointages',[2,3,3,3,0,0,0,0]],['Équipe','Salaires et contrats de travail',[2,0,0,0,1,0,0,0]],
 ['Plateforme','Assistant IA et connecteurs',[2,1,1,1,0,0,0,0]],['Plateforme','Réglages du club',[2,0,0,0,0,0,0,0]]];
var LV=['Aucun','Voir','Modifier','Les siens'];
var TARIFS=D.pfTarifs=D.pfTarifs||D.forfaits.filter(function(f){return f.price}).map(function(f){return {n:f.name,k:{annuel:'Forfait',carte:'Carte',trimestre:'Forfait',demi:'Pension'}[f.kind],p:f.price,u:f.kind==='demi'?'par mois':f.kind==='trimestre'?'par trimestre':f.kind==='carte'?'la carte':'par an',tva:f.kind==='demi'?20:5.5,web:true}}).concat([
 {n:'Pension complète en box',k:'Pension',p:520,u:'par mois',tva:20,web:false},{n:'Pension au pré',k:'Pension',p:310,u:'par mois',tva:20,web:false},{n:'Cours particulier',k:'Séance',p:38,u:'l’heure',tva:5.5,web:true},{n:'Stage à la journée',k:'Stage',p:65,u:'par jour',tva:5.5,web:true},{n:'Coaching en concours',k:'Concours',p:25,u:'par épreuve',tva:20,web:false},{n:'Transport en concours',k:'Concours',p:35,u:'par cheval',tva:20,web:false},{n:'Licence FFE pratiquant',k:'Licence',p:40,u:'par an',tva:0,web:true}]);
var NOTIFS=[['Rappel de reprise','La veille',[1,0,0,0]],['Reprise annulée ou déplacée','Tout de suite',[1,1,1,1]],['Place libérée en liste d’attente','Tout de suite, tenue 2 h',[1,0,1,0]],['Facture disponible','À l’émission',[1,1,0,0]],['Paiement échoué ou prélèvement rejeté','Tout de suite',[1,1,1,0]],['Relance d’impayé','À 7, 15 et 30 jours',[0,1,1,0]],['Contrat à signer','À l’envoi, puis rappel à 3 jours',[1,1,0,0]],['Soin prévu pour mon cheval','La veille, pour les propriétaires',[1,1,0,1]],['Alerte santé','Tout de suite, pour l’équipe',[1,0,1,0]],['Alerte d’un capteur','Tout de suite, pour l’équipe',[1,0,1,0],'capteurs'],['Stock sous le seuil','Le matin, pour la gérante',[1,1,0,0]],['Résultats de concours','Le soir même',[1,0,0,1]]];
var RG={sec:'modules',role:'gerant',pr:1,tint:P.prefs.get('club:tint','var(--c1)')};
var SECS=[['Pour moi',[['prefs','Mes préférences','sliders'],['etab','Établissement et rôle','swap']]],['Personnaliser',[['modules','Fonctions et modules','grid'],['roles','Rôles et permissions','shield'],['club','Identité du club','palette']]],['Fonctionnement',[['tarifs','Tarifs et forfaits','tag'],['inst','Pistes et installations','arena'],['resa','Réservation et annulation','calendar_add'],['notifs','Notifications','bell']]],['Compte',[['secu','Sécurité et RGPD','lock'],['abo','Abonnement Stabl','card'],['aide','Aide et tutoriels','info']]]];
function head(t,p,act,perso){return '<div class="pfr-h"><div><div class="hrow" style="--g:8px;margin-bottom:6px"><span class="chip '+(perso?'':'acc')+'">'+ICON(perso?'user':'stable','sm')+(perso?'Préférence personnelle':'Réglage de l’établissement')+'</span></div><h2>'+t+'</h2><p>'+p+'</p></div>'+(act?'<div class="hrow wrap" style="--g:8px">'+act+'</div>':'')+'</div>'}
function row(t,d,ctl,cls){return '<div class="pfr-r'+(cls?' '+cls:'')+'"><div class="grow"><div class="t">'+t+'</div>'+(d?'<div class="d">'+d+'</div>':'')+'</div><div class="ctl">'+ctl+'</div></div>'}
function sel(opts,cur,attr){return '<select class="in" '+(attr||'')+'>'+opts.map(function(o){return '<option'+(o===cur?' selected':'')+'>'+o+'</option>'}).join('')+'</select>'}
function stp(v,attr){return '<div class="pfr-stp" '+(attr||'')+'><button class="btn sm icon ghost" data-s="-1" title="Moins">'+ICON('minus','sm')+'</button><b>'+v+'</b><button class="btn sm icon ghost" data-s="1" title="Plus">'+ICON('plus','sm')+'</button></div>'}


/* ---------- Fonctions de mon club : type de club et une bascule par fonction (P.FEATS) ---------- */
var FICO={reprises:'planning',pensions:'owner',poneys:'helmet',compet:'trophy',elevage:'heart',cameras:'camera',capteurs:'sensor'};
/* écrans liés à chaque fonction : masqués quand la fonction est coupée, rendus quand elle revient */
var FMAP={reprises:{gerant:['planning','cours'],employe:['emp-cours','emp-planning'],adherent:['adh-reserver','adh-progression']},
 pensions:{gerant:['pensions'],adherent:['adh-demipension']},
 compet:{gerant:['competitions'],adherent:['adh-concours'],coach:['coach-concours']},
 cameras:{gerant:['cameras']}};
function featCard(){
  var pf=P.profile(),fx=RG.fx,n=P.modsFor('gerant').length,live=P.real&&P.real();
  return '<div class="card pff'+(fx?' pff-fx':'')+'"><div class="pff-top"><div class="pff-ttl"><span class="ico lg d-acc">'+ICON('sliders','lg')+'</span><div><h3>Fonctions de mon club</h3><p>Chaque club choisit ce qu’il utilise. Ce qui est désactivé disparaît des menus, des résumés et des alertes, sans perte de données.</p></div></div>'+
   '<button class="pff-type" data-pftype title="Changer de type de club"><span class="ico">'+ICON(pf?pf.icon:'stable')+'</span><span class="grow"><small>Type de club</small><b>'+esc(pf?pf.label:'Toutes les fonctions')+'</b></span><span class="pff-chg">'+(live?'Modèle':'Changer')+ICON('down','sm')+'</span></button></div>'+
   '<div class="pff-g">'+P.FEATS.map(function(f){var on=P.feat(f[0]),soon=!!P.SOON[f[0]];
     return '<div class="pff-f'+(on?' on':'')+'" data-ff="'+f[0]+'"><span class="pff-ic">'+ICON(FICO[f[0]]||'grid')+'</span><div class="pff-tx"><div class="pff-n">'+esc(f[1])+(soon?' '+P.soon(P.SOON[f[0]]):'')+'</div><div class="pff-d">'+esc(f[2])+'</div></div><button class="tog" role="switch" aria-checked="'+on+'" data-manual data-feat="'+f[0]+'" title="'+(on?'Désactiver':'Activer')+' : '+esc(f[1])+'"></button></div>'}).join('')+'</div>'+
   '<div class="pff-foot"><span class="pff-cnt"><b class="num" data-pffn>'+n+'</b> écrans dans le menu du gérant</span><span class="pff-fx" aria-live="polite">'+(fx?fx.add.map(function(m,i){return '<span class="pff-chip add" style="--i:'+i+'">'+ICON('plus','sm')+esc(m)+'</span>'}).join('')+fx.rem.map(function(m,i){return '<span class="pff-chip rem" style="--i:'+(i+fx.add.length)+'">'+ICON('minus','sm')+esc(m)+'</span>'}).join(''):'<span class="xs mut">Touchez une fonction pour voir les écrans qui s’ajoutent ou disparaissent.</span>')+'</span></div></div>'}
function featSet(k,v){
  var before=P.modsFor('gerant').map(function(m){return m.id}),T=function(id){var m=P.mods[id];return m?m.title:id};
  P.setFeat(k,v);if(k==='elevage')P.prefs.set('elevage',!!v);
  var mp=FMAP[k]||{};Object.keys(mp).forEach(function(r){var off=P.prefs.off(r).slice();mp[r].forEach(function(id){if(!P.mods[id])return;var i=off.indexOf(id);if(v&&i>=0)off.splice(i,1);if(!v&&i<0)off.push(id)});P.store.set('off:'+r,off)});
  var after=P.modsFor('gerant').map(function(m){return m.id});
  RG.fx={add:after.filter(function(i){return before.indexOf(i)<0}).map(T),rem:before.filter(function(i){return after.indexOf(i)<0}).map(T),ids:after.filter(function(i){return before.indexOf(i)<0})};
  return RG.fx}
function secModules(){
  var role=RG.role,off=P.prefs.off(role),L=cat(role),act=L.filter(function(m){return isOn(m,off)&&!m.sub}),g=null,h='',pv='',pg=null;
  L.forEach(function(m){if(m.group!==g){g=m.group;h+='<div class="pfr-gh"><span>'+g+'</span></div>'}var o=isOn(m,off);
    h+='<div class="pfr-r" style="min-height:56px"><span class="av sq" style="--c:'+(o?'var(--acc-pale)':'var(--bg-2)')+';color:var(--'+(o?'acc':'mut-2')+')">'+ICON(m.icon)+'</span><div class="grow"'+(o?'':' style="opacity:.6"')+'><div class="t">'+m.title+'</div><div class="d">'+m.d+'</div></div><div class="ctl">'+(m.lock?'<span class="chip">'+ICON('lock','sm')+'Toujours actif</span>':'<button class="tog" role="switch" aria-checked="'+o+'" data-manual data-mod="'+m.id+'" title="Activer ou masquer '+m.title+'"></button>')+'</div></div>'});
  act.forEach(function(m,i){if(m.group!==pg){pg=m.group;pv+='<div class="pfr-mg">'+pg+'</div>'}pv+='<div class="pfr-mn'+(i===0?' on':'')+'">'+ICON(m.icon)+m.title+'</div>'});
  return head('Fonctions et modules','Choisissez ce que votre club utilise, puis ce que chacun voit. Un module masqué disparaît du menu, de la recherche et de l’application : aucune entrée grisée.','<button class="btn sm" data-reset>'+ICON('refresh','sm')+'Rétablir les modules par défaut</button>')+featCard()+'<div class="pfr-gh2"><h3>Écrans par vue</h3><span class="xs mut">Affinez écran par écran, pour chaque vue.</span></div>'+
   '<div class="hrow sp wrap">'+U.seg(Object.keys(RL).map(function(r){var n=P.modsFor(r).length;return [r,RL[r]+' <span class="mut" style="font-weight:500">'+n+'</span>']}),role,'data-vr')+(role==='gerant'?'<div class="hrow wrap" style="--g:6px"><span class="xs mut">Partir d’un modèle</span>'+PRESETS.map(function(p,i){return '<button class="tag" data-manual data-preset="'+i+'">'+p[0]+'</button>'}).join('')+'</div>':'')+'</div>'+
   '<div class="pfr-2"><div class="card" style="overflow:hidden">'+h+'</div><div class="card pfr-prev"><div class="eyebrow" style="margin-bottom:4px">Menu de la vue '+RL[role].toLowerCase()+'</div><div class="xs mut" style="margin-bottom:6px">'+act.length+' écrans actifs sur '+L.filter(function(m){return !m.sub}).length+'</div>'+pv+'</div></div>'}

function secRoles(ctx){
  var h=head('Rôles et permissions','Chaque rôle voit et modifie seulement ce qui le concerne. « Les siens » limite l’accès à ses chevaux, ses élèves ou ses factures.','<button class="btn sm" data-newrole>'+ICON('plus','sm')+'Créer un rôle</button><button class="btn sm pri" data-invite>'+ICON('mail','sm')+'Inviter une personne</button>');
  if(ctx.mobile){h+='<div class="scroll-x">'+U.seg(ROLES.map(function(r,i){return [String(i),r[0]]}),String(RG.pr),'data-pr')+'</div><div class="card" style="overflow:hidden">';var g=null;
    RIGHTS.forEach(function(r,i){if(r[0]!==g){g=r[0];h+='<div class="pfr-gh"><span>'+g+'</span></div>'}h+='<div class="pfr-r col"><div class="t">'+r[1]+'</div><div class="ctl"><div class="seg" style="width:100%">'+LV.map(function(l,k){return '<button role="tab" style="flex:1;justify-content:center;padding:0 6px;font-size:13px;height:34px" aria-selected="'+(r[2][RG.pr]===k)+'" data-rv="'+i+':'+RG.pr+':'+k+'">'+l+'</button>'}).join('')+'</div></div></div>'});
    h+='</div>'}
  else{h+='<div class="card" style="overflow:hidden"><div class="tw" style="border-radius:0"><table class="pfr-mx"><thead><tr><th>Droit</th>'+ROLES.map(function(r){return '<th>'+r[0]+'<small>'+r[1]+(r[1]==='1'?' personne':' personnes')+'</small></th>'}).join('')+'</tr></thead><tbody>';var g2=null;
    RIGHTS.forEach(function(r,i){if(r[0]!==g2){g2=r[0];h+='<tr class="g"><td colspan="'+(ROLES.length+1)+'">'+g2+'</td></tr>'}h+='<tr><td class="b" style="font-size:13px">'+r[1]+'</td>'+r[2].map(function(v,j){return '<td><button class="pfr-lv l'+v+'" data-lv="'+i+':'+j+'" title="'+ROLES[j][0]+' · '+r[1]+' : cliquez pour changer">'+(v?LV[v]:'·')+'</button></td>'}).join('')+'</tr>'});
    h+='</tbody></table></div><div class="cf xs mut">'+ICON('info','sm')+'Cliquez sur une case pour faire défiler : aucun accès, voir, modifier, les siens. Le rôle Gérant garde tous les droits.</div></div>'}
  h+='<div class="card"><div class="ch" style="padding-bottom:6px"><h3>Équipe et accès</h3><span class="xs mut">'+(D.staff.length-1)+' salariés et la gérante · 2 invitations en attente</span></div>'+D.staff.map(function(s,i){return '<div class="pfr-r" style="min-height:52px">'+U.av(s.id)+'<div class="grow"><div class="t">'+s.first+' '+s.last+'</div><div class="d">'+s.role+'</div></div><div class="ctl">'+(i>6?'<span class="chip warn dot hide-s">Invitation envoyée</span>':'')+sel(['Gérant','Moniteur','Soigneur','Accueil'],i===0?'Gérant':/Monit|Apprenti/.test(s.role)?'Moniteur':/Secr/.test(s.role)?'Accueil':'Soigneur','data-srole="'+i+'"'+(i===0?' disabled':''))+'</div></div>'}).join('')+'</div>';
  return h}

function secClub(){
  var T=[['var(--c1)','Saphir'],['var(--c3)','Lagon'],['var(--c7)','Prairie'],['var(--c4)','Paille'],['var(--c6)','Bruyère'],['var(--c5)','Iris']];
  return head('Identité du club','Ces informations figurent sur vos factures, vos contrats et l’application de vos adhérents.','<button class="btn sm pri" data-save>Enregistrer</button>')+
   '<div class="pfr-2"><div class="stack" style="--g:14px"><div class="card pad stack" style="--g:14px"><div class="hrow" style="--g:14px"><span class="pfr-logo">'+LOGO(34,'var(--navy-ink)','var(--strass)')+'</span><div class="grow"><div class="b">Logo du club</div><div class="s mut">Carré, 512 px au moins. Il apparaît sur le portail et les documents.</div></div><button class="btn sm" data-logo>'+ICON('upload','sm')+'Changer</button></div>'+
     '<div class="g2" style="--g:12px"><label class="field"><span>Nom du club</span><input class="in" data-ck="name" value="'+esc(D.club.name||'')+'"></label><label class="field"><span>Nom court</span><input class="in" data-ck="short" value="'+esc(D.club.short||'')+'"></label><label class="field span2"><span>Adresse</span><input class="in" data-ck="address" placeholder="1 route des Haras, 69380 Lozanne" value="'+esc(typeof D.club.address==='string'?D.club.address:'')+'"></label><label class="field"><span>SIRET</span><input class="in num" data-ck="siret" inputmode="numeric" placeholder="14 chiffres" value="'+esc(D.club.siret||'')+'"></label><label class="field"><span>Affiliation FFE</span><input class="in" data-ck="ffe" value="'+esc(D.club.ffe||'')+'"></label><label class="field"><span>Téléphone</span><input class="in num" data-ck="phone" value="'+esc(D.club.phone||'')+'"></label><label class="field"><span>E-mail de contact</span><input class="in" data-ck="email" value="'+esc(D.club.email||'')+'"></label></div></div>'+
    '<div class="card pad stack" style="--g:14px"><div><div class="b">Couleur du portail adhérent</div><div class="s mut">Six teintes vérifiées pour rester lisibles, en clair comme en sombre.</div></div><div class="hrow wrap" style="--g:12px">'+T.map(function(t){return '<button class="pfr-sw" style="--c:'+t[0]+'" data-tint="'+t[0]+'" aria-pressed="'+(RG.tint===t[0])+'" title="'+t[1]+'">'+ICON('check')+'</button>'}).join('')+'</div>'+
     '<label class="field"><span>Message d’accueil du portail</span><input class="in" data-wel value="Bienvenue aux Tilleuls"></label>'+
     '<div class="card flat">'+row('Inscription en ligne ouverte','Les nouvelles familles s’inscrivent et paient depuis votre site',U.tog(true))+row('Adresse de votre portail','<span class="pf-mono">tilleuls.stablapp.fr</span>','<button class="btn sm" data-cpp>'+ICON('copy','sm')+'Copier</button>')+'</div></div></div>'+
    '<div class="card pfr-prev keep"><div class="eyebrow" style="margin-bottom:10px">Aperçu chez l’adhérent</div><div class="pfr-ph" data-ph style="--pc:'+RG.tint+'"><div class="hd"><div class="hrow" style="--g:8px">'+LOGO(18,'currentColor','currentColor')+'<small>'+D.club.name+'</small></div><div class="disp" style="font-size:19px;font-weight:700;margin-top:10px" data-welp>Bienvenue aux Tilleuls</div><small>Bonjour Léa, reprise ce soir à 18 h</small></div><div class="bd"><div class="card" style="padding:10px 12px"><div class="xs mut">Prochaine reprise</div><div class="b s">Galop 6-7 CSO · Thomas</div></div><div class="cta">Réserver une séance</div></div><div class="tb"><span>'+ICON('today')+'</span><span>'+ICON('planning')+'</span><span>'+ICON('horse')+'</span><span>'+ICON('card')+'</span></div></div></div></div>'}

function secTarifs(){
  return head('Tarifs et forfaits','Votre grille sert à la vente en ligne, aux factures et aux contrats. Une même facture peut porter plusieurs taux de TVA.','<button class="btn sm pri" data-newt>'+ICON('plus','sm')+'Ajouter un tarif</button>')+
   '<div class="card" style="overflow:hidden">'+['Forfait','Carte','Séance','Stage','Pension','Concours','Licence'].map(function(k){var l=TARIFS.filter(function(t){return t.k===k});if(!l.length)return '';return '<div class="pfr-gh"><span>'+k+(k==='Licence'||k==='Concours'?'':'s')+'</span><span class="hide-s" style="text-transform:none;letter-spacing:0;font-weight:500">Vendu en ligne</span></div>'+l.map(function(t){var i=TARIFS.indexOf(t);return '<div class="pfr-r" data-tar="'+i+'" style="cursor:pointer"><div class="grow"><div class="t">'+t.n+'</div><div class="d">TVA '+(t.tva?String(t.tva).replace('.',',')+' %':'non applicable')+' · '+t.u+'</div></div><div class="ctl"><b class="num" style="font-size:15px">'+F.eur(t.p)+'</b><button class="tog" role="switch" aria-checked="'+t.web+'" data-manual data-web="'+i+'" title="Vendre en ligne"></button></div></div>'}).join('')}).join('')+'</div>'+
   ageGrid()+'<div class="note">'+ICON('percent','sm')+'<span>TVA à 5,5 % sur l’enseignement, la pratique et l’accès aux installations. La pension reste à 20 %. Stabl ventile chaque ligne au bon taux.</span></div>'}

function secInst(){
  return head('Pistes et installations','Ce qui peut être réservé, par qui, et ce qui se ferme tout seul quand la météo l’impose.','<button class="btn sm pri" data-newi>'+ICON('plus','sm')+'Ajouter une installation</button>')+
   '<div class="g2">'+D.club.arenas.map(function(a,i){var out=/Sable/.test(a.kind);return '<div class="card"><div class="ch" style="padding-bottom:10px"><div class="hrow" style="--g:10px"><span class="av sq" style="--c:var(--acc-pale);color:var(--acc)">'+ICON('arena')+'</span><div><h3>'+a.name+'</h3><div class="xs mut">'+a.kind+' · '+a.size+'</div></div></div><button class="btn sm ghost icon" data-edi="'+i+'" title="Modifier '+a.name+'">'+ICON('edit','sm')+'</button></div><div style="border-top:1px solid var(--line)">'+
     row('Chevaux en même temps','Au-delà, la réservation est refusée',stp([8,10,6,1][i]))+row('Réservable par les propriétaires','Créneaux d’une heure, hors reprises',U.tog(i!==0))+row(out?'Fermeture automatique':'Éclairage piloté',out?'Gel ou plus de 8 mm de pluie':'Allumé 10 min avant chaque reprise',U.tog(true))+'</div></div>'}).join('')+'</div>'+
   '<div class="g2"><div class="card"><div class="ch"><h3>Boxes</h3><span class="chip">B01 à B46</span></div><div style="border-top:1px solid var(--line);margin-top:12px">'+row('Nombre de boxes','Votre formule en inclut 60',stp(D.club.boxes))+row('Boxes d’isolement','Pour les arrivées et les soins',stp(2))+'</div></div>'+
   '<div class="card"><div class="ch"><h3>Paddocks et prairies</h3><button class="btn sm" data-newp>'+ICON('plus','sm')+'Ajouter</button></div><div class="cb hrow wrap" style="--g:6px" data-pads>'+D.club.paddocks.map(function(p){return '<span class="chip lg">'+ICON('paddock','sm')+p+'</span>'}).join('')+'</div></div></div>'}

function secResa(){
  return head('Réservation et annulation','Des règles claires, appliquées toutes seules. L’adhérent les voit avant de réserver.','<button class="btn sm pri" data-save>Enregistrer</button>')+
   '<div class="pfr-2"><div class="stack" style="--g:14px"><div class="card" style="overflow:hidden"><div class="pfr-gh"><span>Réserver</span></div>'+row('Ouverture des réservations','Avant la date de la reprise',sel(['7 jours avant','14 jours avant','30 jours avant'],'14 jours avant','data-rule="open"'),'col')+row('Clôture des réservations','Pour préparer le montoir',sel(['1 h avant','2 h avant','La veille à 20 h'],'2 h avant'),'col')+row('Liste d’attente automatique','La place libérée est proposée au suivant et tenue 2 h',U.tog(true))+
     '<div class="pfr-gh"><span>Annuler</span></div>'+row('Annulation sans frais','La séance est recréditée',sel(['Jusqu’à 12 h avant','Jusqu’à 24 h avant','Jusqu’à 48 h avant'],'Jusqu’à 24 h avant','data-rule="free"'),'col')+row('Annulation tardive ou absence','Ce qui se passe passé le délai',sel(['La séance est décomptée','La séance est décomptée, sauf certificat médical','Un rattrapage est proposé'],'La séance est décomptée, sauf certificat médical','data-rule="late"'),'col')+
     '<div class="pfr-gh"><span>Rattraper</span></div>'+row('Validité d’un rattrapage','À compter de l’absence',sel(['15 jours','30 jours','Jusqu’à la fin du trimestre'],'30 jours','data-rule="catch"'),'col')+row('Rattrapages par trimestre','Par cavalier',stp(3))+row('Niveau exigé','Un cavalier ne peut rattraper que dans une reprise de son galop',U.tog(true))+
     '<div class="pfr-gh"><span>Installations et coachs</span></div>'+row('Créneaux propriétaires','Carrières et manège hors reprises',sel(['30 min','1 h','1 h 30'],'1 h'),'col')+row('Annulation d’un cours de coach','Remboursement automatique',sel(['Jusqu’à 12 h avant','Jusqu’à 24 h avant'],'Jusqu’à 24 h avant'),'col')+'</div></div>'+
    '<div class="card pfr-prev keep"><div class="eyebrow" style="margin-bottom:10px">Ce que lit l’adhérent</div><div class="pfa-quote" data-rtxt></div><div class="xs mut" style="margin-top:10px">Ce texte s’affiche avant chaque réservation et dans le règlement intérieur à signer.</div></div></div>'}

/* Vrai club : seuls les e-mails automatiques réellement réglables côté serveur (settings.mail, lus par mail/reminders.ts) sont proposés */
var MAILKEYS=[['lesson_reminder','Rappel de reprise','La veille au matin, par e-mail, à chaque cavalier inscrit qui a une adresse',false],['care_reminder','Soin prévu pour un cheval','Deux jours avant (vaccin, maréchal, vermifuge, dentiste, ostéopathe), par e-mail au propriétaire',true]];
function mailCfg(){var m=(window.PL&&PL.settings&&PL.settings.mail)||{};return m}
function notifsReal(CH){var m=mailCfg();
  return head('Notifications','Les e-mails automatiques que le club envoie. Ils partent au nom du club.','<button class="btn sm" data-testn>'+ICON('send','sm')+'M’envoyer un test</button>')+
   '<div class="card pfr-pu"><span class="pfr-pui">'+ICON('bell')+'</span><div class="grow"><div class="hrow" style="gap:8px;flex-wrap:wrap"><b>Notifications sur le téléphone</b></div><div class="s mut">Pour les rappels de tâches de l’équipe. Sur Android et ordinateur, tout de suite. Sur iPhone et iPad, une fois Stabl ajouté à l’écran d’accueil (iOS 16.4 ou plus récent).</div><div class="xs mut" data-pushst></div></div><button class="btn sm pri" data-pushon>'+ICON('bell','sm')+'Activer sur ce téléphone</button></div>'+
   '<div class="card">'+MAILKEYS.map(function(k){var on=k[3]?m[k[0]]!==false:m[k[0]]===true;return row(k[1],k[2],'<button class="tag" aria-pressed="'+on+'" data-mk="'+k[0]+'" title="E-mail">'+ICON('mail','sm')+'<span class="pfr-cl">E-mail</span></button>')}).join('')+'</div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">Toujours envoyés</b></div><p class="s mut" style="margin:0">Confirmation de réservation, place libérée en liste d’attente, facture et reçu de paiement, relance d’impayé (selon vos réglages de facturation), invitation et bienvenue : ces e-mails partent quand l’action a lieu.</p></div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">SMS, WhatsApp et réglage par personne</b>'+P.soon('Pas encore disponible')+'</div>'+P.soonBox('Bientôt dans Stabl','Rappels par SMS ou WhatsApp, et choix du canal par chaque cavalier. Aujourd’hui : e-mail, et notification sur le téléphone pour l’équipe.')+'</div>'}
function secNotifs(){
  /* téléphone et e-mail : réels. SMS et WhatsApp : visibles, pas encore branchés */
  var CH=[['bell','Téléphone',0],['mail','E-mail',0],['sms','SMS',1],['chat','WhatsApp',1]];
  var NL=NOTIFS.filter(function(n){return n[3]!=='capteurs'||P.feat('capteurs')});
  if(P.real())return notifsReal(CH);
  return head('Notifications','Qui est prévenu, de quoi, et par quel canal. Chacun peut ensuite affiner pour lui-même.','<button class="btn sm" data-testn>'+ICON('send','sm')+'M’envoyer un test</button>')+
   '<div class="card pfr-pu"><span class="pfr-pui">'+ICON('bell')+'</span><div class="grow"><div class="hrow" style="gap:8px;flex-wrap:wrap"><b>Notifications sur le téléphone</b><span class="chip ok dot">Disponible</span></div><div class="s mut">Gratuit et illimité. Sur Android et ordinateur, tout de suite. Sur iPhone et iPad, une fois Stabl ajouté à l’écran d’accueil (iOS 16.4 ou plus récent).</div><div class="xs mut" data-pushst></div></div><button class="btn sm pri" data-pushon>'+ICON('bell','sm')+'Activer sur ce téléphone</button></div>'+
   '<div class="card" style="overflow:hidden"><div class="pfr-r" style="min-height:0;padding-top:10px;padding-bottom:10px;background:var(--surface-2)"><div class="grow eyebrow">Événement</div><div class="pfr-chh">'+CH.map(function(c){return '<span title="'+c[1]+(c[2]?', bientôt':'')+'">'+(c[1]==='Téléphone'?'Tél.':c[1]==='WhatsApp'?'WhatsA.':c[1])+'</span>'}).join('')+'</div></div>'+
   NL.map(function(n){var i=NOTIFS.indexOf(n);return '<div class="pfr-r col"><div class="grow"><div class="t">'+n[0]+'</div><div class="d">'+n[1]+'</div></div><div class="pfr-ch">'+CH.map(function(c,k){return c[2]?'<button class="tag pfr-off" disabled aria-pressed="false" title="'+c[1]+' : bientôt">'+ICON(c[0],'sm')+'<span class="pfr-cl">'+c[1]+'</span></button>':'<button class="tag" aria-pressed="'+!!n[2][k]+'" data-nt="'+i+':'+k+'" title="'+c[1]+'">'+ICON(c[0],'sm')+'<span class="pfr-cl">'+(c[1]==='Téléphone'?'Tél.':c[1])+'</span></button>'}).join('')+'</div></div>'}).join('')+'</div>'+
   '<div class="g2"><div class="card">'+row('Heures calmes','Rien n’est envoyé entre 21 h et 7 h, sauf urgence santé',U.tog(true))+row('Rappels des tâches de l’équipe','« Rentrer Caramel au box à 16 h 30 » arrive sur le téléphone de l’employé à l’heure prévue',U.tog(true))+'</div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">SMS et WhatsApp</b>'+P.soon('Pas encore disponible')+'</div>'+P.soonBox('Bientôt dans Stabl','Rappels et urgences par SMS ou WhatsApp, avec le nom de votre club comme expéditeur. Aujourd’hui : notification sur le téléphone et e-mail, illimités.')+'</div></div>'}

function secSecu(){
  LOGS=[['s01','MacBook, Safari','Saint-Arnoult-en-Yvelines','Maintenant','ok'],['s09','PC de l’accueil, Edge','Saint-Arnoult-en-Yvelines','Aujourd’hui, 8 h 02','ok'],['s05','iPhone, application Stabl','Saint-Arnoult-en-Yvelines','Aujourd’hui, 6 h 48','ok'],['s04','Android, application Stabl','Rambouillet','Hier, 21 h 15','ok'],['s01','Navigateur inconnu','Lyon','Hier, 3 h 12','bad']];
  var REG=[['Gestion des adhérents et des familles','Contrat','3 ans après le départ'],['Facturation et paiements','Obligation légale','10 ans'],['Registre d’élevage et soins','Obligation légale','5 ans'],['Images des caméras','Intérêt légitime','30 jours'],['Planning et pointages de l’équipe','Contrat de travail','5 ans après le départ'],['Messages et notifications','Contrat, consentement pour la prospection','3 ans']];
  return head('Sécurité et RGPD','Vous êtes responsable des données de vos adhérents, Stabl est votre sous-traitant. Tout est hébergé en France.')+
   '<div class="g2"><div class="card"><div class="ch" style="padding-bottom:10px"><h3>Double authentification</h3><span class="chip ok dot">7 comptes sur 9</span></div><div style="border-top:1px solid var(--line)">'+row('Obligatoire pour la gérance et l’accueil','Un code à chaque nouvel appareil',U.tog(true))+row('Méthode','Application d’authentification ou SMS',sel(['Application ou SMS','Application seulement'],'Application ou SMS'),'col')+row('2 comptes ne l’ont pas activée','Kévin Bernard, Jade Fontaine','<button class="btn sm" data-remind>Relancer</button>')+'</div></div>'+
   '<div class="card"><div class="ch" style="padding-bottom:10px"><h3>Protection des comptes</h3>'+ICON('shield')+'</div><div style="border-top:1px solid var(--line)">'+row('Déconnexion automatique','Sur un ordinateur partagé',sel(['Après 15 min','Après 1 h','Jamais'],'Après 1 h'),'col')+row('Alerte de connexion inhabituelle','Nouvel appareil ou nouvelle ville',U.tog(true))+row('Caméras : journal de chaque visionnage','Exigé pour filmer là où travaille un salarié','<span class="chip ok">'+ICON('lock','sm')+'Toujours</span>')+'</div></div></div>'+
   '<div class="card"><div class="ch" style="padding-bottom:6px"><h3>Journal de connexion</h3><button class="btn sm ghost" data-explog>'+ICON('download','sm')+'Exporter</button></div>'+LOGS.map(function(l,i){var p=D.person(l[0]);return '<div class="pfr-r" style="min-height:54px">'+U.av(l[0])+'<div class="grow"><div class="t">'+p.first+' '+p.last+' <span class="mut" style="font-weight:500">· '+l[1]+'</span></div><div class="d">'+l[2]+' · '+l[3]+'</div></div><div class="ctl">'+(l[4]==='bad'?'<span class="chip bad dot">Refusée</span><button class="btn sm" data-block>Changer le mot de passe</button>':i===0?'<span class="chip ok dot">Cet appareil</span>':'<button class="btn sm ghost" data-out="'+p.first+'">Déconnecter</button>')+'</div></div>'}).join('')+'</div>'+
   '<div class="g3"><div class="card span2"><div class="ch" style="padding-bottom:6px"><div><h3>Registre des traitements</h3><div class="xs mut" style="margin-top:2px">Pré-rempli par Stabl, à votre nom</div></div><button class="btn sm" data-reg>'+ICON('download','sm')+'Télécharger le registre</button></div>'+REG.map(function(r){return '<div class="pfr-r" style="min-height:48px;padding-top:9px;padding-bottom:9px"><div class="grow"><div class="t">'+r[0]+'</div><div class="d">Base légale : '+r[1].toLowerCase()+'</div></div><div class="ctl"><span class="chip">'+ICON('hourglass','sm')+r[2]+'</span></div></div>'}).join('')+'</div>'+
   '<div class="stack" style="--g:14px"><div class="card pad stack" style="--g:10px"><div class="b">Exporter les données d’une personne</div><div class="s mut">Droit d’accès et de portabilité : fiche, factures, réservations, messages.</div><div class="search"><span>'+ICON('search','sm')+'</span><input class="in" data-pq value="Léa Martin" aria-label="Personne concernée"></div><button class="btn block" data-pexp>'+ICON('download','sm')+'Préparer l’export</button></div>'+
    '<div class="card pad stack" style="--g:10px"><div class="hrow sp"><span class="b">Demandes de suppression</span><span class="chip warn">1</span></div><div class="s mut">Famille Perrin, partie en juin. Les factures sont conservées 10 ans : la fiche est rendue anonyme.</div><button class="btn block danger" data-anon>Rendre la fiche anonyme</button></div></div></div>'+
   '<div class="note">'+ICON('heart','sm')+'<span><b>Certificats médicaux :</b> Stabl ne les stocke pas. Seules la date de présentation et la date de validité sont gardées. Aucune donnée de santé humaine ne part vers Stabl AI ni vers le serveur MCP.</span></div>'}

function secAbo(){
  var US=[['Comptes de l’équipe',D.staff.length,0,''],['SMS ce mois-ci',412,1000,'']],INV=[['1er nov.','STB-2026-11-0412'],['1er oct.','STB-2026-10-0398'],['1er sept.','STB-2026-09-0371']];
  return head('Abonnement Stabl','Votre formule, ce que vous consommez et vos factures.','<button class="btn sm" data-expall>'+ICON('download','sm')+'Exporter toutes mes données</button><button class="btn sm" data-plan>Changer de formule</button>')+
   '<div class="g3"><div class="card navy span2" style="padding:22px;overflow:hidden"><div class="hrow sp wrap"><div><div class="hrow" style="--g:8px"><span class="strass" style="background:var(--strass)"></span><span class="eyebrow" style="color:color-mix(in srgb,var(--navy-ink) 72%,transparent)">Votre formule</span></div><div class="disp" style="font-size:26px;font-weight:700;margin-top:8px">Stabl Club</div><div class="mut s" style="margin-top:4px">Chevaux et équipe illimités, pensions, prélèvements, soins, appli équipe et Stabl AI. Sans engagement.</div></div><div><div class="disp num" style="font-size:34px;font-weight:700;letter-spacing:-.04em">149 €</div><div class="mut xs">hors taxes par mois</div></div></div>'+
     '<div class="hrow wrap" style="--g:18px;margin-top:18px;font-size:13px"><span>Prochaine facture le 1er décembre : <b>178,80 € TTC</b></span><span class="mut">Prélèvement SEPA sur le compte Qonto ···· 4821</span></div></div>'+
    '<div class="card pad stack" style="--g:10px"><div class="b">Moyen de paiement</div><div class="hrow" style="--g:10px">'+lg(ICON('bank'),'var(--c2)')+'<div><div class="s b">Prélèvement SEPA</div><div class="xs mut">FR76 ···· ···· 4821 · mandat signé le 2 sept.</div></div></div><button class="btn block sm" data-pm>Modifier</button><div class="xs mut">Commission Stabl sur vos encaissements : 0 %.</div></div></div>'+
   '<div class="card"><div class="ch"><h3>Nos engagements</h3><span class="chip ok dot">Écrits dans le contrat</span></div><div class="cb pfp-tr">'+[['Sans engagement','Résiliable en un clic, à tout moment, sans frais.'],['Essai de 14 jours sans carte bancaire','Toutes les fonctions, avec vos vraies données.'],['Chevaux et équipe illimités','Avec la formule Club. Le prix ne dépend ni des chevaux ni des cavaliers.'],['Offre solidaire','Gratuite pour les associations d’équithérapie et de sport adapté.'],['Sauvegarde chaque nuit, en France','Gardée 30 jours. Dernière sauvegarde cette nuit à 3 h 02.'],['Vos données vous appartiennent','Export complet à tout moment, lisible sans Stabl.']].map(function(x){return '<div>'+ICON('checkc','sm')+'<p><b>'+x[0]+'</b><span>'+x[1]+'</span></p></div>'}).join('')+'</div><div class="cf"><button class="btn pri" data-expall2>'+ICON('download','sm')+'Exporter toutes mes données</button><span class="xs mut">Excel ou CSV, export comptable et documents</span></div></div>'+
   '<div class="g2"><div class="card"><div class="ch"><h3>Ce que vous utilisez</h3></div><div class="cb stack" style="--g:14px">'+US.map(function(u){return u[2]?'<div><div class="hrow sp" style="margin-bottom:6px"><span class="s">'+u[0]+'</span><b class="num s">'+F.num(u[1])+' / '+F.num(u[2])+'</b></div>'+U.bar(u[1]/u[2]*100,u[3]?'var(--warn)':'')+'</div>':'<div class="hrow sp"><span class="s">'+u[0]+'</span><b class="num s">'+F.num(u[1])+' · <span class="okc">illimités</span></b></div>'}).join('')+'<div class="hrow sp"><span class="s">Chevaux</span><b class="num s">'+D.horses.length+' · <span class="okc">illimités</span></b></div>'+'<div class="note">'+ICON('camera','sm')+'<span>Caméras en option avec Club, 4 € par mois chacune. La formule Domaine en inclut 8.</span></div></div></div>'+
    '<div class="card"><div class="ch" style="padding-bottom:6px"><h3>Factures Stabl</h3><span class="xs mut">Reçues en Factur-X</span></div>'+INV.map(function(f){return '<div class="pfr-r" style="min-height:52px"><span class="av sq" style="--c:var(--surface-2);color:var(--mut);box-shadow:inset 0 0 0 1px var(--line)">'+ICON('invoice')+'</span><div class="grow"><div class="t">'+f[0]+' 2026</div><div class="d pf-mono" style="font-size:13px">'+f[1]+'</div></div><div class="ctl"><b class="num s">178,80 €</b><button class="btn sm ghost icon" data-dlf="'+f[1]+'" title="Télécharger la facture">'+ICON('download','sm')+'</button></div></div>'}).join('')+'<div class="cf"><button class="btn sm ghost" data-allf>Toutes les factures</button><span class="grow"></span><button class="btn sm ghost danger" data-stop>Résilier</button></div></div></div>'}

P.css(`
.pfp-k{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 7px;border-radius:7px;font:600 13px var(--f-mono);color:var(--ink);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line-2),0 1px 0 var(--line-2)}
.pfp-faq{border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);background:var(--surface)}
.pfp-faq summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;font-weight:600;font-size:13.5px;cursor:pointer}
.pfp-faq summary::-webkit-details-marker{display:none}
.pfp-faq summary svg.i{flex:none;color:var(--mut);transition:transform var(--t-2) var(--e-out)}
.pfp-faq[open] summary svg.i{transform:rotate(180deg)}
.pfp-faq p{padding:0 14px 14px;font-size:13.5px;line-height:1.5;color:var(--ink-2)}
.pfp-vid{position:relative;aspect-ratio:16/9;border-radius:var(--r-lg);background:var(--hero);display:grid;place-items:center;overflow:hidden}
.pfp-play{width:64px;height:64px;border-radius:50%;background:var(--acc);color:var(--acc-ink);display:grid;place-items:center;box-shadow:var(--shadow-3);transition:transform var(--t-2) var(--e-spring)}
.pfp-play:hover{transform:scale(1.06)}.pfp-play svg.i{width:26px;height:26px}
.pfp-vb{position:absolute;left:16px;right:16px;bottom:14px;height:4px;border-radius:2px;background:color-mix(in srgb,var(--hero-ink) 22%,transparent)}
.pfp-vb i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:2px;background:var(--hero-ink);transition:width .12s linear}
.pfp-vt{position:absolute;right:16px;bottom:24px;font-size:13px;color:color-mix(in srgb,var(--hero-ink) 80%,transparent)}
.pfp-pr{display:inline-flex;flex-direction:column;align-items:flex-end;gap:1px;padding:4px 8px;margin:-4px -8px;border-radius:8px;transition:background var(--t-1)}
.pfp-pr:hover{background:var(--acc-pale)}
.pfp-pr small{font-size:13px;color:var(--mut);font-weight:500}
.pfp-tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px}
.pfp-tr div{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.4}
.pfp-tr div svg.i{flex:none;color:var(--ok);margin-top:1px}
.pfp-tr b{display:block}.pfp-tr span{color:var(--mut);font-size:13px}
@container main (max-width:760px){.pfp-tr{grid-template-columns:minmax(0,1fr)}}
`);
/* ---------- Mes préférences : thème, teinte, densité, raccourcis (propres à la personne) ---------- */
var HUES=[['saphir','Saphir','var(--c1)'],['lagon','Lagon','var(--c3)'],['prairie','Prairie','var(--c7)'],['iris','Iris','var(--c5)'],['bruyere','Bruyère','var(--c6)'],['ambre','Ambre','var(--c4)']];
var KEYS=[['⌘ K','Ouvrir la recherche et les actions','Partout'],['/','Ouvrir la recherche','Partout'],['?','Afficher cette liste','Partout'],['N','Poser une question à l’assistant','Partout'],['G puis C','Aller à l’écran Aujourd’hui','Gérant'],['G puis P','Aller au planning','Gérant'],['G puis H','Aller aux chevaux','Gérant'],['G puis A','Aller aux adhérents','Gérant'],['G puis F','Aller à la facturation','Gérant'],['G puis R','Aller aux réglages','Gérant'],['Échap','Fermer une fenêtre ou un panneau','Partout']];
function themeNow(){var t=document.documentElement.getAttribute('data-theme');return t==='dark'||t==='light'?t:'auto'}
function kbd(k){return k.split(' ').map(function(x){return x==='puis'?'<span class="xs mut">puis</span>':'<kbd class="pfp-k">'+x+'</kbd>'}).join(' ')}
function keysSheet(){P.sheet({title:'Raccourcis clavier',icon:'cmd',body:'<p class="s mut" style="margin-bottom:12px">Les raccourcis à une touche fonctionnent quand aucun champ n’est en cours de saisie.'+(P.prefs.get('me:keys',true)?'':' Ils sont désactivés dans vos préférences.')+'</p><div class="card flat">'+KEYS.map(function(k){return '<div class="pfr-r" style="min-height:46px"><div class="grow"><div class="t">'+k[1]+'</div><div class="d">'+k[2]+'</div></div><div class="ctl">'+kbd(k[0])+'</div></div>'}).join('')+'</div>'})}
function secPrefs(){var hue=P.prefs.get('me:hue','saphir'),den=P.prefs.get('me:density','comfort'),th=themeNow(),kon=P.prefs.get('me:keys',true);
  return head('Mes préférences','Ces choix ne concernent que vous, sur tous vos appareils. Les réglages de l’écurie restent ceux '+(P.real()?'de la gérance':'de Claire')+' et s’appliquent à toute l’équipe.',null,true)+
   '<div class="pfr-2"><div class="stack" style="--g:14px"><div class="card" style="overflow:hidden"><div class="pfr-gh"><span>Apparence</span></div>'+
     row('Thème','Automatique suit le réglage de votre appareil',U.seg([['auto','Automatique'],['light',ICON('sun','sm')+'Clair'],['dark',ICON('moon','sm')+'Sombre']],th,'data-thm'),'col')+
     row('Teinte personnelle','La couleur des boutons, des liens et des sélections, pour vous seule','<div class="hrow wrap" style="--g:10px">'+HUES.map(function(h){return '<button class="pfr-sw" style="--c:'+h[2]+'" data-hue="'+h[0]+'" aria-pressed="'+(hue===h[0])+'" title="'+h[1]+'">'+ICON('check')+'</button>'}).join('')+'</div>','col')+
     row('Densité','Compacte montre plus de lignes à l’écran, sur ordinateur surtout',U.seg([['comfort','Confortable'],['compact','Compacte']],den,'data-den'),'col')+'</div>'+
    '<div class="card" style="overflow:hidden"><div class="pfr-gh"><span>Raccourcis clavier</span><span style="text-transform:none;letter-spacing:0;font-weight:500">Touche ? pour les revoir</span></div>'+row('Raccourcis à une touche','G puis une lettre pour changer d’écran, N pour l’assistant',U.tog(kon,'pfp-keys'))+
     KEYS.map(function(k){return '<div class="pfr-r" style="min-height:44px;padding-top:8px;padding-bottom:8px'+(kon||/⌘|Échap/.test(k[0])?'':';opacity:.5')+'"><div class="grow"><div class="t" style="font-weight:500">'+k[1]+'</div></div><div class="ctl">'+kbd(k[0])+'</div></div>'}).join('')+'</div></div>'+
   '<div class="card pfr-prev keep"><div class="eyebrow" style="margin-bottom:10px">Aperçu</div><div class="stack" style="--g:10px" data-pv><div class="hrow wrap" style="--g:6px"><span class="chip acc dot">Sélection</span><span class="chip">Neutre</span></div><button class="btn pri block" data-pvb>Bouton principal</button><div class="card flat">'+row('Option activée','Avec votre teinte',U.tog(true))+'</div><div class="hrow" style="--g:8px">'+U.bar(64)+'</div><a class="s" style="color:var(--acc);font-weight:600">Un lien dans un texte</a></div></div></div>'}

/* ---------- Établissement et rôle ---------- */
var EST=[['til','Écurie des Tilleuls','Saint-Arnoult-en-Yvelines · '+D.club.boxes+' boxes · '+D.horses.length+' chevaux','Gérante','stable'],['hv','Haras de la Vallée','Senlis · élevage · 18 boxes, 12 juments','Associée, en lecture','heart']];
var MYR=[['gerant','Gérante','Écurie des Tilleuls','Tout Stabl, la paie et les réglages','stable',['Aujourd’hui','Planning','Chevaux','Adhérents']],['proprio','Propriétaire','Haras de la Vallée','Sa jument Prélude, ses factures et son carnet de santé','owner',['Accueil','Mon cheval','Paiements','Messages']],['benevole','Bénévole','Hunter Club des Tilleuls, dimanche','Le chronométrage et le planning des bénévoles','flag',['Mon créneau','Chronométrage','Messages']]];
function secEtab(){var est=RG.est||'til',me=RG.me||'gerant',r=MYR.find(function(x){return x[0]===me});
  return head('Établissement et rôle','Un seul compte pour tous vos établissements et toutes vos casquettes. Chacun garde ses réglages, ses données et ses droits.',null,true)+
   (est!=='til'?'<div class="pfn-banner">'+ICON('swap','sm')+'<span class="grow">Vous consultez le <b>Haras de la Vallée</b>. Les écrans de la démo restent ceux des Tilleuls.</span><button class="btn sm pri" data-est="til">Revenir aux Tilleuls</button></div>':'')+
   '<div class="card" style="overflow:hidden"><div class="pfr-gh"><span>Mes établissements</span></div>'+EST.map(function(e){var cur=e[0]===est;return '<div class="pfr-r"><span class="av sq" style="--c:'+(cur?'var(--acc-pale)':'var(--bg-2)')+';color:var(--'+(cur?'acc':'mut')+')">'+ICON(e[4])+'</span><div class="grow"><div class="t">'+e[1]+'</div><div class="d">'+e[2]+' · '+e[3]+'</div></div><div class="ctl">'+(cur?'<span class="chip acc dot">Ouvert</span>':'<button class="btn sm" data-est="'+e[0]+'">'+ICON('swap','sm')+'Ouvrir</button>')+'</div></div>'}).join('')+'<div class="cf"><button class="btn sm ghost" data-addest>'+ICON('plus','sm')+'Rejoindre un autre établissement</button></div></div>'+
   '<div class="pfr-2"><div class="card" style="overflow:hidden"><div class="pfr-gh"><span>Mes rôles, Claire Dumont</span></div>'+MYR.map(function(x){var cur=x[0]===me;return '<div class="pfr-r"><span class="av sq" style="--c:'+(cur?'var(--acc-pale)':'var(--bg-2)')+';color:var(--'+(cur?'acc':'mut')+')">'+ICON(x[4])+'</span><div class="grow"><div class="t">'+x[1]+' · '+x[2]+'</div><div class="d">'+x[3]+'</div></div><div class="ctl">'+(cur?'<span class="chip acc dot">Actif</span>':'<button class="btn sm" data-me="'+x[0]+'">Passer à ce rôle</button>')+'</div></div>'}).join('')+'</div>'+
   '<div class="card pfr-prev keep"><div class="eyebrow" style="margin-bottom:6px">Votre menu en '+r[1].toLowerCase()+'</div><div class="xs mut" style="margin-bottom:10px">'+r[2]+'</div>'+r[5].map(function(t,i){return '<div class="pfr-mn'+(i===0?' on':'')+'">'+ICON(['today','planning','horse','members'][i]||'chat')+t+'</div>'}).join('')+
    (me==='gerant'?'':'<button class="btn sm block" style="margin-top:12px" data-demo="'+me+'">'+ICON('ext','sm')+(me==='proprio'?'Voir l’espace propriétaire de la démo':'Voir le concours dans la démo')+'</button>')+'</div></div>'}

/* ---------- Aide ---------- */
var TUT=D.pfTut=D.pfTut||[['Prendre Stabl en main',4,'Accueil, menu, assistant'],['Créer une reprise et remplir le montoir',3,'Planning'],['Facturer les pensions du mois',5,'Facturation'],['Relancer les impayés sans y passer la soirée',2,'Facturation'],['Reprendre ses données depuis Kavalog ou Excel',4,'Import'],['Brancher Claude ou ChatGPT sur l’écurie',6,'Connecteurs']];
var FAQ=[['Comment ajouter un cheval avec son numéro SIRE ?','Dans Chevaux, touchez « Ajouter un cheval », tapez son nom, son numéro SIRE, sa race et sa robe. Le lien vers sa fiche publique IFCE est ajouté. Le remplissage automatique depuis l’IFCE arrive bientôt.'],['Un adhérent n’a pas reçu sa facture','Ouvrez sa fiche, onglet Factures, puis « Renvoyer ». Vérifiez aussi son adresse e-mail dans le profil.'],['Comment transmettre les licences à la FFE ?','Stabl prépare les lots de licences. La télétransmission directe attend l’agrément de la FFE : en attendant, vous les saisissez dans votre espace FFE en un copier-coller.'],['Puis-je partir avec mes données ?','Oui, à tout moment : Réglages, Abonnement, « Exporter toutes mes données ». Vous recevez des fichiers Excel, un export comptable et vos documents.'],['Mes salariés voient-ils les factures ?','Non. Chaque rôle a ses droits, réglables dans Réglages, Rôles et permissions.'],['Que se passe-t-il sans réseau à l’écurie ?','L’application de l’équipe continue de marcher : tournée, soins, appel. Tout part dès le retour du réseau.']];
function secAide(){var seen=RG.seen||{};
  return head('Aide et tutoriels','Des vidéos courtes, des réponses écrites et de vraies personnes, anciennes gérantes d’écurie, pour vous répondre.')+
   '<div class="g3">'+[['phone','Téléphone','01 23 45 67 89','Du lundi au samedi, de 8 h à 20 h','call'],['video','Visio avec Marion','30 minutes, avec partage d’écran','Créneaux dès aujourd’hui','visio'],['chat','Messagerie','Réponse en 12 minutes en moyenne','7 jours sur 7','msg']].map(function(c){return '<button class="card pad stack hover" style="--g:8px;text-align:left" data-help="'+c[4]+'"><span class="av sq" style="--c:var(--acc-pale);color:var(--acc)">'+ICON(c[0])+'</span><b>'+c[1]+'</b><div class="s">'+c[2]+'</div><div class="xs mut">'+c[3]+'</div></button>'}).join('')+'</div>'+
   '<div class="card"><div class="ch" style="padding-bottom:6px"><h3>Tutoriels en vidéo</h3><span class="xs mut">'+Object.keys(seen).length+' vus sur '+TUT.length+'</span></div>'+TUT.map(function(t,i){return '<button class="pfr-r pf-tap" style="width:100%;text-align:left" data-tut="'+i+'"><span class="av sq" style="--c:var(--navy);color:var(--navy-ink)">'+ICON('play','sm')+'</span><div class="grow"><div class="t">'+t[0]+'</div><div class="d">'+t[2]+' · '+t[1]+' min</div></div><div class="ctl">'+(seen[i]?'<span class="chip ok dot">Vu</span>':ICON('right','sm'))+'</div></button>'}).join('')+'</div>'+
   '<div class="card"><div class="ch"><h3>Questions fréquentes</h3></div><div class="cb stack" style="--g:10px"><div class="search"><span>'+ICON('search','sm')+'</span><input class="in" data-fq placeholder="Chercher dans l’aide, par exemple « licence »" aria-label="Chercher dans l’aide"></div><div class="stack" style="--g:6px" data-faq>'+FAQ.map(function(f){return '<details class="pfp-faq"><summary>'+f[0]+ICON('down','sm')+'</summary><p>'+f[1]+'</p></details>'}).join('')+'</div><div class="s mut" data-fqn style="display:none">Aucune réponse écrite. Posez la question à Marion par la messagerie.</div></div></div>'}
function tutSheet(i){var t=TUT[i],ch=['Le principe','Pas à pas','Les pièges à éviter','Pour aller plus loin'];
  var sh=P.sheet({title:t[0],icon:'video',wide:true,body:'<div class="stack" style="--g:14px"><div class="pfp-vid"><button class="pfp-play" data-play title="Lire la vidéo">'+ICON('play')+'</button><div class="pfp-vb"><i data-vp></i></div><span class="pfp-vt num" data-vt>0:00 / '+t[1]+':00</span></div><div><div class="b s" style="margin-bottom:8px">Chapitres</div><div class="card flat">'+ch.map(function(c,k){return '<div class="li"><span class="num xs mut" style="width:34px">'+Math.floor(k*t[1]/4)+':'+(k%2?'30':'00')+'</span><div class="grow t">'+c+'</div></div>'}).join('')+'</div></div></div>',foot:'<button class="btn" data-x2>Fermer</button><button class="btn pri" data-seen>'+ICON('check','sm')+'Marquer comme vu</button>'});
  var tm=null,p=0;sh.querySelector('[data-play]').onclick=function(){var b=this;if(tm){clearInterval(tm);tm=null;b.innerHTML=ICON('play');return}b.innerHTML=ICON('pause');tm=setInterval(function(){if(!sh.isConnected){clearInterval(tm);return}p=Math.min(100,p+2);sh.querySelector('[data-vp]').style.width=p+'%';var s=Math.round(p/100*t[1]*60);sh.querySelector('[data-vt]').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' / '+t[1]+':00';if(p>=100){clearInterval(tm);tm=null;b.innerHTML=ICON('refresh')}},120)};
  sh.querySelector('[data-x2]').onclick=function(){sh.close()};
  sh.querySelector('[data-seen]').onclick=function(){RG.seen=RG.seen||{};RG.seen[i]=1;sh.close();P.rerender();P.toast('Tutoriel marqué comme vu')}}

/* ---------- Exporter toutes mes données ---------- */
function exportSheet(){var IT=[['members','Adhérents, familles et payeurs','148 fiches'],['horse','Chevaux, santé et registre d’élevage',D.horses.length+' fiches'],['invoice','Factures, avoirs et paiements','1 240 factures'],['accounting','Comptabilité au format FEC','Exercice 2026'],['planning','Planning, reprises et présences','Depuis septembre 2025'],['doc','Contrats signés et documents','312 PDF'],['team','Équipe, plannings et pointages',(D.staff.length-1)+' salariés et la gérante']];
  var sh=P.sheet({title:'Exporter toutes mes données',icon:'download',body:'<div class="stack" style="--g:14px"><p class="s" style="line-height:1.5">Vos données vous appartiennent. Stabl prépare une archive complète, lisible sans Stabl : tableaux Excel ou CSV, export comptable et documents.</p><div class="field"><span>Format des tableaux</span>'+U.seg([['xlsx','Excel'],['csv','CSV']],'xlsx','data-fmt')+'</div><div class="card flat">'+IT.map(function(x,i){return '<div class="li" data-it="'+i+'">'+ICON(x[0])+'<div class="grow"><div class="t">'+x[1]+'</div><div class="s">'+x[2]+'</div></div><span data-st>'+U.chk(true)+'</span></div>'}).join('')+'</div><div class="note">'+ICON('shield','sm')+'<span>Le lien de téléchargement est envoyé à claire.dumont@ecurie-tilleuls.example et expire dans 7 jours.</span></div></div>',
   foot:'<button class="btn" data-x2>Annuler</button><button class="btn pri" data-go2>'+ICON('download','sm')+'Préparer l’archive</button>'});
  sh.querySelector('[data-x2]').onclick=function(){sh.close()};
  sh.querySelector('[data-go2]').onclick=function(){var b=this,k=0;b.disabled=true;b.textContent='Préparation en cours';
    (function nx(){if(!sh.isConnected)return;var row=sh.querySelector('[data-it="'+k+'"]');if(row){row.querySelector('[data-st]').innerHTML='<span class="chip ok dot">Prêt</span>';k++;setTimeout(nx,P.RM?0:260)}else{b.disabled=false;b.innerHTML=ICON('check','sm')+'Archive prête';b.onclick=function(){sh.close();XF('file','stabl-export-complet-2026-11-17.json',JSON.stringify({export:'Stabl',club:D.club.name,date:'2026-11-17',adherents:D.members,chevaux:D.horses,reprises:D.lessons,factures:D.invoices,equipe:D.staff,soins:D.care,contrats:D.contracts},null,1),'Archive complète téléchargée (JSON lisible sans Stabl)')};P.toast('Archive prête, le lien est aussi parti par e-mail',{icon:'mail'})}})()}}

/* ---------- Grille de prix par âge ---------- */
var AGE=D.pfAge=D.pfAge||{cols:['Forfait annuel, 1 h par semaine','Carte de 10 séances','Stage à la journée'],rows:[['Baby-poney','3 à 5 ans',[290,95,40]],['Enfants','6 à 11 ans',[540,165,55]],['Adolescents','12 à 17 ans',[590,175,60]],['Étudiants','18 à 25 ans',[620,185,65]],['Adultes','26 ans et plus',[680,195,65]]],ext:15,auto:true};
function extP(v){return Math.round(v*(1+AGE.ext/100))}
function ageGrid(){return '<div class="card"><div class="ch"><div><h3>Grille par âge et prix non-adhérent</h3><div class="xs mut" style="margin-top:2px">Touchez un prix pour le modifier</div></div>'+U.tog(AGE.auto,'pfr-auto')+'</div><div class="cb stack" style="--g:12px"><div class="s mut">Appliquer la tranche selon la date de naissance du cavalier, au 1er septembre</div>'+
   '<div class="tw card flat"><table class="tbl"><thead><tr><th>Tranche</th>'+AGE.cols.map(function(c){return '<th class="n">'+c+'</th>'}).join('')+'</tr></thead><tbody>'+AGE.rows.map(function(r,i){return '<tr><td><b>'+r[0]+'</b><div class="xs mut">'+r[1]+'</div></td>'+r[2].map(function(v,j){return '<td class="n"><button class="pfp-pr" data-age="'+i+':'+j+'" title="Modifier le prix"><b class="num">'+F.eur(v)+'</b><small>non-adhérent '+F.eur(extP(v))+'</small></button></td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'+
   '<div class="pfr-r" style="padding:0;min-height:0"><div class="grow"><div class="t">Majoration pour les non-adhérents</div><div class="d">Cavaliers de passage et extérieurs, sur toute la grille</div></div><div class="ctl">'+'<div class="pfr-stp"><button class="btn sm icon ghost" data-ex="-5" title="Moins">'+ICON('minus','sm')+'</button><b style="min-width:46px">'+AGE.ext+' %</b><button class="btn sm icon ghost" data-ex="5" title="Plus">'+ICON('plus','sm')+'</button></div>'+'</div></div>'+
   '<div class="note">'+ICON('child','sm')+'<span>Exemple : Jules Martin, 9 ans, paie le forfait annuel <b>'+F.eur(AGE.rows[1][2][0])+'</b>. Sans adhésion, ce serait <b>'+F.eur(extP(AGE.rows[1][2][0]))+'</b>.</span></div></div></div>'}

/* ---------- Vrai club : sections branchées sur le serveur, sans contenu de la démo ---------- */
function rIn(id,l,v,o){o=o||{};return '<label class="field'+(o.span?' span2':'')+'"><span>'+l+'</span><input class="in" id="'+id+'" value="'+esc(v||'')+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+(o.im?' inputmode="'+o.im+'"':'')+'></label>'}
function secClubR(){var c=D.club||{},a=c._addr||{};
  return head('Identité du club','Ces informations figurent sur vos factures, vos e-mails et l’espace de vos adhérents.','<button class="btn sm pri" data-rsave="club">'+ICON('check','sm')+'Enregistrer</button>')+
   '<div class="card pad"><div class="g2" style="--g:12px">'+rIn('rc-name','Nom du club',c.name)+rIn('rc-siret','SIRET',c.siret,{im:'numeric',ph:'14 chiffres'})+rIn('rc-line1','Adresse',a.line1||(!c._addr?c.address:''),{span:1})+rIn('rc-zip','Code postal',a.zip,{im:'numeric'})+rIn('rc-city','Ville',a.city||c.city)+rIn('rc-email','E-mail du club',c.email,{im:'email'})+rIn('rc-phone','Téléphone',c.phone,{im:'tel'})+rIn('rc-ffe','Numéro FFE',c.ffe)+'</div></div>'+
   /* logo du club : vrai envoi (POST /api/onboarding/logo), repris sur les factures et les e-mails */
   '<div class="card pad stack" style="--g:12px"><b class="s">Logo du club</b><div class="hrow wrap" style="--g:14px"><span style="width:64px;height:64px;border-radius:14px;border:1px solid var(--line);display:grid;place-items:center;overflow:hidden;flex:none;background:var(--card)">'+(c.logo_url?'<img src="'+esc(c.logo_url)+'" alt="Logo du club" style="width:100%;height:100%;object-fit:contain">':ICON('image'))+'</span>'+
    '<div class="grow s mut" style="min-width:180px">PNG ou JPEG, 1 Mo au plus. Il figure sur vos factures et vos e-mails.</div><label class="btn sm" data-logo style="cursor:pointer">'+ICON('upload','sm')+(c.logo_url?'Changer':'Ajouter')+'<input type="file" accept="image/png,image/jpeg" data-logo-file hidden></label>'+(window.PL&&PL.siteLogo?'<button class="btn sm" data-logo-site>'+ICON('globe','sm')+'Depuis mon site</button>':'')+(c.logo_url?'<button class="btn ghost sm" data-logo-del>'+ICON('trash','sm')+'Retirer</button>':'')+'</div><div data-cf-msg></div></div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">Couleur et adresse du portail adhérent</b>'+P.soon('Pas encore disponible')+'</div><p class="s mut" style="margin:0">Vos adhérents ouvrent Stabl avec le lien de leur invitation. La couleur du club sur leur espace arrive bientôt.</p></div>'}
function secEtabR(){var cl=(window.PL&&PL.clubs)||[],RF={owner:'Gérant titulaire',manager:'Gérant',staff:'Équipe',coach:'Coach',member:'Adhérent',accountant:'Comptable',provider:'Praticien'};
  return head('Établissement et rôle','Un seul compte pour tous vos établissements. Chacun garde ses réglages, ses données et ses droits.',null,true)+
   '<div class="card" style="overflow:hidden"><div class="pfr-gh"><span>Mes établissements</span></div>'+(cl.length?cl:[{id:PL.clubId,name:D.club.name,role:PL.role}]).map(function(e){var cur=e.id===PL.clubId;return '<div class="pfr-r"><span class="av sq" style="--c:'+(cur?'var(--acc-pale)':'var(--bg-2)')+';color:var(--'+(cur?'acc':'mut')+')">'+ICON('stable')+'</span><div class="grow"><div class="t">'+esc(e.name||'')+'</div><div class="d">'+esc(RF[e.role]||e.role||'')+'</div></div><div class="ctl">'+(cur?'<span class="chip acc dot">Ouvert</span>':'<button class="btn sm" data-rclub="'+esc(e.id)+'">Ouvrir</button>')+'</div></div>'}).join('')+'</div>'}
function secRolesR(){
  return head('Rôles et permissions','Chaque rôle voit et modifie seulement ce qui le concerne : gérant, équipe, coach, adhérent, comptable, vétérinaire ou maréchal.','<button class="btn sm pri" data-go="lv-acces">'+ICON('mail','sm')+'Inviter une personne</button>')+
   '<div class="card">'+[['Gérant','Tout le club, la facturation et les réglages'],['Équipe','Chevaux, soins, tâches, stocks, planning et présences. Ni factures, ni chiffre d’affaires'],['Coach','Ses reprises et ses élèves'],['Adhérent','Sa fiche et sa famille, ses chevaux, les reprises, ses factures, ses contrats'],['Comptable','Factures et exports comptables, en lecture'],['Vétérinaire, maréchal','Les chevaux suivis et leurs soins, sans données financières']].map(function(r){return row(r[0],r[1],'<span class="chip">'+ICON('shield','sm')+'Fixé</span>')}).join('')+'</div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">Rôles et droits sur mesure</b>'+P.soon('Pas encore disponible')+'</div>'+P.soonBox('Bientôt dans Stabl','Créer un rôle (chef d’écurie, stagiaire…) et choisir case par case ce qu’il voit. Aujourd’hui : les rôles ci-dessus, avec leurs droits fixés par Stabl.')+'</div>'}
function secInstR(){var A=D.club.arenas||[],b=+D.club.boxes||0;
  return head('Pistes et installations','Les pistes, carrières et manèges de votre club, utilisés par le planning.')+
   '<div class="card">'+(A.length?A.map(function(a){return row(esc(a.name||'Piste'),esc(a.kind||''),'<span class="chip">'+ICON('arena','sm')+'Planning</span>')}).join(''):U.empty('arena','Aucune installation','Les installations choisies à l’inscription apparaissent ici.'))+'</div>'+
   '<div class="card">'+row('Nombre de boxes',b?b+' boxes':'À renseigner','<span class="chip">'+(b||'–')+'</span>')+'</div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">Réservation des pistes par les propriétaires, fermeture automatique par météo</b>'+P.soon('Pas encore disponible')+'</div></div>'}
function secResaR(){
  return head('Réservation et annulation','Comment vos cavaliers réservent aujourd’hui dans Stabl.')+
   '<div class="card">'+row('Réservation en ligne','Le cavalier s’inscrit dans une reprise depuis son espace tant qu’il reste de la place','<span class="chip ok dot">Actif</span>')+row('Liste d’attente','Reprise complète : le cavalier s’inscrit sur la liste ; quand une place se libère, le premier est prévenu par e-mail','<span class="chip ok dot">Actif</span>')+row('Rattrapage d’une absence','À l’appel, la séance d’un absent est recréditée : carte rechargée ou rattrapage ajouté','<span class="chip ok dot">Actif</span>')+'</div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">Délais d’ouverture, de clôture et d’annulation sans frais</b>'+P.soon('Pas encore disponible')+'</div>'+P.soonBox('Bientôt dans Stabl','Fixer un délai d’annulation appliqué tout seul (passé ce délai, la séance est due). Aujourd’hui, l’annulation tardive se règle à l’appel.')+'</div>'}
function secTarifsR(){var Fo=(D.forfaits||[]).filter(function(f){return f.name});
  return head('Tarifs et forfaits','Les forfaits de votre club, utilisés pour les adhérents et les factures.')+
   '<div class="card">'+(Fo.length?Fo.map(function(f){return row(esc(f.name),esc(f.kind||''),f.price?'<b class="num">'+F.eur(f.price)+'</b>':'<span class="mut s">Prix à définir</span>')}).join(''):U.empty('tag','Aucun forfait','Les forfaits préparés à l’inscription apparaissent ici.'))+'</div>'+
   '<div class="note">'+ICON('percent','sm')+'<span>Le taux de TVA se choisit sur chaque ligne de facture. Repère : 5,5 % pour l’enseignement et l’accès aux installations, 20 % pour la pension. À vérifier avec votre comptable.</span></div>'}
function secSecuR(){
  return head('Sécurité et RGPD','Vous êtes responsable des données de vos adhérents, Stabl est votre sous-traitant. Données hébergées dans l’Union européenne.')+
   '<div class="card">'+row('Mots de passe','Chiffrés (PBKDF2), jamais stockés en clair','<span class="chip ok dot">Actif</span>')+row('Accès par rôle','Chaque rôle ne voit que ce qui le concerne','<span class="chip ok dot">Actif</span>')+row('Qui a accès au club','Invitations, rôles, suspension d’un accès','<button class="btn sm" data-go="lv-acces">Ouvrir</button>')+row('Export complet du club','Toutes vos données en une archive ZIP (CSV)','<button class="btn sm" data-go="lv-abonnement">'+ICON('download','sm')+'Exporter</button>')+'</div>'+
   '<div class="card pad stack" style="--g:10px"><div class="hrow" style="gap:8px"><b class="s">Double authentification, journal de connexion, export et effacement par adhérent en un geste</b>'+P.soon('Pas encore disponible')+'</div><p class="s mut" style="margin:0">Pour une demande d’accès ou d’effacement d’un adhérent aujourd’hui : l’export complet contient sa fiche, et vous pouvez supprimer sa fiche dans Adhérents (les factures restent conservées 10 ans, obligation légale).</p></div>'}
function secAboR(){return head('Abonnement Stabl','Votre formule, votre essai et vos factures Stabl.','<button class="btn sm pri" data-go="lv-abonnement">'+ICON('card','sm')+'Ouvrir l’abonnement</button>')}
function renderSet(el,ctx){
  if(ctx.params.sec){RG.sec=ctx.params.sec;delete ctx.params.sec}
  var SB={prefs:secPrefs,etab:secEtab,aide:secAide,modules:secModules,roles:secRoles,club:secClub,tarifs:secTarifs,inst:secInst,resa:secResa,notifs:secNotifs,secu:secSecu,abo:secAbo};
  if(P.real())Object.assign(SB,{etab:secEtabR,roles:secRolesR,club:secClubR,tarifs:secTarifsR,inst:secInstR,resa:secResaR,secu:secSecuR,abo:secAboR});
  var body=(SB[RG.sec]||secModules)(ctx);
  el.innerHTML=U.ph('Réglages','Adaptez Stabl à votre club. Les bons choix sont déjà faits : ne changez que ce qui vous gêne.')+
   '<div class="pfr-lay"><nav class="pfr-nav scroll-x"><button class="pfr-club" data-sec="club" title="Identité du club"><span class="pfr-cl0">'+LOGO(26,'var(--on-navy)','var(--navy)')+'</span><span class="grow"><b>'+esc(D.club&&D.club.name||'Écurie des Tilleuls')+'</b><small>'+(P.real()?esc((D.club.plan_status==='trialing'?'Essai gratuit':D.club.plan?'Formule '+String(D.club.plan).charAt(0).toUpperCase()+String(D.club.plan).slice(1):'Sans formule')+(+D.club.boxes?' · '+D.club.boxes+' boxes':'')):'Formule Club · 46 boxes')+'</small></span>'+ICON('right','sm')+'</button>'+SECS.map(function(g,gi){var dc=['d-acc','d-cavaliers','d-chevaux','d-argent'][gi];return '<div class="pfr-ng">'+g[0]+'</div>'+g[1].map(function(s){return '<button class="pfr-nb '+dc+'" data-sec="'+s[0]+'" aria-current="'+(s[0]===RG.sec)+'"><span class="ico sm">'+ICON(s[2])+'</span>'+s[1]+'</button>'}).join('')}).join('')+'</nav><div class="stack'+(X.q?'':' rise')+'" style="--g:14px" data-body>'+body+'</div></div>';
  var q=function(s){return el.querySelector(s)},view=el.closest('.view');
  (function(){var cur=null;SECS.forEach(function(g,gi){g[1].forEach(function(x){if(x[0]===RG.sec)cur=[x[2],['d-acc','d-cavaliers','d-chevaux','d-argent'][gi]]})});var h=q('[data-body] .pfr-h');if(cur&&h&&!h.querySelector('.pfr-hi')){var w=h.firstElementChild;if(w)w.insertAdjacentHTML('beforebegin','<span class="ico lg pfr-hi '+cur[1]+'">'+ICON(cur[0],'lg')+'</span>')}})();
  function keep(fn){var y=view.scrollTop;X.q=true;try{fn()}finally{X.q=false}var v=P.$('.view',P.app());if(v){v.style.scrollBehavior='auto';v.scrollTop=y;v.style.scrollBehavior=''}}
  on(el,'[data-sec]',function(b){if(RG.sec===b.getAttribute('data-sec'))return;RG.sec=b.getAttribute('data-sec');RG.sw=1;P.rerender()});
  if(RG.sw){RG.sw=0;var bd=el.querySelector('[data-body]');if(bd)bd.classList.add('pf-sw')}
  var cn=q('.pfr-nb[aria-current="true"]');if(cn&&cn.scrollIntoView&&ctx.mobile)cn.scrollIntoView({block:'nearest',inline:'center'});
  /* interactions génériques */
  on(el,'.pfr-stp [data-s]',function(b){var v=b.parentNode.querySelector('b');v.textContent=Math.max(0,+v.textContent+ +b.getAttribute('data-s'))});
  on(el,'[data-save]',function(){P.toast('Réglages enregistrés')});
  var S=RG.sec,SR=S;if(P.real()&&{etab:1,club:1,roles:1,tarifs:1,inst:1,resa:1,secu:1,abo:1}[S])S='_r_'+S;
  if(S==='modules'){
    function setOff(list){keep(function(){P.prefs.setOff(RG.role,list)})}
    var pt=q('[data-pftype]');if(pt)pt.onclick=function(){P.profileSheet(false)};
    if(RG.fx){var fx=RG.fx;RG.fx=null;var nb=q('[data-pffn]');if(nb&&!P.RM){nb.classList.add('pff-bump')}
      fx.ids.forEach(function(id){var a=P.$('.nv[data-go="'+id+'"]',P.app());if(a){a.classList.add('pff-new');setTimeout(function(){a.classList.remove('pff-new')},2400)}})}
    on(el,'[data-feat]',function(b){var k=b.getAttribute('data-feat'),v=b.getAttribute('aria-checked')!=='true',f=P.FEATS.filter(function(x){return x[0]===k})[0];
      b.setAttribute('aria-checked',v);var row=b.closest('.pff-f');if(row)row.classList.toggle('on',v);
      setTimeout(function(){var fx=featSet(k,v);keep(function(){P.renderShell()});
        P.toast((v?'« '+f[1]+' » est activé':'« '+f[1]+' » est désactivé')+(fx.add.length||fx.rem.length?' : '+(fx.add.length?fx.add.length+' écran'+(fx.add.length>1?'s':'')+' ajouté'+(fx.add.length>1?'s':''):fx.rem.length+' écran'+(fx.rem.length>1?'s':'')+' retiré'+(fx.rem.length>1?'s':''))+' du menu':''),{icon:'checkc',undo:function(){featSet(k,!v);RG.fx=null;keep(function(){P.renderShell()})}})},P.RM?0:260)});
    function elevTog(v){var off=P.prefs.off('gerant').filter(function(x){return x!=='elevage'}),was=P.prefs.get('elevage',true)!==false&&P.prefs.off('gerant').indexOf('elevage')<0,on=v===undefined?!was:v;P.prefs.set('elevage',on);if(!on)off.push('elevage');setOff(off);if(v===undefined)P.toast(on?'Élevage activé : l’onglet Reproduction apparaît sur les fiches des juments':'Élevage masqué : l’onglet Reproduction disparaît des fiches',{icon:'heart',undo:function(){elevTog(was)}})}
    on(el,'[data-vr]',function(b){RG.role=b.getAttribute('data-vr');keep(P.rerender)});
    on(el,'[data-mod]',function(b){if(b.getAttribute('data-mod')==='elevage'){elevTog();return}var id=b.getAttribute('data-mod'),off=P.prefs.off(RG.role).slice(),i=off.indexOf(id),t=b.closest('.pfr-r').querySelector('.t').textContent;if(i>=0)off.splice(i,1);else off.push(id);setOff(off);P.toast(i>=0?'« '+t+' » est de retour dans la vue '+RL[RG.role].toLowerCase():'« '+t+' » est masqué pour la vue '+RL[RG.role].toLowerCase(),{undo:function(){var o=P.prefs.off(RG.role).slice(),k=o.indexOf(id);if(k>=0)o.splice(k,1);else o.push(id);setOff(o)}})});
    on(el,'[data-preset]',function(b){var p=PRESETS[+b.getAttribute('data-preset')];setOff(p[1]);P.toast('Modèle « '+p[0]+' » appliqué : '+(p[1].length?p[1].length+' modules masqués':'tous les modules sont actifs'))});
    q('[data-reset]').onclick=function(){setOff([]);P.toast('Tous les modules de la vue '+RL[RG.role].toLowerCase()+' sont actifs')};
  }
  if(S==='roles'){
    on(el,'[data-lv]',function(b){var k=b.getAttribute('data-lv').split(':'),r=RIGHTS[+k[0]],j=+k[1];if(j===0){P.toast('Le rôle Gérant garde tous les droits',{icon:'lock'});return}var v=(r[2][j]+1)%4;r[2][j]=v;b.className='pfr-lv l'+v;b.textContent=v?LV[v]:'·'});
    on(el,'[data-rv]',function(b){var k=b.getAttribute('data-rv').split(':');if(+k[1]===0){P.toast('Le rôle Gérant garde tous les droits',{icon:'lock'});setTimeout(function(){keep(P.rerender)},0);return}RIGHTS[+k[0]][2][+k[1]]=+k[2]});
    on(el,'[data-pr]',function(b){RG.pr=+b.getAttribute('data-pr');keep(P.rerender)});
    on(el,'[data-srole]',function(b){var s=D.staff[+b.getAttribute('data-srole')];P.toast(s.first+' '+s.last+' a maintenant le rôle '+b.value)},'change');
    q('[data-newrole]').onclick=function(){P.sheet({title:'Créer un rôle',icon:'shield',body:'<div class="stack" style="--g:14px"><label class="field"><span>Nom du rôle</span><input class="in" data-rn value="Maréchal et vétérinaire"></label><div class="field"><span>Partir des droits de</span>'+U.seg(['Soigneur','Coach ext.','Aucun droit'],'Soigneur','data-base')+'</div><div class="note">'+ICON('info','sm')+'<span>Idéal pour un intervenant extérieur : il voit les chevaux qu’il suit et note ses soins, sans compte complet.</span></div></div>',foot:'<button class="btn pri" data-mk>Créer le rôle</button>'});var sh=sheet();sh.querySelector('[data-mk]').onclick=function(){var n=sh.querySelector('[data-rn]').value||'Nouveau rôle';if(ROLES.length<9){ROLES.push([n.length>12?n.slice(0,11)+'…':n,'0']);RIGHTS.forEach(function(r){r[2].push(r[0]==='Chevaux'?3:0)})}sh.close();P.rerender();P.toast('Rôle « '+n+' » créé')}};
    q('[data-invite]').onclick=function(){P.sheet({title:'Inviter une personne',icon:'mail',body:'<div class="stack" style="--g:14px"><label class="field"><span>E-mail ou téléphone</span><input class="in" data-em value="camille.herve@exemple.fr"></label><label class="field"><span>Rôle</span>'+sel(ROLES.map(function(r){return r[0]}),'Soigneur')+'</label><div class="card flat">'+row('Exiger la double authentification','Recommandé pour tout accès aux factures',U.tog(true))+'</div></div>',foot:'<button class="btn pri" data-snd>'+ICON('send','sm')+'Envoyer l’invitation</button>'});var sh=sheet();sh.querySelector('[data-snd]').onclick=function(){var e=sh.querySelector('[data-em]').value;sh.close();P.toast('Invitation envoyée à '+e)}};
  }
  if(S==='club'){
    /* « Enregistrer » écrit vraiment l'identité du club (avant : simple message, le SIRET ne pouvait pas être corrigé après l'inscription) */
    on(el,'[data-save]',function(){var c=D.club,v={},a0=typeof c.address==='string'?c.address:'';$$('[data-ck]',el).forEach(function(i){v[i.getAttribute('data-ck')]=i.value.trim()});
      var si=v.siret.replace(/\D/g,'');if(si&&si.length!==14){P.toast('Le SIRET compte 14 chiffres',{icon:'alert'});return}
      if(v.name)c.name=v.name;c.short=v.short||c.name;c.siret=si;c.ffe=v.ffe;c.phone=v.phone;c.email=v.email;
      var ad=null;if(v.address!==a0){var m=/^(.*?),?\s*(\d{5})\s+(.+)$/.exec(v.address);c.address=v.address;ad=m?{line1:m[1].replace(/,\s*$/,''),zip:m[2],city:m[3]}:{line1:v.address};if(m)c.city=m[3]}
      if(P.real()&&PL.saveClubLegal)PL.saveClubLegal(Object.assign({},c,ad?{address:ad}:{addr:null,address:null}));
      keep(P.rerender)});
    on(el,'[data-tint]',function(b){RG.tint=b.getAttribute('data-tint');P.prefs.set('club:tint',RG.tint);$$('[data-tint]',el).forEach(function(x){x.setAttribute('aria-pressed',x===b)});q('[data-ph]').style.setProperty('--pc',RG.tint);P.toast('Teinte « '+b.title+' » appliquée au portail adhérent')});
    q('[data-wel]').oninput=function(){q('[data-welp]').textContent=this.value||'Bienvenue'};
    q('[data-logo]').onclick=function(){P.toast('Logo mis à jour sur le portail et les documents',{icon:'image'})};
    q('[data-cpp]').onclick=function(){X.clip('https://tilleuls.stablapp.fr','Adresse du portail copiée')};
  }
  if(S==='tarifs'&&!P.real()){
    function tsheet(t){var nw=!t;t=t||{n:'',k:'Séance',p:30,u:'la séance',tva:5.5,web:true};P.sheet({title:nw?'Ajouter un tarif':t.n,icon:'tag',body:'<div class="stack" style="--g:14px"><label class="field"><span>Nom de la prestation</span><input class="in" data-n value="'+esc(nw?'Séance découverte':t.n)+'"></label><div class="g2" style="--g:12px"><label class="field"><span>Prix TTC en euros</span><input class="in num" data-p inputmode="decimal" value="'+t.p+'"></label><label class="field"><span>Taux de TVA</span>'+sel(['5,5 %','20 %','Non applicable'],t.tva===20?'20 %':t.tva?'5,5 %':'Non applicable','data-v')+'</label></div><label class="field"><span>Famille</span>'+sel(['Forfait','Carte','Séance','Stage','Pension','Concours','Licence'],t.k,'data-k')+'</label><div class="card flat">'+row('Vendu en ligne','Visible sur le portail adhérent',U.tog(t.web,'t-web'))+'</div><dl class="pf-kv"><dt>Hors taxes</dt><dd class="num" data-ht></dd><dt>Compte comptable</dt><dd class="pf-mono">706100</dd></dl></div>',foot:(nw?'':'<button class="btn danger" data-del>Supprimer</button>')+'<button class="btn pri" data-ok>'+(nw?'Ajouter le tarif':'Enregistrer')+'</button>'});
      var sh=sheet(),g=function(s){return sh.querySelector(s)};function ht(){var r=g('[data-v]').value==='20 %'?20:g('[data-v]').value==='5,5 %'?5.5:0;g('[data-ht]').textContent=F.eur((parseFloat(String(g('[data-p]').value).replace(',','.'))||0)/(1+r/100),true);return r}ht();g('[data-p]').oninput=ht;g('[data-v]').onchange=ht;
      g('[data-ok]').onclick=function(){t.n=g('[data-n]').value;t.p=parseFloat(String(g('[data-p]').value).replace(',','.'))||0;t.tva=ht();t.k=g('[data-k]').value;t.web=g('#t-web').getAttribute('aria-checked')==='true';if(nw)TARIFS.push(t);sh.close();keep(P.rerender);P.toast(nw?'Tarif « '+t.n+' » ajouté':'Tarif « '+t.n+' » enregistré')};
      if(!nw)g('[data-del]').onclick=function(){var i=TARIFS.indexOf(t);TARIFS.splice(i,1);sh.close();keep(P.rerender);P.toast('Tarif supprimé',{undo:function(){TARIFS.splice(i,0,t);keep(P.rerender)}})}}
    on(el,'[data-web]',function(b,e){e.stopPropagation();var t=TARIFS[+b.getAttribute('data-web')];t.web=!t.web;b.setAttribute('aria-checked',t.web);P.toast(t.web?'« '+t.n+' » est en vente en ligne':'« '+t.n+' » n’est plus vendu en ligne')});
    on(el,'[data-tar]',function(b){tsheet(TARIFS[+b.getAttribute('data-tar')])});q('[data-newt]').onclick=function(){tsheet()};
  }
  if(S==='inst'){
    on(el,'[data-edi]',function(b){var a=D.club.arenas[+b.getAttribute('data-edi')];P.sheet({title:a.name,icon:'arena',body:'<div class="stack" style="--g:14px"><label class="field"><span>Nom</span><input class="in" data-n value="'+esc(a.name)+'"></label><div class="g2" style="--g:12px"><label class="field"><span>Type de sol</span><input class="in" data-k value="'+esc(a.kind)+'"></label><label class="field"><span>Dimensions</span><input class="in" data-z value="'+esc(a.size)+'"></label></div><div class="card flat">'+row('Hersage à suivre','Une tâche est créée après 20 h d’utilisation',U.tog(true))+row('Visible sur le portail adhérent','Avec son état du jour',U.tog(true))+'</div></div>',foot:'<button class="btn pri" data-ok>Enregistrer</button>'});var sh=sheet();sh.querySelector('[data-ok]').onclick=function(){a.name=sh.querySelector('[data-n]').value;a.kind=sh.querySelector('[data-k]').value;a.size=sh.querySelector('[data-z]').value;sh.close();keep(P.rerender);P.toast('« '+a.name+' » enregistré')}});
    q('[data-newi]').onclick=function(){P.toast('Nouvelle installation ajoutée : complétez sa fiche',{icon:'arena'})};
    q('[data-newp]').onclick=function(){var d=document.createElement('span');d.className='chip lg pop';d.innerHTML=ICON('paddock','sm')+'Nouveau paddock';q('[data-pads]').appendChild(d);P.toast('Paddock ajouté')};
  }
  if(S==='resa'){function txt(){var v=function(k){return q('[data-rule="'+k+'"]').value.toLowerCase()};q('[data-rtxt]').innerHTML='Vous pouvez réserver une reprise <b>'+v('open')+'</b>. L’annulation est sans frais <b>'+v('free')+'</b> la séance. Passé ce délai, '+v('late').replace('la séance','<b>la séance')+'</b>. Un rattrapage reste valable <b>'+v('catch')+'</b>.'}txt();on(el,'[data-rule]',txt,'change')}
  if(SR==='club'&&P.real())on(el,'[data-rsave]',function(b){var v=function(i){var x=q('#'+i);return x?x.value.trim():''},sir=v('rc-siret').replace(/\D/g,'');
    if(sir&&sir.length!==14){P.toast('Le SIRET doit compter 14 chiffres.',{icon:'alert'});return}
    var body={name:v('rc-name')||undefined,email:v('rc-email')||undefined,phone:v('rc-phone')||undefined,ffe:v('rc-ffe')||undefined,address:{line1:v('rc-line1'),zip:v('rc-zip'),city:v('rc-city')}};if(sir)body.siret=sir;b.disabled=true;
    PL.patch('/api/onboarding/club',body).then(function(){b.disabled=false;var c=D.club;if(body.name){if(!c.short||c.short===c.name)c.short=body.name;c.name=body.name}c.email=body.email||c.email;c.phone=body.phone||c.phone;c.ffe=body.ffe||c.ffe;if(sir)c.siret=sir;c._addr=body.address;c.address=[body.address.line1,[body.address.zip,body.address.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');c.city=body.address.city||c.city;P.toast('Identité du club enregistrée');P.rerender()},function(e){b.disabled=false;PL.fail(e,'Identité du club')})});
  if(SR==='club'&&P.real()){var lmsg=function(t){var m=q('[data-cf-msg]');if(m)m.innerHTML=t?'<div class="note warn">'+ICON('alert','sm')+'<span>'+esc(t)+'</span></div>':''};
    var lf=q('[data-logo-file]');if(lf)lf.onchange=function(){var f=lf.files&&lf.files[0];lf.value='';if(!f)return;
      if(!/^image\/(png|jpeg)$/.test(f.type))return lmsg('Le logo doit être une image PNG ou JPEG.');if(f.size>1e6)return lmsg('Le logo dépasse 1 Mo : choisissez une image plus légère.');
      var fd=new FormData();fd.append('file',f,f.name||'logo');P.toast('Envoi du logo…',{icon:'upload'});
      PL.post('/api/onboarding/logo',fd).then(function(r){D.club.logo_key=r.logo_key;D.club.logo_url=r.url;P.toast('Logo enregistré : il figure sur vos prochaines factures',{icon:'image'});keep(P.rerender)},function(e){lmsg(PL.msg(e))})};
    on(el,'[data-logo-site]',function(){var site=null;try{site=localStorage.getItem('stabl.site')}catch(e){}
      P.sheet({title:'Logo depuis votre site',icon:'globe',body:function(b){b.innerHTML='<p class="s mut" style="margin:0 0 14px">Tapez l’adresse de votre site : nous y retrouvons votre logo. Touchez le bon pour l’enregistrer.</p><div data-sl-host></div>';
        PL.siteLogo.mount(b.querySelector('[data-sl-host]'),{site:site||(PL.onbAnswers&&PL.onbAnswers().website)||'',auto:true,onSite:function(v){try{localStorage.setItem('stabl.site',v)}catch(e){}},
          onSaved:function(r){D.club.logo_key=r.logo_key;D.club.logo_url=r.url;P.toast('Logo enregistré : il figure sur vos prochaines factures',{icon:'image'});var sh=sheet();setTimeout(function(){if(sh&&sh.close)sh.close();else P.closeSheets();keep(P.rerender)},700)}})}})});
    on(el,'[data-logo-del]',function(){PL.del('/api/onboarding/logo').then(function(){D.club.logo_key=null;D.club.logo_url=null;P.toast('Logo retiré');keep(P.rerender)},function(e){lmsg(PL.msg(e))})})}
  if(SR==='etab'&&P.real())on(el,'[data-rclub]',function(b){PL.post('/api/me/club',{club_id:b.getAttribute('data-rclub')}).then(function(){location.reload()},function(e){PL.fail(e)})});
  if(S==='notifs'&&P.real())on(el,'[data-mk]',function(b){var k=b.getAttribute('data-mk'),v=b.getAttribute('aria-pressed')!=='true',o={};o[k]=v;b.setAttribute('aria-pressed',v);b.disabled=true;
    PL.patch('/api/onboarding/club',{mail:o}).then(function(r){b.disabled=false;PL.settings=PL.settings||{};PL.settings.mail=(r&&r.mail)||Object.assign({},PL.settings.mail,o);P.toast(v?'E-mail activé':'E-mail désactivé',{icon:'mail'})},function(e){b.disabled=false;b.setAttribute('aria-pressed',!v);PL.fail(e,'Notifications')})});
  if(S==='notifs'){on(el,'[data-nt]',function(b){var k=b.getAttribute('data-nt').split(':');setTimeout(function(){NOTIFS[+k[0]][2][+k[1]]=b.getAttribute('aria-pressed')==='true'?1:0},0)});var hasPush=P.real()&&window.PL&&PL.push;
    q('[data-testn]').onclick=function(){if(hasPush)PL.push.test().catch(function(){});else P.toast('Notification d’essai envoyée sur votre téléphone',{icon:'bell'})};
    q('[data-pushon]').onclick=function(){if(hasPush){var sh2=PL.push.sheet(),t2=setInterval(function(){if(!sh2||!sh2.isConnected){clearInterval(t2);pst()}},800)}else P.toast('Notifications activées sur ce téléphone',{icon:'bell'})};
    function pst(){var el2=q('[data-pushst]');if(!el2||!hasPush)return;PL.push.status().then(function(st){el2.textContent=st.subscribed?'Activées sur cet appareil.':st.needsInstall?'Sur cet iPhone : ajoutez d’abord Stabl à l’écran d’accueil.':!st.supported?'Ce navigateur ne sait pas recevoir de notifications.':st.permission==='denied'?'Bloquées dans les réglages du téléphone.':'Pas encore activées sur cet appareil.';var bt=q('[data-pushon]');if(bt&&st.subscribed)bt.innerHTML=ICON('settings','sm')+'Gérer'}).catch(function(){})}pst()}
  if(S==='secu'){
    q('[data-remind]').onclick=function(){this.outerHTML='<span class="chip acc dot">Relancés</span>';P.toast('Rappel envoyé à Kévin et à Jade')};
    q('[data-explog]').onclick=function(){XF('csv','journal-connexions-90-jours.csv',[['Personne','Appareil','Lieu','Quand','État']].concat(LOGS.map(function(r){return [D.name(r[0]),r[1],r[2],r[3],r[4]==='ok'?'Réussie':'Bloquée']})),'Journal de connexion téléchargé')};
    on(el,'[data-out]',function(b){var n=b.getAttribute('data-out');b.outerHTML='<span class="chip">Déconnecté</span>';P.toast(n+' devra se reconnecter')});
    q('[data-block]').onclick=function(){this.outerHTML='<span class="chip acc dot">Lien envoyé</span>';P.toast('Lien de changement de mot de passe envoyé à Claire')};
    q('[data-reg]').onclick=function(){XF('pdf','registre-des-traitements.pdf',{titre:'Registre des traitements (RGPD)',sous:D.club.name+' · responsable : Claire Dumont',tableau:{cols:['Traitement','Finalité','Durée'],rows:[['Adhérents','Gestion des inscriptions','3 ans après départ'],['Facturation','Obligations comptables','10 ans'],['Chevaux','Registre sanitaire','5 ans'],['Équipe','Paie et plannings','5 ans'],['Caméras','Sécurité des boxes','30 jours']]},texte:['Données hébergées en France. Sous-traitant : Stabl (Marceau Ruis EI).']},'Registre des traitements téléchargé')};
    q('[data-pexp]').onclick=function(){var n=q('[data-pq]').value||'cette personne',b=this;b.disabled=true;b.innerHTML='Préparation de l’export';setTimeout(function(){if(b.isConnected){b.disabled=false;b.innerHTML=ICON('check','sm')+'Export prêt'}var mm=D.members.find(function(m){return norm(m.first+' '+m.last).indexOf(norm(n))>=0})||D.members[0];XF('file','donnees-'+P.xname(mm.first+' '+mm.last)+'.json',JSON.stringify({personne:mm,factures:D.invoices.filter(function(v){return v.member===mm.id})},null,2),'Données de '+mm.first+' '+mm.last+' téléchargées')},P.RM?0:900)};
    q('[data-anon]').onclick=function(){P.sheet({title:'Rendre la fiche anonyme',icon:'shield',body:'<div class="pfa-prev"><div class="pfa-ph">'+ICON('shield','sm')+'<span>Aperçu avant exécution</span><span class="chip acc">Irréversible</span></div><div class="pfa-pb"><h4>Famille Perrin, 3 personnes</h4><dl class="pf-kv"><dt>Effacé</dt><dd>Noms, adresses, téléphones, e-mails, photos, messages</dd><dt>Conservé</dt><dd>7 factures, sans nom, pendant 10 ans</dd><dt>Journal</dt><dd>La demande et sa date sont tracées</dd></dl><label class="hrow pf-tap" style="cursor:pointer">'+U.chk(false,'an')+'<span class="s b">Je confirme, cette action ne peut pas être annulée</span></label></div></div>',foot:'<button class="btn danger" data-ok disabled>Rendre anonyme</button>'});var sh=sheet(),ok=sh.querySelector('[data-ok]');sh.querySelector('.chk').addEventListener('click',function(){var c=this;setTimeout(function(){ok.disabled=c.getAttribute('aria-checked')!=='true'},0)});ok.onclick=function(){sh.close();var b=q('[data-anon]');if(b){b.outerHTML='<span class="chip ok dot">Fiche rendue anonyme le 17 nov.</span>'}P.toast('Famille Perrin rendue anonyme, factures conservées')}};
  }
  if(S==='abo'){
    on(el,'[data-dlf]',function(b){var id=b.getAttribute('data-dlf');XF('pdf','facture-stabl-'+id+'.pdf',{titre:'Facture '+id,sous:'Stabl · Marceau Ruis EI · SIREN 934 733 122',lignes:[['Client',D.club.name],['Objet','Abonnement Stabl Club, un mois'],['Montant HT','149,00 €'],['TVA 20 %','29,80 €'],['Total TTC','178,80 €'],['État','Payée par prélèvement']]},'Facture '+id+' téléchargée')});
    q('[data-allf]').onclick=function(){var M=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],rows=[['N°','Date','Période','Montant HT','TVA','Montant TTC']];for(var k=0;k<14;k++){var m=(8+k)%12,y=2025+Math.floor((8+k)/12),n=('0'+(m+1)).slice(-2);rows.push(['STB-'+y+'-'+n+'-0'+(300+k*8),'01/'+n+'/'+y,M[m]+' '+y,'149,00','29,80','178,80'])}XF('csv','factures-stabl.csv',rows,'14 factures Stabl téléchargées (depuis septembre 2025)')};q('[data-pm]').onclick=function(){P.toast('Un lien sécurisé vous a été envoyé pour changer de compte',{icon:'bank'})};
    q('[data-stop]').onclick=function(){P.sheet({title:'Résilier l’abonnement',icon:'card',body:'<p style="font-size:14.5px;line-height:1.5">Vous pouvez partir quand vous voulez. Avant de résilier, Stabl vous remet <b>toutes vos données</b> dans des fichiers Excel et un export comptable, et les garde 90 jours au cas où.</p><div class="note" style="margin-top:14px">'+ICON('phone','sm')+'<span>Un souci avec Stabl ? Marion vous rappelle aujourd’hui.</span></div>',foot:'<button class="btn" data-call>Être rappelée</button><button class="btn danger" data-exp>Exporter mes données d’abord</button>'});var sh=sheet();sh.querySelector('[data-call]').onclick=function(){sh.close();P.toast('Marion vous rappelle avant 12 h')};sh.querySelector('[data-exp]').onclick=function(){sh.close();exportSheet()}};
    on(el,'[data-expall],[data-expall2]',function(){exportSheet()});
    q('[data-plan]').onclick=function(){if(P.real()){P.go('lv-abonnement');return}var PL=[['Essentiel','59','25 chevaux, 2 comptes','Planning, fiches chevaux et adhérents, factures et paiement par carte'],['Club','149','Chevaux et équipe illimités','Pensions, prélèvements, soins, appli équipe, Stabl AI, compta'],['Domaine','289','Jusqu’à 3 sites ou activités','Tout Club, élevage et vente, API, interlocuteur dédié']],cur=1;
      P.sheet({title:'Changer de formule',icon:'card',wide:true,body:'<div class="g3" style="--g:10px">'+PL.map(function(p,i){return '<button class="pfr-plan" data-pl="'+i+'" aria-pressed="'+(i===cur)+'"><div class="hrow sp"><b>'+p[0]+'</b>'+(i===1?'<span class="chip acc">Actuelle</span>':'')+'</div><div class="pr num">'+p[1]+' € <small>HT par mois</small></div><div class="s b">'+p[2]+'</div><div class="s mut">'+p[3]+'</div></button>'}).join('')+'</div><div class="card flat" style="margin-top:14px">'+row('Détection vidéo dans les boxes','Cheval couché, agitation, colique',P.soon('Pas encore disponible'))+row('SMS','Rappels et urgences par SMS',P.soon('Pas encore disponible'))+'</div><div class="xs mut" style="margin-top:10px">Changement immédiat, au prorata. Sans engagement, sans commission sur vos encaissements.</div>',foot:'<button class="btn pri" data-ok disabled>Vous êtes déjà sur cette formule</button>'});
      var sh=sheet(),ok=sh.querySelector('[data-ok]');on(sh,'[data-pl]',function(b){cur=+b.getAttribute('data-pl');$$('[data-pl]',sh).forEach(function(x){x.setAttribute('aria-pressed',x===b)});ok.disabled=cur===1;ok.textContent=cur===1?'Vous êtes déjà sur cette formule':'Passer à la formule '+PL[cur][0]});ok.onclick=function(){sh.close();P.toast('Demande de passage à la formule '+PL[cur][0]+' enregistrée')}};
  }
  if(S==='prefs'){
    on(el,'[data-thm]',function(b){var v=b.getAttribute('data-thm'),r=document.documentElement;if(v==='auto'){r.removeAttribute('data-theme');P.store.set('theme',null)}else{r.setAttribute('data-theme',v);P.store.set('theme',v)}P.toast(v==='auto'?'Le thème suit maintenant votre appareil':v==='dark'?'Thème sombre activé':'Thème clair activé',{icon:v==='dark'?'moon':'sun'})});
    on(el,'[data-hue]',function(b){var h=b.getAttribute('data-hue');P.prefs.set('me:hue',h);applyMe();$$('[data-hue]',el).forEach(function(x){x.setAttribute('aria-pressed',x===b)});P.toast('Teinte « '+b.title+' » appliquée, pour vous seule',{icon:'palette'})});
    on(el,'[data-den]',function(b){var v=b.getAttribute('data-den');P.prefs.set('me:density',v);applyMe();P.toast(v==='compact'?'Densité compacte : plus de lignes à l’écran':'Densité confortable rétablie',{icon:'sliders'})});
    q('#pfp-keys').addEventListener('click',function(){var t=this;setTimeout(function(){var v=t.getAttribute('aria-checked')==='true';P.prefs.set('me:keys',v);keep(P.rerender);P.toast(v?'Raccourcis à une touche activés. Touche ? pour la liste':'Raccourcis à une touche désactivés',{icon:'cmd'})},0)});
    q('[data-pvb]').onclick=function(){P.toast('Voilà votre teinte en action')};
  }
  if(S==='etab'){
    on(el,'[data-est]',function(b){var k=b.getAttribute('data-est'),e=EST.find(function(x){return x[0]===k});RG.est=k;keep(P.rerender);P.toast(k==='til'?'Retour à l’Écurie des Tilleuls':'Vous êtes dans le '+e[1]+', en '+e[3].toLowerCase(),{icon:'swap'})});
    on(el,'[data-me]',function(b){var k=b.getAttribute('data-me'),r=MYR.find(function(x){return x[0]===k});RG.me=k;keep(P.rerender);P.toast('Vous êtes maintenant '+r[1].toLowerCase()+' · '+r[2],{icon:r[4]})});
    on(el,'[data-demo]',function(b){P.go(b.getAttribute('data-demo')==='proprio'?'adh-cheval':'competitions')});
    q('[data-addest]').onclick=function(){P.sheet({title:'Rejoindre un établissement',icon:'plus',body:'<div class="stack" style="--g:14px"><p class="s mut">Entrez le code reçu de l’établissement. Vos accès restent séparés : chaque écurie ne voit que ce qui la concerne.</p><label class="field"><span>Code d’invitation</span><input class="in pf-mono" data-cd value="VALLEE-4821"></label></div>',foot:'<button class="btn pri" data-j>Rejoindre</button>'});var sh=sheet();sh.querySelector('[data-j]').onclick=function(){sh.close();P.toast('Demande envoyée au Haras de la Vallée, vous serez prévenue')}};
  }
  if(S==='aide'){
    on(el,'[data-help]',function(b){var k=b.getAttribute('data-help');if(k==='call')P.toast('Appel du support Stabl en cours, Marion décroche',{icon:'phone'});else if(k==='visio'){if(X.helpSheet)X.helpSheet();else P.go('import',{do:'help'})}else{P.sheet({title:'Écrire au support',icon:'chat',body:'<div class="stack" style="--g:14px"><label class="field"><span>Votre question</span><textarea class="in" rows="4" data-qm>Comment facturer une demi-pension partagée entre deux familles ?</textarea></label><div class="note">'+ICON('clock','sm')+'<span>Réponse en 12 minutes en moyenne, par une ancienne gérante d’écurie.</span></div></div>',foot:'<button class="btn pri" data-sd>'+ICON('send','sm')+'Envoyer</button>'});var sh=sheet();sh.querySelector('[data-sd]').onclick=function(){sh.close();P.toast('Message envoyé au support, réponse sous 12 minutes en moyenne',{icon:'send'})}}});
    on(el,'[data-tut]',function(b){tutSheet(+b.getAttribute('data-tut'))});
    q('[data-fq]').oninput=function(){var v=X.norm(this.value.trim()),n=0;$$('.pfp-faq',el).forEach(function(d){var ok=!v||X.norm(d.textContent).indexOf(v)>=0;d.style.display=ok?'':'none';if(ok)n++;if(v&&ok)d.open=true});q('[data-fqn]').style.display=n?'none':''};
  }
  if(S==='tarifs'&&!P.real()){
    q('#pfr-auto').addEventListener('click',function(){var t=this;setTimeout(function(){AGE.auto=t.getAttribute('aria-checked')==='true';P.toast(AGE.auto?'La tranche d’âge s’applique toute seule':'Tranche d’âge à choisir à la main')},0)});
    on(el,'[data-ex]',function(b){AGE.ext=Math.max(0,Math.min(50,AGE.ext+ +b.getAttribute('data-ex')));keep(P.rerender);P.toast('Non-adhérents : +'+AGE.ext+' % sur toute la grille')});
    on(el,'[data-age]',function(b){var k=b.getAttribute('data-age').split(':'),r=AGE.rows[+k[0]],j=+k[1];P.sheet({title:r[0]+' · '+AGE.cols[j],icon:'tag',body:'<div class="stack" style="--g:14px"><div class="s mut">'+r[1]+'</div><label class="field"><span>Prix adhérent TTC, en euros</span><input class="in num" data-pa inputmode="decimal" value="'+r[2][j]+'"></label><div class="note" data-pn></div></div>',foot:'<button class="btn pri" data-ok>Enregistrer</button>'});var sh=sheet(),inp=sh.querySelector('[data-pa]');function upd(){var v=parseFloat(String(inp.value).replace(',','.'))||0;sh.querySelector('[data-pn]').innerHTML=ICON('info','sm')+'<span>Non-adhérent : <b>'+F.eur(extP(v))+'</b> (+'+AGE.ext+' %)</span>';return v}upd();inp.oninput=upd;sh.querySelector('[data-ok]').onclick=function(){r[2][j]=upd();sh.close();keep(P.rerender);P.toast(r[0]+' : '+AGE.cols[j].toLowerCase()+' à '+F.eur(r[2][j]))}});
  }
  if(ctx.params.do){var d=ctx.params.do;delete ctx.params.do;setTimeout(function(){var b=el.querySelector('[data-'+d+']');if(b)b.click()},80)}
}
P.mod({id:'reglages',role:'gerant',group:'Plateforme',title:'Réglages',icon:'settings',n:40,phoneTitle:'Réglages',short:'Réglages',render:renderSet});

/* =====================================================================
   Palette de commandes et visite guidée
   ===================================================================== */
[['Poser une question à l’assistant','assistant',function(){P.go('assistant',{tab:'chat'})}],
 ['Dicter une demande à l’assistant','mic',function(){P.go('assistant',{tab:'chat',do:'voice'})}],
 ['Créer une automatisation','repeat',function(){P.go('assistant',{tab:'auto',do:'newauto'})}],
 ['Voir le journal des actions de Stabl AI','shield',function(){P.go('assistant',{tab:'journal'})}],
 ['Connecter Claude ou ChatGPT à l’écurie','mcp',function(){P.go('connecteurs',{tab:'mcp',do:'connect'})}],
 ['Copier l’adresse du serveur MCP','copy',function(){X.clip('https://app.stablapp.fr/mcp','Adresse du serveur MCP copiée')}],
 ['Chercher un connecteur','plug',function(){P.go('connecteurs',{tab:'cat'})}],
 ['Créer une clé API','key',function(){P.go('connecteurs',{tab:'api',do:'key'})}],
 ['Ajouter un webhook','webhook',function(){P.go('connecteurs',{tab:'api',do:'hook'})}],
 ['Importer un fichier Excel ou CSV','import',function(){P.go('import')}],
 ['Lire une photo de tableau papier','image',function(){P.go('import',{do:'photo'})}],
 ['Réserver un appel d’accompagnement','phone',function(){P.go('import',{do:'help'})}],
 ['Activer ou masquer des modules','grid',function(){P.go('reglages',{sec:'modules'})}],
 ['Gérer les rôles et les permissions','shield',function(){P.go('reglages',{sec:'roles'})}],
 ['Inviter une personne dans l’équipe','mail',function(){P.go('reglages',{sec:'roles',do:'invite'})}],
 ['Modifier les tarifs et les forfaits','tag',function(){P.go('reglages',{sec:'tarifs'})}],
 ['Régler les règles d’annulation','calendar_add',function(){P.go('reglages',{sec:'resa'})}],
 ['Exporter les données d’un adhérent (RGPD)','download',function(){P.go('reglages',{sec:'secu'})}],
 ['Voir mon abonnement Stabl','card',function(){P.go('reglages',{sec:'abo'})}]
].forEach(function(a){P.actions.push({role:'gerant',label:a[0],icon:a[1],run:a[2]})});
P.suggestions.gerant=['Qui n’a pas payé ce mois-ci ?','Quels chevaux travaillent trop ?','Prépare le planning de samedi','Où en sont les stocks ?','Chaque lundi, envoie-moi le point sur les impayés'];
P.tourSteps.push({route:'connecteurs',params:{tab:'mcp'},title:'Toute l’écurie branchée sur votre IA',text:'Une adresse à coller dans Claude ou ChatGPT, et l’assistant interroge les chevaux, les reprises et les impayés avec vos droits. Il lit par défaut, et vous demande votre accord avant chaque ajout.'});
P.tourSteps.push({route:'import',title:'Arriver sans rien ressaisir',text:'Glissez vos exports Kavalog, Equimondo ou Excel. Stabl reconnaît les colonnes, repère les doublons et montre un essai à blanc. 148 adhérents, '+D.horses.length+' chevaux et 1 240 factures sont repris en moins d’une minute.'});
/* L'assistant flottant répond comme la page Assistant : les intentions précises passent avant les réponses des autres modules. */
P.brain.unshift({role:'gerant',re:/./,reply:function(t){var INT=P.pf.INT;for(var i=0;i<INT.length;i++){if(INT[i].id!=='cheval'&&INT[i].re.test(t)){var r=INT[i].fn(t);if(r)return {text:r.text,card:r.card,actions:(r.actions||[]).map(function(a){return {label:a.label,run:a.run}})}}}return null}});


/* ---------- Préférences personnelles appliquées partout : teinte et densité ---------- */
P.css(`
:root[data-hue]{--acc:var(--hue);--acc-2:color-mix(in srgb,var(--hue) 84%,var(--ink));--acc-pale:color-mix(in srgb,var(--hue) 13%,var(--surface));--acc-line:color-mix(in srgb,var(--hue) 38%,var(--surface));--info:var(--hue);--info-pale:color-mix(in srgb,var(--hue) 13%,var(--surface));--ring:0 0 0 3px color-mix(in srgb,var(--hue) 30%,transparent)}
:root[data-hue="lagon"]{--hue:color-mix(in srgb,var(--c3) 74%,var(--ink))}
:root[data-hue="prairie"]{--hue:color-mix(in srgb,var(--c7) 86%,var(--ink))}
:root[data-hue="iris"]{--hue:color-mix(in srgb,var(--c5) 88%,var(--ink))}
:root[data-hue="bruyere"]{--hue:color-mix(in srgb,var(--c6) 84%,var(--ink))}
:root[data-hue="ambre"]{--hue:color-mix(in srgb,var(--c4) 66%,var(--ink))}
:root[data-density="compact"] .app .ch{padding:10px 14px 0}
:root[data-density="compact"] .app .cb{padding:10px 14px 12px}
:root[data-density="compact"] .app .li{padding-top:7px;padding-bottom:7px}
:root[data-density="compact"] .app .tbl td{padding:6px 12px}
:root[data-density="compact"] .app .tbl th{padding:7px 12px}
:root[data-density="compact"] .app .card.pad{padding:14px}
:root[data-density="compact"] .app .pfr-r{min-height:46px;padding-top:8px;padding-bottom:8px}
:root[data-density="compact"] .app .ph{margin-bottom:14px}
`);
function applyMe(){var r=document.documentElement,h=P.prefs.get('me:hue','saphir'),d=P.prefs.get('me:density','comfort');if(h&&h!=='saphir')r.setAttribute('data-hue',h);else r.removeAttribute('data-hue');if(d==='compact')r.setAttribute('data-density','compact');else r.removeAttribute('data-density')}
applyMe();

/* ---------- Raccourcis à une touche (G puis une lettre, /, ?, N) ---------- */
(function(){var pend=0,GO={c:'cockpit',p:'planning',h:'chevaux',a:'adherents',f:'facturation',r:'reglages'};
  document.addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return;var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;if(!P.prefs.get('me:keys',true))return;if(!document.querySelector('.app'))return;
    var k=(e.key||'').toLowerCase();
    if(pend&&Date.now()-pend<1300){pend=0;var r=GO[k];if(r&&P.state.role==='gerant'&&P.mods[r]){e.preventDefault();P.go(r)}return}
    if(k==='g'){pend=Date.now();return}
    if(e.key==='?'){e.preventDefault();keysSheet();return}
    if(k==='/'){e.preventDefault();P.palette();return}
    if(k==='n'&&!document.querySelector('.sheet')){e.preventDefault();if(!document.querySelector('.aip'))P.assistant();return}})})();

/* ---------- Palette : les nouvelles entrées ---------- */
[['Rejouer l’arrivée d’un nouveau club','onboarding',function(){P.go('import',{do:'new'})}],
 ['Mes préférences : thème, teinte, densité','sliders',function(){P.go('reglages',{sec:'prefs'})}],
 ['Voir les raccourcis clavier','cmd',function(){keysSheet()}],
 ['Changer d’établissement ou de rôle','swap',function(){P.go('reglages',{sec:'etab'})}],
 ['Exporter toutes mes données','download',function(){P.go('reglages',{sec:'abo',do:'expall'})}],
 ['Ouvrir l’aide et les tutoriels','info',function(){P.go('reglages',{sec:'aide'})}],
 ['Régler les prix par tranche d’âge','tag',function(){P.go('reglages',{sec:'tarifs'})}]
].forEach(function(a){P.actions.push({role:'gerant',label:a[0],icon:a[1],run:a[2]})});
/* Visite guidée : une histoire dans l'ordre. Le matin du gérant, les moments phares, puis le terrain, l'adhérent et le coach.
   Les étapes des vues employé et adhérent s'affichent dans le cadre du téléphone, comme dans la vraie vie, puis l'appareil d'origine revient. */
(function(){var ORDER=['cockpit','cheval','ecurie3d','planning','facturation','contrats','competitions','connecteurs','import','emp-tournee','adh-cheval','coach-agenda'];
  function rank(s){var k=ORDER.indexOf(s.route);return k<0?ORDER.length:k}
  function sort(){var a=P.tourSteps.map(function(s,i){return {s:s,i:i}}).sort(function(x,y){return rank(x.s)-rank(y.s)||x.i-y.i});for(var i=0;i<a.length;i++)P.tourSteps[i]=a[i].s}
  function setDev(d){if(P.state.dev===d)return;var b=document.querySelector('.dbar [data-dev="'+d+'"]');if(b)b.click()}
  sort();var t0=P.tour;P.tour=function(){sort();if(document.querySelector('body>.tour'))return;var dev0=P.state.dev,g0=P.go,on=true;
    P.go=function(route){if(on&&document.querySelector('body>.tour')){var m=P.mods[route];setDev(m&&(m.role==='employe'||m.role==='adherent')?'phone':dev0)}return g0.apply(this,arguments)};
    var r=t0.apply(this,arguments),box=document.querySelector('body>.tour');
    function end(){if(!on)return;on=false;if(P.go!==g0)P.go=g0;setDev(dev0)}
    if(!box){end();return r}
    var mo=new MutationObserver(function(){if(!box.isConnected){mo.disconnect();end()}});mo.observe(document.body,{childList:true});return r}})();
/* Visite guidée au style Paddock : carte claire, pastille teintée du domaine de l'étape, barre de progression */
(function(){var t1=P.tour;P.tour=function(){var r=t1.apply(this,arguments),box=document.querySelector('body>.tour');if(!box)return r;box.classList.add('pt-tour');
  function dec(){if(!box.isConnected||box.querySelector('.pt-h'))return;var e=box.querySelector('.eyebrow'),m=e&&/(\d+)\s*\/\s*(\d+)/.exec(e.textContent);if(!m)return;var i=+m[1]-1,n=+m[2],st=P.tourSteps[i]||{},md=P.mods[st.route]||{},dm=P.domOf(st.route||'');
   box.className='tour pt-tour d-'+dm;e.removeAttribute('style');e.textContent='Étape '+(i+1)+' sur '+n+(md.title?' · '+md.title:'');
   e.insertAdjacentHTML('beforebegin','<div class="pt-h"><span class="ico lg">'+ICON(md.icon||'flag')+'</span><div class="pt-p"><i style="width:'+Math.round((i+1)/n*100)+'%"></i></div></div>')}
  dec();var mo=new MutationObserver(function(){if(!box.isConnected){mo.disconnect();return}dec()});mo.observe(box,{childList:true});return r}})();
P.css(`
body>.tour.pt-tour{background:var(--surface);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line),var(--shadow-3);border-radius:30px;padding:22px 24px 20px;gap:10px;width:min(600px,calc(100% - 28px))}
.pt-tour .pt-h{display:flex;align-items:center;gap:16px;margin-bottom:4px}
.pt-tour .pt-h .ico{background:var(--d-bg);color:var(--d-ink);animation:pop var(--t-4) var(--e-spring) both}
.pt-tour .pt-h .ico svg.i{width:26px;height:26px}
.pt-tour .pt-p{flex:1;height:8px;border-radius:4px;background:var(--surface-3,var(--bg-2));overflow:hidden}
.pt-tour .pt-p i{display:block;height:100%;border-radius:4px;background:var(--d);transition:width var(--t-4) var(--e-out)}
.pt-tour .eyebrow{color:var(--d-ink)!important}
.pt-tour .tt{font:800 26px/1.1 var(--f-display);letter-spacing:-.035em;color:var(--ink)}
.pt-tour p{color:var(--mut);font-size:15.5px;line-height:1.55}
.pt-tour .tn .dots i{background:var(--line-2)}
.pt-tour .tn .dots i.on{background:var(--d)}
.pt-tour .btn.ghost{color:var(--ink-2)}
.pt-tour .btn.ghost:hover{background:var(--surface-2)}
.pt-tour .btn{height:44px}
@media (max-width:600px){body>.tour.pt-tour{padding:18px;border-radius:26px}.pt-tour .tt{font-size:22px}.pt-tour .tn .dots{display:none}}
`);

/* =====================================================================
   Paddock · plateforme : logos dessinés, tuiles, conversation, étapes illustrées
   ===================================================================== */
P.css(`
.pf-lg.mk{background:linear-gradient(145deg,var(--c),color-mix(in srgb,var(--c) 70%,var(--on-acc)));color:var(--on-acc);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--on-acc) 14%,transparent),0 6px 14px -8px var(--c)}
.pf-lg.mk svg.i{width:62%;height:62%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.pf-lg.mk svg.i .f{fill:currentColor;stroke:none}
.pf-lg{border-radius:13px}
.pf-lg.lg{width:56px;height:56px;border-radius:18px}
.pf-lg.xl{width:72px;height:72px;border-radius:22px}
.pf-lg.sm{width:32px;height:32px;border-radius:10px}

/* Catalogue : tuiles de connecteurs */
.pfc-sum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.pfc-st{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:18px;text-align:left;min-width:0;transition:transform .4s var(--e-spring)}
button.pfc-st:hover{transform:translateY(-3px)}button.pfc-st:active{transform:scale(.98)}
.pfc-st .ico{background:color-mix(in srgb,var(--surface) 70%,transparent);color:var(--d-ink)}
.pfc-st .big{color:var(--d-ink);margin-top:8px}
.pfc-st>span:not(.ico){font-size:14.5px;font-weight:600;line-height:1.35}
.pfc-st .t{font:800 19px/1.15 var(--f-display);letter-spacing:-.02em;margin-top:8px}
.pfc-st .lgs{display:flex;margin-top:6px}.pfc-st .lgs .pf-lg{margin-right:-8px;box-shadow:0 0 0 2.5px var(--d-bg)}
.pfc-ask .btn{margin-top:auto}
.pfc-grid{grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.pfc-k{display:flex;flex-direction:column;gap:10px;padding:18px;min-height:212px;border-radius:24px}
.pfc-k .tp{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;width:100%}
.pfc-k .pf-lg{transition:transform .5s var(--e-spring)}
.pfc-k:hover .pf-lg{transform:rotate(-6deg) scale(1.06)}
.pfc-k .nm{font:800 18px/1.2 var(--f-display);letter-spacing:-.02em;margin-top:4px;width:100%;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;text-overflow:clip}
.pfc-k .ds{font-size:14px;line-height:1.45;margin-top:0;-webkit-line-clamp:3}
.pfc-k .ft{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding-top:10px;border-top:1px solid var(--line)}
.pfc-k .ct{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:var(--mut);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pfc-k .go{display:inline-flex;align-items:center;gap:4px;font-size:14px;font-weight:700;color:var(--acc);flex:none;transition:gap var(--t-2) var(--e-out)}
.pfc-k:hover .go{gap:8px}
.pfc-k.st-off .pf-lg{filter:saturate(.75)}
.pfc-k .pfc-sc{flex:none}.pfc-k .pfc-sc:not(.line)::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;margin-right:2px}
.pfc-cg{font:800 20px var(--f-display);align-items:center;gap:10px;margin:22px 0 0}
.pfc-cg span:not(.ico){font:500 14px var(--f-text)}
.pfc-cg .ico{color:var(--pf-ink);background:var(--pf-bg)}
.pfc-cats .tag{min-height:42px;font-size:14.5px}
@container main (min-width:1001px){.pfc-cats{flex-wrap:wrap;overflow:visible}}
/* Assistant : conversation soignée */
.pfa-head h1{font:800 44px/1 var(--f-display);letter-spacing:-.045em}
.pfa-head .sub{font-size:15.5px;margin-top:8px}
.pfa-main{grid-template-columns:292px minmax(0,1fr);gap:16px}
@container main (max-width:900px){.pfa-main{grid-template-columns:minmax(0,1fr)}}
.pfa-hist,.pfa-chat{border-radius:28px}
.pfa-hg{font-size:13px;padding:16px 10px 6px}
.pfa-hi{padding:11px 12px;border-radius:14px;margin-bottom:2px}
.pfa-hi b{font-size:14.5px}.pfa-hi span{font-size:13px;margin-top:2px}
.pfa-hi[aria-current="true"]{background:var(--acc-bg);box-shadow:inset 3px 0 0 var(--acc)}
.pfa-hi[aria-current="true"] b{color:var(--acc-deep)}
.pfa-bar{padding:12px 14px 12px 22px;min-height:64px}
.pfa-bar b{font:800 18px var(--f-display);letter-spacing:-.02em}
.pfa-thread{padding:28px 28px 12px;background:var(--surface)}
.pfa-col{gap:24px}
.pfa-u{padding:13px 18px;border-radius:20px 20px 6px 20px;font-size:15.5px;line-height:1.5;background:var(--navy);color:var(--on-navy)}
.pfa-a{grid-template-columns:40px minmax(0,1fr);gap:14px}
.pfa-orb{width:40px;height:40px;border-radius:13px;background:var(--navy);position:relative}
.pfa-txt{font-size:16px;line-height:1.6;padding-top:7px}
.pfa-card{border-radius:22px;padding:16px 18px}
.pfa-tb{font-size:14.5px}.pfa-tb td{padding:10px 8px 10px 0}
.pfa-stat b{font-size:30px}.pfa-stat span{font-size:14px}
.pfa-src{font-size:13.5px}
.pfa-ph{font-size:14px;padding:11px 14px}
.pfa-quote{font-size:14.5px}
.pfa-think{font-size:15px;padding-top:9px}
.pfa-wel{max-width:760px;padding:10px 0 8px;gap:22px}
.pfa-wh{display:grid;grid-template-columns:132px minmax(0,1fr);gap:22px;align-items:center}
.pfa-wi{width:132px;height:132px;border-radius:36px;background:var(--hz-bg);display:grid;place-items:center;overflow:hidden;padding:6px}
.pfa-wi .illu{width:100%;height:100%}
.pfa-wel h2{font:800 32px/1.08 var(--f-display);letter-spacing:-.04em}
.pfa-wel p{font-size:15.5px;margin-top:10px;line-height:1.5;max-width:52ch}
.pfa-wel .tag{min-height:42px;font-size:14.5px}
.pfa-sg{gap:12px}
.pfa-sg button{gap:14px;align-items:center;padding:16px;border-radius:20px;font-size:15px;font-weight:600;min-height:76px;background:var(--surface)}
.pfa-sg button .ico{background:var(--d-bg,var(--acc-bg));color:var(--d-ink,var(--acc-deep))}
.pfa-sg button>span:nth-child(2){flex:1;min-width:0}
.pfa-sg button>svg.i:last-child{color:var(--mut-2);transition:transform var(--t-2) var(--e-out),color var(--t-2);margin:0}
.pfa-sg button:hover>svg.i:last-child{transform:translateX(3px);color:var(--acc)}
.pfa-sg button svg.i{margin-top:0}
.pfa-foot{padding:12px 20px 14px;gap:10px}
.pfa-fu{max-width:820px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 48px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 48px),transparent);padding-right:40px}
.pfa-fu button{font-size:14px;padding:0 15px;height:40px;border-radius:99px;background:var(--surface);font-weight:600}
.pfa-fu button:hover{box-shadow:inset 0 0 0 1.5px var(--acc-line);color:var(--acc-deep)}
.pfa-comp{max-width:820px;padding:7px 7px 7px 8px;border-radius:24px;box-shadow:inset 0 0 0 1px var(--line-2),0 14px 34px -22px color-mix(in srgb,var(--navy) 60%,transparent)}
.pfa-comp input{height:50px;font-size:16px;padding:0 8px}
.pfa-comp .btn.icon{width:50px;height:50px;border-radius:17px}
.pfa-comp .btn.dark.icon{background:var(--acc);color:var(--on-acc)}
.pfa-legal{font-size:13px}
.pfa-jr{padding:14px 20px}.pfa-jd{font-size:13px;padding:18px 20px 8px}
@container main (max-width:760px){
 .pfa-thread{padding:16px 14px 8px}
 .pfa-a{grid-template-columns:minmax(0,1fr)}
 .pfa-head .seg svg.i{display:none}.pfa-head .seg button{padding:0 8px;font-size:14px}
 .pfa-tb .who .av{display:none}.pfa-tb{font-size:14px}.pfa-tb th{font-size:13px;letter-spacing:.02em}.pfa-card{padding:12px 14px;overflow-x:auto}
 .pfa-wh{grid-template-columns:minmax(0,1fr);gap:12px}.pfa-wi{width:72px;height:72px;border-radius:22px}.pfa-wh .eyebrow{display:none}
 .pfa-wel h2{font-size:23px}.pfa-wel p{font-size:14.5px}
 .pfa-sg button{min-height:64px;padding:12px 14px}
 .pfa-comp input{height:46px}.pfa-comp .btn.icon{width:46px;height:46px}
 .pfa-foot{padding:10px 10px 12px}
}
/* Import : arrivée illustrée, étapes en scènes */
.pfi-ob{grid-template-columns:120px auto minmax(0,1fr);padding:20px 24px;border-radius:28px;background:linear-gradient(100deg,var(--pf-bg),var(--surface) 46%)}
.pfi-van{width:120px;height:84px;display:grid;place-items:center}
.pfi-van .illu{width:100%;height:100%}
.pfi-ob .b{font:800 19px var(--f-display)!important;letter-spacing:-.02em}
.pfi-s{font-size:14px}
.pfi-s .c{width:34px;height:34px}
.pfi-s::before{top:20px}
.pfi-wh{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;padding:16px;border-bottom:1px solid var(--line)}
.pfi-ws{flex-direction:column;align-items:stretch;gap:8px;padding:10px;border-radius:20px;white-space:normal;background:var(--surface-2);color:var(--mut);transition:background var(--t-3) var(--e-out),transform .45s var(--e-spring),box-shadow var(--t-2);min-width:0}
.pfi-ws.on{background:var(--acc-bg);color:var(--acc-deep);box-shadow:inset 0 0 0 2px var(--acc);transform:translateY(-2px)}
.pfi-ws.ok{background:var(--ok-pale);color:var(--ink-2)}
.pfi-pic{display:block;height:56px;border-radius:14px;background:var(--surface);overflow:hidden}
.pfi-pic svg{display:block;width:100%;height:100%}
.pfi-pic .b{fill:var(--surface-2);stroke:var(--mut-2);stroke-width:1.8}
.pfi-pic .s{fill:none;stroke:var(--mut-2);stroke-width:1.8;stroke-linecap:round}
.pfi-pic .a{fill:none;stroke:var(--mut);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.pfi-pic .d{fill:var(--mut-2)}
.pfi-ws.on .pfi-pic .b{fill:var(--acc-bg);stroke:var(--acc)}.pfi-ws.on .pfi-pic .s{stroke:color-mix(in srgb,var(--acc) 55%,var(--surface))}
.pfi-ws.on .pfi-pic .a{stroke:var(--acc);stroke-dasharray:60;animation:pfiDraw 1.4s var(--e-out) both}.pfi-ws.on .pfi-pic .d{fill:var(--acc)}
.pfi-ws.ok .pfi-pic .b{fill:var(--ok-pale);stroke:var(--ok)}.pfi-ws.ok .pfi-pic .a,.pfi-ws.ok .pfi-pic .s{stroke:var(--ok)}.pfi-ws.ok .pfi-pic .d{fill:var(--ok)}
@keyframes pfiDraw{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
.pfi-wt{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;color:var(--ink)}
.pfi-ws small{font-size:13px;line-height:1.3;font-weight:500}
.pfi-lay{grid-template-columns:minmax(0,1fr) 340px;gap:16px}
.pfi-lay>.card{border-radius:28px}
@container main (max-width:1060px){.pfi-lay{grid-template-columns:minmax(0,1fr)}.pfi-ob{grid-template-columns:auto minmax(0,1fr)}.pfi-ob>.pfi-steps{grid-column:1/-1}.pfi-van{width:96px;height:68px}}
@container main (max-width:760px){
 .pfi-wh{grid-template-columns:repeat(5,148px);overflow-x:auto;padding:12px}
 .pfi-ob{padding:16px}.pfi-van{display:none}.pfi-ob{grid-template-columns:minmax(0,1fr)}
}
/* Réglages : rangés par familles, pastilles teintées */
.pfr-lay{grid-template-columns:268px minmax(0,1fr);gap:28px}
.pfr-nav{gap:3px}
.pfr-club{display:flex;align-items:center;gap:12px;padding:14px;margin-bottom:10px;border-radius:24px;background:var(--hz-bg);color:var(--hz-ink);text-align:left;overflow:hidden;transition:transform .4s var(--e-spring)}
.pfr-club:hover{transform:translateY(-2px)}
.pfr-cl0{width:46px;height:46px;border-radius:15px;background:var(--navy);display:grid;place-items:center;flex:none}
.pfr-club b{display:block;font:800 16px/1.15 var(--f-display);letter-spacing:-.02em}
.pfr-club small{display:block;font-size:13px;opacity:.8;margin-top:3px}
.pfr-club>svg.i{flex:none;opacity:.6;transition:transform var(--t-2) var(--e-out)}.pfr-club:hover>svg.i{transform:translateX(3px)}
.pfr-nb{height:50px;gap:12px;padding:0 8px;border-radius:16px;font-size:15px;color:var(--ink)}
.pfr-nb .ico{width:34px;height:34px;border-radius:11px;background:var(--surface-2);color:var(--mut);transition:background var(--t-2),color var(--t-2)}
.pfr-nb .ico svg.i{width:19px;height:19px;color:inherit}
.pfr-nb:hover .ico,.pfr-nb[aria-current="true"] .ico{background:var(--d-bg);color:var(--d-ink)}
.pfr-nb[aria-current="true"]{background:var(--surface);box-shadow:inset 0 0 0 1px var(--line),var(--shadow-1);font-weight:700}
.pfr-ng{font-size:13px;padding:18px 10px 6px}
.pfr-h{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:16px}
.pfr-h>.pfr-hi{width:60px;height:60px;border-radius:20px;align-self:start}
.pfr-h h2{font:800 30px/1.1 var(--f-display);letter-spacing:-.035em}
.pfr-h p{font-size:15px;margin-top:6px;line-height:1.5}
.pfr-r{padding:15px 20px;min-height:72px;gap:16px}
.pfr-r .t{font-size:15.5px}.pfr-r .d{font-size:14px;margin-top:2px;line-height:1.4}
.pfr-r select.in{height:44px;font-size:15px;min-width:170px}
.pfr-gh{font-size:13px;padding:14px 20px 10px}
.pfr-mn{height:36px;font-size:14px;border-radius:10px}
.pfr-mx{font-size:14px}
.pfr-lv{height:30px;font-size:13px}
.pfr-plan{border-radius:24px;padding:20px}
@container main (max-width:760px){.seg:has(>[data-vr]){width:100%;display:flex}.seg:has(>[data-vr])>button{flex:1;min-width:0;padding:0 4px;justify-content:center;font-size:14px;gap:4px}}
@container main (max-width:1100px){.pfr-lay{grid-template-columns:minmax(0,1fr)}.pfr-club{display:none}.pfr-nb{height:46px;flex:none;padding-right:14px}}
@container main (max-width:760px){.pfr-h{grid-template-columns:auto minmax(0,1fr)}.pfr-h>:nth-child(3){grid-column:1/-1}.pfr-h>.pfr-hi{width:48px;height:48px;border-radius:16px}.pfr-h h2{font-size:24px}.pfr-r{padding:14px 16px}}
@container main (max-width:1100px){.pfc-sum{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container main (max-width:760px){
 .pfc-sum{gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}.pfc-st{padding:14px 12px}.pfc-st .big{font-size:36px;margin-top:4px}.pfc-st>span:not(.ico){font-size:13.5px}.pfc-st .lgs{display:none}.pfc-ask{grid-column:1/-1}
 .pfc-grid{grid-template-columns:minmax(0,1fr)}
 .pfc-k{min-height:0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;padding:16px}
 .pfc-k .tp{display:contents}.pfc-k .tp .pf-lg{grid-row:1/3}.pfc-k .tp .chip{grid-column:2;grid-row:2;justify-self:start}
 .pfc-k .nm{grid-column:2;grid-row:1;margin:0;font-size:17px}
 .pfc-k .ds,.pfc-k .ft{grid-column:1/-1}.pfc-k .ds{margin-top:6px}
}
`);
/* repère des écrans plateforme (cibles tactiles élargies sur téléphone, voir module 70) */
['assistant','connecteurs','import','reglages'].forEach(function(id){var m=P.mods[id];if(!m||m.__pfmk)return;var r0=m.render;m.__pfmk=true;m.render=function(el){var r=r0.apply(this,arguments);if(el&&el.insertAdjacentHTML&&!el.querySelector(':scope>.pf-mk'))el.insertAdjacentHTML('afterbegin','<i class="pf-mk" hidden></i>');return r}});
})();
