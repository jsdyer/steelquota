'use strict';
const $=id=>document.getElementById(id);
const num=n=>n.toLocaleString('en-CA',{maximumFractionDigits:2});
const date=s=>new Date(s.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const unique=xs=>[...new Set(xs)];
function opts(id,values,selected){const el=$(id);el.replaceChildren(...values.map(x=>Array.isArray(x)?new Option(x[1],x[0]):new Option(x,x)));if(selected!=null)el.value=selected}
function node(tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function lines(a,b){let n=node('div','','line');n.append(a,b);return n}
function fill(x){const rail=node('div','','rail'),bar=node('span');bar.style.width=Math.max(0,Math.min(100,x))+'%';rail.append(bar);return rail}
function download(file,rows){
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=node('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function draw(parent,name,attributes,text=''){const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attributes))el.setAttribute(k,v);el.textContent=text;parent.append(el);return el}
opts('product',unique(STEEL.map(r=>r.product)),'Coated Steel Sheet');
const kg=n=>num(n)+' kg';
const period=r=>date(r.start)+' – '+date(r.end);
function periods(end){
 const options=STEEL.filter(r=>r.group===$('group').value&&r.product===$('product').value).sort((a,b)=>b.end.localeCompare(a.end));
 opts('period',options.map(r=>[r.end,period(r)]),options.find(r=>r.end===end)?.end);
 render()
}
function tile(r,title,detail){
 const b=node('button','',''+(r.remaining_kg===0?'exhausted':''));
 b.append(node('span',title,'label'),fill(r.used_kg/r.quota_kg*100),node('small',detail));
 b.setAttribute('aria-pressed',r.product===$('product').value&&r.end===$('period').value);
 b.onclick=()=>{choose(r.product,r.group,r.end);$('gauge').scrollIntoView({block:'start'});$('product').focus({preventScroll:true})};
 return b
}
function choose(product,group,end){$('group').value=group;$('product').value=product;periods(end)}
function render(){
 const records=STEEL.filter(r=>r.group===$('group').value);
 const group=records.filter(r=>r.end===$('period').value);
 const r=group.find(s=>s.product===$('product').value),left=r.remaining_kg;
 $('span').textContent=r.group+' · '+period(r);
 $('result').textContent=r.product;
 $('remaining').textContent=kg(left)+' left';
 $('meter').replaceChildren(fill(100*r.used_kg/r.quota_kg));
 $('used').textContent=kg(r.used_kg)+' of '+kg(r.quota_kg);
 $('pct').textContent=r.used_pct+'% used';
 $('why').textContent=left===0?'The balance reached zero. This class has no room left in this report.':+r.used_pct===100?'The percentage rounds to 100%. Check the weight and you can still see '+kg(left)+' left.':'The report shows room for another '+kg(left)+' across this group. Country limits can apply first.';
 $('when').textContent='Report updated '+r.updated_et+' · Captured '+date(r.captured);
 $('source').href=r.url;
 $('cap').textContent='A single country can use up to '+r.max_country_share_pct+'% of this quota.';
 const discrepancy=r.country_subtotal_kg!=null&&r.country_subtotal_kg!==r.used_kg;
 $('diff').hidden=!discrepancy;
 $('diff').textContent=discrepancy?'The country table totals '+kg(r.country_subtotal_kg)+'. That differs from the summary by '+kg(Math.abs(r.country_subtotal_kg-r.used_kg))+'. The report does not resolve this difference.':'';
 $('countries').replaceChildren(...r.countries.slice().sort((a,b)=>(b[1]??-1)-(a[1]??-1)).map(([name,n])=>{
   const li=node('li');li.append(lines(node('strong',name),node('span',n==null?'Max Utilized':kg(n))));if(n!=null)li.append(fill(100*n/r.quota_kg));return li
 }));
 if(!r.countries.length)$('countries').append(node('li','No country amounts published for this selection.'));
 $('countries').scrollTop=0;
 const full=group.filter(x=>!x.remaining_kg).length,round=group.filter(x=>x.remaining_kg&&+x.used_pct===100).length;
 $('tally').textContent=full+' of '+group.length+' have zero kilograms left. '+(round?round+' more show 100% after rounding.':'')+' Choose any product for its country breakdown.';
 if($('order').getAttribute('aria-pressed')==='true')group.sort((a,b)=>a.remaining_kg-b.remaining_kg);
 $('grid').replaceChildren(...group.map(x=>tile(x,x.product,x.used_pct+'% used · '+kg(x.remaining_kg)+' left')));
 $('historyTitle').textContent=r.product+' by period';
 $('past').replaceChildren(...records.filter(x=>x.product===r.product).sort((a,b)=>b.end.localeCompare(a.end)).map(x=>tile(x,period(x),x.used_pct+'% used · '+kg(x.remaining_kg)+' left')));
 const zero=r.history.find(h=>h[1]===0);
 $('first').textContent=zero?'First recorded with zero remaining on '+date(zero[0])+'.':'No recorded zero for this product and period.';
 $('daily').replaceChildren(...r.history.slice().reverse().map(([d,v])=>lines(node('span',date(d)),node('strong',kg(v)+' left'))));
 $('export').onclick=()=>download('steel-'+r.group+'-'+r.end+'.csv',[['product','group','start','end','quota_kg','used_kg','remaining_kg','max_country_pct','country_subtotal_kg','updated_et','url'],...group.map(x=>[x.product,x.group,x.start,x.end,x.quota_kg,x.used_kg,x.remaining_kg,x.max_country_share_pct,x.country_subtotal_kg,x.updated_et,x.url])])
}
$('tiny').onclick=()=>choose('Coated Steel Sheet','FTA','2026-12-29');
$('mismatch').onclick=()=>choose('Steel Plate','FTA','2025-12-25');
$('today').onclick=()=>periods();
$('period').onchange=render;
$('product').onchange=$('group').onchange=()=>periods($('period').value);
$('order').onclick=()=>{$('order').setAttribute('aria-pressed',$('order').getAttribute('aria-pressed')!=='true');render()};
periods();
