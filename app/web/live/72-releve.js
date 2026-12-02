/* =====================================================================
   PIAFFE LIVE · Import du relevé bancaire (CSV ou OFX)
   Le gérant choisit le fichier exporté de sa banque. Stabl lit les crédits, propose pour chacun la facture
   ouverte qui correspond (même montant restant dû, ou numéro de facture dans le libellé), et enregistre
   le règlement par virement sur la facture validée (POST /api/invoices/:id/payments). Rien n'est envoyé
   à la banque ; le fichier reste sur l'appareil.
   ===================================================================== */
(function(){
var P=window.P,PL=window.PL,esc=P.fmt.esc,F=P.fmt;
function cents(s){s=String(s==null?'':s).replace(/\s| | |€/g,'');if(!s)return NaN;
  if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');var v=parseFloat(s);return isNaN(v)?NaN:Math.round(v*100)}
function isoDate(s){s=String(s||'').trim();var m;
  if(m=/^(\d{4})(\d{2})(\d{2})/.exec(s))return m[1]+'-'+m[2]+'-'+m[3];
  if(m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s))return m[0];
  if(m=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s)){var y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2)}
  return ''}
/* OFX (SGML ou XML) : un bloc STMTTRN par opération */
function parseOFX(t){var out=[];t.split(/<STMTTRN>/i).slice(1).forEach(function(b){var g=function(k){var m=new RegExp('<'+k+'>([^<\\r\\n]*)','i').exec(b);return m?m[1].trim():''};
  var a=cents(g('TRNAMT'));if(isNaN(a))return;out.push({date:isoDate(g('DTPOSTED')),label:[g('NAME'),g('MEMO')].filter(Boolean).join(' · '),amount:a})});return out}
/* CSV : séparateur deviné, colonnes Date, Libellé, Montant (ou Débit / Crédit) */
function splitLine(l,d){var r=[],c='',q=false;for(var i=0;i<l.length;i++){var ch=l[i];if(ch==='"'){if(q&&l[i+1]==='"'){c+='"';i++}else q=!q}else if(ch===d&&!q){r.push(c);c=''}else c+=ch}r.push(c);return r.map(function(x){return x.trim()})}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
function parseCSV(t){var lines=t.split(/\r?\n/).filter(function(l){return l.trim()});if(lines.length<2)return [];
  var d=[';','\t',','].sort(function(a,b){return lines[0].split(b).length-lines[0].split(a).length})[0];
  var hi=-1,H;for(var i=0;i<Math.min(lines.length,15);i++){var h=splitLine(lines[i],d).map(norm);if(h.some(function(x){return /date/.test(x)})&&h.some(function(x){return /montant|credit|debit|amount/.test(x)})){hi=i;H=h;break}}
  if(hi<0)return [];
  var col=function(re){for(var k=0;k<H.length;k++)if(re.test(H[k]))return k;return -1};
  var cD=col(/^date( d.?operation| op)?|^date$/),cL=col(/libell|intitul|description|nature|detail|label/),cM=col(/^montant|amount/),cC=col(/credit/),cDe=col(/debit/);
  if(cD<0)cD=col(/date/);
  return lines.slice(hi+1).map(function(l){var r=splitLine(l,d),a;
    if(cM>=0)a=cents(r[cM]);else{var cr=cents(r[cC]),de=cents(r[cDe]);a=!isNaN(cr)&&cr?Math.abs(cr):!isNaN(de)&&de?-Math.abs(de):NaN}
    return {date:isoDate(r[cD]),label:cL>=0?r[cL]:'',amount:a}}).filter(function(o){return !isNaN(o.amount)&&o.date})}
PL.parseReleve=function(name,text){return /\.(ofx|qfx)$/i.test(name)||/<OFX>|<STMTTRN>/i.test(text)?parseOFX(text):parseCSV(text)};

/* facture proposée : numéro dans le libellé, sinon montant restant dû identique (une seule candidate) */
function suggest(op,open,taken){var lab=norm(op.label);
  var byNum=open.filter(function(i){return i.number&&!taken[i.id]&&lab.indexOf(norm(i.number))>=0&&i.amount_due>=op.amount});if(byNum.length)return byNum[0];
  var byAmt=open.filter(function(i){return !taken[i.id]&&i.amount_due===op.amount});
  if(byAmt.length>1){var nm=byAmt.filter(function(i){var n=norm(i.customer&&i.customer.name).split(/\s+/).filter(function(w){return w.length>2});return n.some(function(w){return lab.indexOf(w)>=0})});if(nm.length===1)return nm[0]}
  return byAmt.length===1?byAmt[0]:null}

PL.bankImport=function(){
  var sh=P.sheet({title:'Importer le relevé bancaire',icon:'bank',body:'<div class="stack" style="--g:12px"><p class="s">Exportez le relevé depuis le site de votre banque, au format <b>CSV</b> ou <b>OFX</b>, puis choisissez le fichier. Stabl propose la facture qui correspond à chaque virement reçu ; vous validez.</p>'+
    '<label class="btn" style="align-self:flex-start">'+ICON('download','sm')+'Choisir le fichier<input type="file" accept=".csv,.ofx,.qfx,.txt,text/csv" data-f hidden></label><div data-out></div></div>',foot:'<button class="btn ghost" data-x2>Fermer</button><button class="btn pri" data-ok disabled>'+ICON('check','sm')+'Enregistrer les règlements</button>'});
  var out=sh.querySelector('[data-out]'),okb=sh.querySelector('[data-ok]'),rows=[];
  sh.querySelector('[data-x2]').onclick=function(){sh.close()};
  sh.querySelector('[data-f]').onchange=function(){var f=this.files&&this.files[0];if(!f)return;out.innerHTML='<div class="lv-dots"><i></i><i></i><i></i></div>';
    var rd=new FileReader();rd.onload=function(){var txt=String(rd.result||'');if(/�/.test(txt)){var r2=new FileReader();r2.onload=function(){go(String(r2.result||''))};r2.readAsText(f,'windows-1252');return}go(txt)};rd.readAsText(f,'utf-8');
    function go(txt){var ops=PL.parseReleve(f.name,txt);
      if(!ops.length){out.innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>Aucune opération lue dans ce fichier. Vérifiez qu’il s’agit bien d’un relevé au format CSV (avec les colonnes Date, Libellé et Montant) ou OFX.</span></div>';return}
      (PL.loadInvoices?PL.loadInvoices():Promise.resolve(PL.invoices||[])).then(function(){var open=(PL.invoices||[]).filter(function(i){return i.kind!=='credit_note'&&i.number&&i.amount_due>0}),taken={};
        var cred=ops.filter(function(o){return o.amount>0});
        rows=cred.map(function(o){var s=suggest(o,open,taken);if(s)taken[s.id]=1;return {op:o,inv:s,on:!!s}});
        var nMatch=rows.filter(function(r){return r.inv}).length;
        out.innerHTML='<p class="s mut">'+ops.length+' opération'+(ops.length>1?'s':'')+' lue'+(ops.length>1?'s':'')+', dont '+cred.length+' crédit'+(cred.length>1?'s':'')+'. '+nMatch+' rapprochement'+(nMatch>1?'s':'')+' proposé'+(nMatch>1?'s':'')+'.</p>'+
          '<div class="card flat">'+(rows.length?rows.map(function(r,i){return '<div class="li"><div class="grow"><div class="t">'+F.eur(r.op.amount/100,true)+' · '+esc(F.dateY?F.dateY(r.op.date):r.op.date)+'</div><div class="s ellip">'+esc(r.op.label||'Sans libellé')+'</div>'+
            '<select class="in" data-i="'+i+'" style="margin-top:6px"><option value="">Ne pas rapprocher</option>'+open.map(function(v){return '<option value="'+esc(v.id)+'"'+(r.inv&&r.inv.id===v.id?' selected':'')+'>'+esc(v.number+' · '+((v.customer&&v.customer.name)||'')+' · reste '+F.eur(v.amount_due/100,true))+'</option>'}).join('')+'</select></div></div>'}).join(''):'<div class="li"><span class="s mut">Aucun crédit dans ce relevé.</span></div>')+'</div>';
        out.querySelectorAll('[data-i]').forEach(function(s){s.onchange=function(){var r=rows[+s.getAttribute('data-i')];r.inv=open.filter(function(v){return v.id===s.value})[0]||null;okb.disabled=!rows.some(function(x){return x.inv})}});
        okb.disabled=!nMatch},function(e){out.innerHTML='<div class="lv-msg">'+ICON('alert','sm')+'<span>'+esc(PL.msg(e))+'</span></div>'})}};
  okb.onclick=function(){var todo=rows.filter(function(r){return r.inv});if(!todo.length)return;okb.disabled=true;
    todo.reduce(function(p,r){return p.then(function(n){return PL.post('/api/invoices/'+r.inv.id+'/payments',{amount:Math.min(r.op.amount,r.inv.amount_due),method:'transfer',paid_at:r.op.date,reference:String(r.op.label||'Relevé bancaire').slice(0,80)}).then(function(){return n+1},function(){return n})})},Promise.resolve(0))
      .then(function(n){sh.close();if(PL.loadInvoices)PL.loadInvoices().then(function(){P.rerender()}).catch(function(){});P.toast(n+' règlement'+(n>1?'s':'')+' enregistré'+(n>1?'s':'')+' par virement'+(n<todo.length?' ; '+(todo.length-n)+' refusé'+(todo.length-n>1?'s':''):''),{icon:n?'checkc':'alert'})})};
  return sh};
})();
