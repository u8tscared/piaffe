/* Captures haute définition pour l’accueil v2 (écran d’ordinateur plus serré, donc interface plus lisible ; téléphones en 3x).
   node site/tools/capture-hd.js  (après node demo/tools/build.js --out=landing)
   Écrit site/shots/<nom>.webp (et un index shots.json avec tailles). */
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'../shots'),TMP=path.join(OUT,'_png');fs.mkdirSync(TMP,{recursive:true});
const PREV='file://'+path.join(__dirname,'../../demo/dist/preview-landing.html');
/* [nom, route, appareil, sombre, action js] */
const L=[
 ['hd-cockpit','cockpit','desktop'],['hd-cockpit-dark','cockpit','desktop',1],['hd-planning','planning','desktop'],['hd-chevaux','chevaux','desktop'],['hd-adherents','adherents','desktop'],
 ['hd-facturation','facturation','desktop'],['hd-equipe','equipe','desktop'],['hd-connecteurs','connecteurs','desktop'],
 ['hp-g-cockpit','cockpit','phone'],['hp-emp-tournee','emp-tournee','phone'],['hp-adh-reserver','adh-reserver','phone'],['hp-coach-agenda','coach-agenda','phone'],['hp-pro-jour','pro-jour','phone'],
 ['hp-emp-soins','emp-soins','phone'],['hp-adh-accueil','adh-accueil','phone'],['hp-emp-pointage','emp-pointage','phone'],['hp-adh-paiements','adh-paiements','phone']
];
const only=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const idx={};
 for(const [name,route,dev,dark,js] of L){if(only.length&&!only.includes(name))continue;
  const vp=dev==='phone'?{width:393,height:852}:dev==='tablet'?{width:1180,height:820}:{width:1280,height:800};
  const p=await b.newPage({viewport:vp,deviceScaleFactor:dev==='phone'?3:2.25,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.PIAFFE_ROBOT=1});await p.addInitScript(([d,dk])=>{try{localStorage.setItem('piaffe:dev',JSON.stringify(d==='tablet'?'desktop':d));localStorage.setItem('piaffe:theme',JSON.stringify(dk?'dark':'light'))}catch(e){}},[dev,dark]);
  await p.goto(PREV+'#'+route);await p.waitForTimeout(900);
  await p.addStyleTag({content:'.dbar{display:none!important}#demo{grid-template-rows:minmax(0,1fr)!important}.toasts{display:none!important}'+(dev==='phone'?'.stage.full .app.mobile .top{padding-top:62px!important}.app.mobile .tabbar{bottom:28px!important}.app.mobile .main{padding-bottom:110px!important}':'')});
  await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
  if(js){await p.evaluate(js);await p.waitForTimeout(1900)}
  await p.waitForTimeout(1500);
  const png=path.join(TMP,name+'.png');await p.screenshot({path:png});
  const w=dev==='phone'?1179:dev==='tablet'?1770:2880;const out=path.join(OUT,name+'.webp');
  execFileSync('python3',['-I','-c',`from PIL import Image;im=Image.open(${JSON.stringify(png)}).convert('RGB');r=${w}/im.width;im=im.resize((${w},round(im.height*r)),Image.LANCZOS);im.save(${JSON.stringify(out)},'WEBP',quality=90,method=6);print(im.size)`]);
  const sz=fs.statSync(out).size;idx[name]={route,dev,dark:!!dark,w:vp.width,h:vp.height,kb:Math.round(sz/1024)};
  console.log(name,Math.round(sz/1024)+' Ko',errs.length?'ERREURS '+errs.join(' | '):'');await p.close()}
 const f=path.join(OUT,'shots.json');if(only.length)0;const prev=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{};fs.writeFileSync(f,JSON.stringify(Object.assign(prev,idx),null,1));await b.close()})();
