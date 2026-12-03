/* =====================================================================
   Logo du club retrouvé sur son site internet
   Utilisé par l'onboarding (étape « Votre logo ») et par Réglages › Identité.
   1. GET /api/onboarding/site-logos?site=   → images candidates trouvées sur la page d'accueil
   2. chaque candidate s'affiche via GET /api/onboarding/site-logos/image?u= (relais, même origine)
   3. le gérant choisit : l'image est redessinée en PNG (canvas) puis envoyée à POST /api/onboarding/logo
   Les images trop petites ou introuvables disparaissent d'elles-mêmes.
   ===================================================================== */
(function(){
var PL=window.PL;if(!PL)return;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var IC=function(n){try{return window.ICON?ICON(n,'sm'):''}catch(e){return ''}};
var FREE=/^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|gmx|proton|protonmail|pm|orange|wanadoo|free|sfr|neuf|laposte|bbox|numericable|club-internet|aliceadsl|voila|tutanota|zoho|mail|yandex|hotmail\.co|stablapp|exemple|example)\./i;
var RANK={logo:0,schema:1,apple:2,icon:3,og:4,favicon:5};
var LABEL={logo:'Logo du site',schema:'Logo déclaré',apple:'Icône du site',icon:'Icône du site',og:'Image de partage',favicon:'Petite icône'};

/* adresse devinée depuis l'e-mail du gérant, si ce n'est pas une messagerie grand public */
function guess(){var e=((PL.user&&PL.user.email)||'').toLowerCase(),d=e.split('@')[1]||'';return d&&!FREE.test(d)&&/\.[a-z]{2,}$/.test(d)?d:''}
function clean(v){return String(v||'').trim().replace(/\s+/g,'').replace(/^https?:\/\//i,'').replace(/\/$/,'')}
function proxied(c){return c.src||('/api/onboarding/site-logos/image?u='+encodeURIComponent(c.url))}

/* image chargée → PNG (600 px au plus de côté, 1 Mo au plus) */
function toPng(img){return new Promise(function(res,rej){
  var w=img.naturalWidth||512,h=img.naturalHeight||512,max=600;
  function go(lim){var k=Math.min(1,lim/Math.max(w,h)),cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));
    var cv=document.createElement('canvas');cv.width=cw;cv.height=ch;var x=cv.getContext('2d');x.imageSmoothingQuality='high';
    try{x.drawImage(img,0,0,cw,ch)}catch(e){return rej(e)}
    try{cv.toBlob(function(b){if(!b)return rej(new Error('toBlob'));if(b.size>950000&&lim>160)return go(Math.round(lim*.7));res(b)},'image/png')}catch(e){rej(e)}}
  go(max)})}
function upload(blob){var fd=new FormData();fd.append('file',blob,'logo.png');return PL.post('/api/onboarding/logo',fd)}
function fileToImg(f){return new Promise(function(res,rej){var u=URL.createObjectURL(f),i=new Image();i.onload=function(){res(i)};i.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u})}

/* o : {site, auto, onSite(v), onSaved(r), current (url du logo actuel)} */
function mount(host,o){o=o||{};var site=clean(o.site||guess()),guessed=!o.site&&!!site,busy=false,seq=0;
  host.innerHTML='<div class="lv-sl">'+
    '<label class="lv-fl"><span>Adresse de votre site <span class="lv-hint">facultatif</span></span><div class="hrow"><input class="in" data-sl-site value="'+esc(site)+'" placeholder="ecurie-du-moulin.fr" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" maxlength="300"><button class="btn" type="button" data-sl-go>'+IC('search')+'<span>Trouver mon logo</span></button></div></label>'+
    '<div class="lv-sl-out" data-sl-out aria-live="polite"></div>'+
    '<div class="lv-sl-own"><label class="btn ghost sm" style="cursor:pointer">'+IC('upload')+'<span>Ajouter une image depuis mon appareil</span><input type="file" accept="image/*" data-sl-file hidden></label><span class="lv-sl-st" data-sl-st></span></div></div>';
  var inp=host.querySelector('[data-sl-site]'),out=host.querySelector('[data-sl-out]'),st=host.querySelector('[data-sl-st]');
  function status(t,ok){st.innerHTML=t?(ok?IC('checkc'):'')+'<span>'+esc(t)+'</span>':'';st.className='lv-sl-st'+(ok?' ok':'')}
  function msg(t){out.innerHTML='<div class="lv-msg info">'+IC('info')+'<span>'+esc(t)+'</span></div>'}
  function saved(r,from){status(from==='site'?'Logo enregistré. Vous pouvez en choisir un autre.':'Logo enregistré.',true);if(o.onSaved)o.onSaved(r)}
  function choose(btn,img){if(busy)return;busy=true;out.querySelectorAll('.lv-sl-t').forEach(function(x){x.setAttribute('aria-pressed',x===btn)});btn.classList.add('busy');status('Enregistrement du logo…');
    toPng(img).then(upload).then(function(r){busy=false;btn.classList.remove('busy');saved(r,'site')},function(e){busy=false;btn.classList.remove('busy');btn.setAttribute('aria-pressed','false');
      status('');msg(e&&e.code?PL.msg(e):'Cette image ne peut pas être reprise. Choisissez-en une autre, ou ajoutez votre logo depuis votre appareil.')})}
  function find(silent){var v=clean(inp.value);if(v.length<4||v.indexOf('.')<0){if(!silent)msg('Saisissez l’adresse de votre site, par exemple ecurie-du-moulin.fr.');return}
    if(o.onSite)o.onSite(v);var my=++seq;
    out.innerHTML='<div class="lv-dots" style="padding:12px"><i></i><i></i><i></i></div>';
    PL.get('/api/onboarding/site-logos?site='+encodeURIComponent(v)).then(function(j){if(my!==seq)return;var C=(j&&j.candidates)||[];
      if(!C.length){if(silent){out.innerHTML='';return}msg('Aucun logo trouvé sur ce site. Ajoutez-le depuis votre appareil.');return}
      out.innerHTML='<div class="lv-sl-h">Touchez votre logo pour le choisir</div><div class="lv-sl-g" role="list"></div><div class="lv-sl-none" hidden></div>';
      var g=out.querySelector('.lv-sl-g'),left=C.length,shown=0;
      function settle(){if(--left>0)return;if(!shown){if(silent){out.innerHTML='';return}msg('Aucune image exploitable sur ce site. Ajoutez votre logo depuis votre appareil.')}}
      C.forEach(function(c,i){var b=document.createElement('button');b.type='button';b.className='lv-sl-t';b.setAttribute('aria-pressed','false');b.setAttribute('role','listitem');b.hidden=true;
        b.innerHTML='<span class="im"></span><small>'+esc(LABEL[c.kind]||'Image')+'</small>';
        var img=new Image();img.alt='';img.decoding='async';
        img.onload=function(){if(my!==seq)return;var w=img.naturalWidth,h=img.naturalHeight,svg=!w&&!h;
          if(!svg&&(Math.min(w,h)<24||(c.kind!=='og'&&Math.max(w,h)>4000))){b.remove();settle();return}
          var sz=svg?512:Math.min(w,h),r=RANK[c.kind]==null?6:RANK[c.kind];if(c.kind==='icon'&&sz>=128)r=2;if(sz<64)r+=6;
          b.style.order=String(r*10000-Math.min(sz,9999));b.querySelector('.im').appendChild(img);b.hidden=false;shown++;
          if(!svg)b.querySelector('small').textContent=(LABEL[c.kind]||'Image')+' · '+w+'×'+h;
          b.onclick=function(){choose(b,img)};settle()};
        img.onerror=function(){b.remove();settle()};
        g.appendChild(b);img.src=proxied(c)})},
      function(e){if(my!==seq)return;if(silent){out.innerHTML='';return}msg(e&&e.unavailable?'La recherche de logo n’est pas encore disponible : ajoutez-le depuis votre appareil.':PL.msg(e))})}
  host.querySelector('[data-sl-go]').onclick=function(){find(false)};
  inp.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();e.stopPropagation();find(false)}};
  inp.oninput=function(){if(o.onSite)o.onSite(clean(inp.value))};
  var fi=host.querySelector('[data-sl-file]');fi.onchange=function(){var f=fi.files&&fi.files[0];fi.value='';if(!f)return;
    if(!/^image\//.test(f.type)){status('Choisissez une image (PNG, JPEG, SVG…).');return}
    status('Enregistrement du logo…');out.querySelectorAll('.lv-sl-t').forEach(function(x){x.setAttribute('aria-pressed','false')});
    var direct=/^image\/(png|jpeg)$/.test(f.type)&&f.size<=950000;
    (direct?upload(f):fileToImg(f).then(toPng).then(upload)).then(function(r){saved(r,'file')},function(e){status(e&&e.code?PL.msg(e):'Cette image ne peut pas être lue. Essayez un fichier PNG ou JPEG.')})};
  if(site&&(o.auto||guessed))find(guessed);
  return {find:find}}

PL.siteLogo={mount:mount,guess:guess};
})();
