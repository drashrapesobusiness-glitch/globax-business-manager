const $=s=>document.querySelector(s);
const TYPES={retail:['Retail shop','Product',1],services:['Services','Service',0],restaurant:['Restaurant','Menu item',0],trades:['Trades','Job or material',1],online:['Online business','Product',1]};
const FEATURES={stock:'Count stock',debts:'Sell on credit',expenses:'Record expenses'};
// Records saved by the first version count as a retail shop with everything on.
const DEFAULT_METHODS='Cash, Mobile Money, Bank transfer, Card, Cheque';
const methods=()=>(S.settings.methods||DEFAULT_METHODS).split(',').map(m=>m.trim()).filter(Boolean);
const methodSelect=()=>`<label>Payment method<select name="method">${methods().map(m=>`<option>${esc(m)}</option>`).join('')}</select></label>`;
const same=(a,b)=>String(a).trim().toLowerCase()==String(b).trim().toLowerCase();
// Money received and spent, from payments recorded by hand.
function cash(days){const from=day(days-1),list=[];
  S.sales.forEach(x=>x.paid&&list.push({date:x.date,type:'Sale',who:x.customer,what:x.name,method:x.method,amt:x.paid}));
  S.payments.forEach(x=>list.push({date:x.date,type:'Debt repayment',who:x.customer,what:'',method:x.method,amt:x.amt}));
  S.expenses.forEach(x=>list.push({date:x.date,type:'Expense',who:'',what:x.cat+' '+x.note,method:x.method,amt:-x.amt}));
  return list.filter(x=>x.date>=from).map(x=>({...x,method:x.method||'Not recorded'})).sort((a,b)=>a.date.localeCompare(b.date))}
const csvCell=v=>{let t=String(v??'');if(typeof v=='string'&&/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
function summary(days){const m={};cash(days).forEach(x=>{const r=m[x.method]??={in:0,out:0};x.amt>0?r.in+=x.amt:r.out-=x.amt});
  return Object.entries(m).map(([k,v])=>row(esc(k),`In ${money(v.in)}<br>Out ${money(v.out)}`)).join('')||'<p>No payments in this period.</p>'}
const upgrade=d=>{d.contacts??=[];if(d.settings.type===undefined&&(d.products.length||d.sales.length||d.expenses.length))Object.assign(d.settings,{type:'retail',features:{stock:true,debts:true,expenses:true}});return d};
const on=k=>S.settings.features?.[k]!==false,kind=()=>TYPES[S.settings.type]||TYPES.retail;
const typeSelect=v=>`<label>Business type<select name="type">${Object.entries(TYPES).map(([k,t])=>`<option value="${k}" ${k==v?'selected':''}>${t[0]}</option>`).join('')}</select></label>`;
const blank=()=>({settings:{name:'My Shop',currency:'UGX',footer:'Thank you!',logo:''},products:[],contacts:[],sales:[],expenses:[],payments:[]});
let S,page='Home',edit=null,period=1,receipt=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>esc(S.settings.currency)+' '+Math.round(n).toLocaleString();
const day=(back=0)=>{const d=new Date();d.setDate(d.getDate()-back);return d.toLocaleDateString('en-CA')};
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const field=(n,l,type='text',val='',extra='required')=>`<label>${l}<input name="${n}" type="${type}" value="${esc(val)}" ${type=='number'?'min="0" step="1"':''} ${extra}></label>`;
const stat=(l,v)=>`<div class="stat">${l}<b>${v}</b></div>`;
const row=(a,b='')=>`<div class="row"><span>${a}</span><span>${b}</span></div>`;
const btn=(act,id,text)=>`<button type="button" data-act="${act}" data-id="${esc(id)}">${text}</button>`;

function totals(days){const from=day(days-1),inR=x=>x.date>=from;
  const s=S.sales.filter(inR),e=S.expenses.filter(inR);
  const sales=sum(s,x=>x.total),gross=sales-sum(s,x=>x.cost),exp=sum(e,x=>x.amt);
  return {sales,gross,exp,net:gross-exp}}
function debts(){const d={},k=n=>n.trim().toLowerCase();
  S.sales.forEach(x=>{if(x.total>x.paid){const c=d[k(x.customer)]??={name:x.customer,bal:0};c.bal+=x.total-x.paid}});
  S.payments.forEach(p=>{if(d[k(p.customer)])d[k(p.customer)].bal-=p.amt});
  return Object.values(d).filter(c=>c.bal>0)}
const cards=t=>`<div class="grid">${stat('Sales',money(t.sales))}${stat('Expenses',money(t.exp))}${stat('Gross profit',money(t.gross))}${stat('Net profit',money(t.net))}</div>`;

const pages={
Home(){const low=S.products.filter(p=>!p.service&&p.qty<=p.low);
  const week=[6,5,4,3,2,1,0].map(i=>({d:day(i),v:sum(S.sales.filter(s=>s.date==day(i)),s=>s.total)})),max=Math.max(1,...week.map(w=>w.v));
  return `<h2>Today</h2>${cards(totals(1))}<p>${stat('Outstanding debts',money(sum(debts(),c=>c.bal)))}</p>
  <h3>Sales, last 7 days</h3><div class="chart">${week.map(w=>`<div title="${money(w.v)}"><i style="height:${w.v/max*100}px"></i>${w.d.slice(8)}</div>`).join('')}</div>
  ${on('stock')?'<h3>Low stock</h3>'+(low.map(p=>row(esc(p.name),p.qty+' left')).join('')||'<p>No low stock.</p>'):''}`},
Stock(){const p=S.products.find(x=>x.id==edit)||{};
  return `<h2>${p.id?'Edit':'Add'} ${kind()[1].toLowerCase()}</h2><form id="product">${field('name','Name','text',p.name)}${field('buy','Cost to you (0 if none)','number',p.buy??0)}${field('sell','Selling price','number',p.sell)}${on('stock')?`<label>Stock<select name="tracked"><option value="yes">Count stock</option><option value="no" ${(p.id?p.service:!kind()[2])?'selected':''}>No stock (service or made to order)</option></select></label>${field('qty','Quantity (if counted)','number',p.qty??0)}${field('low','Alert when quantity reaches','number',p.low??5)}`:''}<button class="main">Save</button></form>
  ${S.products.map(x=>row(`${esc(x.name)}<br><small>${x.service?'':x.qty+' in stock, '}${money(x.sell)}</small>`,btn('edit',x.id,'Edit')+btn('delProduct',x.id,'Delete'))).join('')||'<p>Add your first item above.</p>'}`},
Sell(){const r=S.sales.find(x=>x.id==receipt);
  if(r){const t=S.settings;return `<div class="receipt"><center>${t.logo?`<img src="${esc(t.logo)}" alt="">`:''}<h2>${esc(t.name)}</h2><div>${esc(t.address)}</div><div>${esc(t.phone)}</div><h3>RECEIPT</h3></center>
    ${row('No. '+esc(r.no||r.id),esc(r.date))}${r.customer?row('Customer',esc(r.customer)):''}
    ${row(`<b>${esc(r.name)}</b><br>${r.qty} × ${money(r.price)}`,money(r.total))}
    <div class="total">${row('TOTAL',money(r.total))}</div>${row('Paid at sale ('+esc(r.method||'Not recorded')+')',money(r.paid))}${r.total>r.paid?row('<b>Balance at sale</b>','<b>'+money(r.total-r.paid)+'</b>'):''}
    <center><p>${esc(t.footer)}</p></center></div><p class="noprint">${btn('print','','Print / save PDF')} ${btn('share',r.id,'Share')} ${btn('close','','Done')}</p>`}
  return `<h2>New sale</h2><form id="sale"><label>Product<select name="pid" required>${S.products.filter(p=>p.service||p.qty>0).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}, ${money(p.sell)}${p.service?'':` (${p.qty})`}</option>`).join('')}</select></label>${field('qty','Quantity','number',1)}${on('debts')?field('paid','Amount paid (blank = paid in full)','number','',''):''}${field('customer',on('debts')?'Customer name (needed for credit)':'Customer name (optional)','text','','list="customers"')}<datalist id="customers">${S.contacts.filter(c=>c.type=='Customer').map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist>${methodSelect()}<button class="main">Record sale</button></form>
  ${S.sales.slice(-30).reverse().map(s=>row(`${esc(s.name)} × ${s.qty}<br><small>${s.date}, ${money(s.total)}</small>`,btn('receipt',s.id,'Receipt')+btn('delSale',s.id,'Delete'))).join('')}`},
People(){return `<h2>Add customer or supplier</h2><form id="contact"><label>Type<select name="type"><option>Customer</option><option>Supplier</option></select></label>${field('name','Name')}${field('phone','Phone','tel','','')}${field('note','Notes','text','','')}<button class="main">Save contact</button></form>
  ${S.contacts.map(c=>{const h=c.type=='Customer'?S.sales.filter(x=>same(x.customer,c.name)):[],owe=debts().find(x=>same(x.name,c.name));
    return row(`${esc(c.name)} (${esc(c.type)})<br><small>${esc(c.phone)} ${esc(c.note)}</small>${c.type=='Customer'?`<details><summary>${h.length} sale(s)${owe?', owes '+money(owe.bal):''}</summary>${h.slice(-10).reverse().map(x=>`<small>${esc(x.date)}: ${esc(x.name)}, ${money(x.total)}</small><br>`).join('')}</details>`:''}`,btn('delContact',c.id,'Delete'))}).join('')||'<p>No contacts yet. Add a customer to see their history.</p>'}`},
More(){const t=totals(period),s=S.settings;
  return `<h2 ${on('expenses')?'':'hidden'}>Expenses</h2><form id="expense" ${on('expenses')?'':'style="display:none"'}><label>Category<select name="cat">${['Rent','Transport','Salaries','Utilities','Other'].map(c=>`<option>${c}</option>`).join('')}</select></label>${field('amt','Amount','number')}${field('note','Note','text','','')}${methodSelect()}<button class="main">Save expense</button></form>
  ${S.expenses.slice(-20).reverse().map(e=>row(`${esc(e.cat)} ${esc(e.note)}<br><small>${e.date}, ${money(e.amt)}</small>`,btn('delExpense',e.id,'Delete'))).join('')}
  <h2 ${on('debts')||debts().length?'':'hidden'}>Customer debts</h2>${debts().map(c=>row(`${esc(c.name)}<br>${money(c.bal)}`,`<span><input type="number" min="1" placeholder="Amount" style="width:110px"> <select>${methods().map(m=>`<option>${esc(m)}</option>`).join('')}</select> `+btn('pay',c.name,'Record payment')+'</span>')).join('')||(on('debts')?'<p>No debts.</p>':'')}
  <h2>Report</h2><p>${btn('period',1,'Today')} ${btn('period',7,'7 days')} ${btn('period',30,'30 days')}</p><p>Last ${period} day(s)</p>${cards(t)}
  <h3>Payments by method</h3>${summary(period)}<p>${btn('csv','','Download report (CSV)')}</p><h2>Business settings</h2><form id="settings">${field('name','Business name','text',s.name)}${typeSelect(s.type)}${Object.entries(FEATURES).map(([k,l])=>`<label><span><input type="checkbox" name="${k}" ${on(k)?'checked':''}> ${l}</span></label>`).join('')}${field('currency','Currency','text',s.currency)}${field('phone','Business phone','tel',s.phone,'')}${field('address','Address','text',s.address,'')}${field('footer','Receipt message','text',s.footer,'')}${field('methods','Payment methods (separate with commas)','text',s.methods||DEFAULT_METHODS)}<label>Logo (under 500 KB)<input name="logo" type="file" accept="image/*"></label><button class="main">Save settings</button></form>
  <h2>Backup</h2><p>${btn('backup','','Download backup')}</p><label>Restore from backup<input type="file" id="restore" accept=".json"></label>`}
};
function draw(){
  document.body.classList.toggle('dark',!!S.settings.dark);
  $('#biz').textContent=S.settings.name;$('#logo').src=S.settings.logo||'icon-192.png';
  if(!S.settings.type){$('#nav').innerHTML='';$('#view').innerHTML=`<h2>Set up your business</h2><form id="setup">${field('name','Business name')}${typeSelect('retail')}${field('currency','Currency','text','UGX')}<button class="main">Start</button></form><p>You can change features later under More.</p>`;return}
  $('#view').innerHTML=pages[page]();
  if(installer&&page=='Home')$('#view').insertAdjacentHTML('afterbegin',btn('install','','Install Drash on this device'));
  $('#nav').innerHTML=Object.keys(pages).map(p=>`<button class="${p==page?'on':''}" data-act="go" data-id="${p}">${p=='Stock'?'Items':p}</button>`).join('');
}
// Every change is made on a copy and kept only if saving works.
async function change(fn){const next=structuredClone(S);fn(next);
  try{await DB.save(next);S=next;draw();return true}catch(e){alert('Not saved. Check phone storage.');return false}}

document.addEventListener('submit',async e=>{e.preventDefault();const form=e.target,f=Object.fromEntries(new FormData(form));
  if(form.id=='setup'){if(!f.name.trim())return alert('Enter a name.');const t=TYPES[f.type];
    await change(d=>Object.assign(d.settings,{name:f.name.trim(),currency:f.currency,type:f.type,features:{stock:!!t[2],debts:true,expenses:true}}))}
  if(form.id=='contact'){if(!f.name.trim())return alert('Enter a name.');
    if(S.contacts.some(c=>c.type==f.type&&same(c.name,f.name)))return alert('That contact already exists.');
    await change(d=>d.contacts.push({id:uid(),type:f.type,name:f.name.trim(),phone:f.phone,note:f.note}))}
  if(form.id=='product'){if(!f.name.trim())return alert('Enter a name.');
    const was=S.products.find(x=>x.id==edit),service=on('stock')?f.tracked=='no':was?!!was.service:true;
    const p={id:edit||uid(),name:f.name.trim(),buy:+f.buy,sell:+f.sell,qty:+(f.qty??was?.qty??0),low:+(f.low??was?.low??5),service};
    const old=edit;edit=null;if(!await change(d=>{old?d.products[d.products.findIndex(x=>x.id==old)]=p:d.products.push(p)}))edit=old}
  if(form.id=='sale'){const p=S.products.find(x=>x.id==f.pid),qty=+f.qty;
    if(!p||qty<1||(!p.service&&qty>p.qty))return alert('Check the product and quantity.');
    const total=qty*p.sell,paid=!f.paid?(f.paid==='0'?0:total):+f.paid,customer=f.customer.trim();
    if(paid>total)return alert('Paid amount is more than the total.');
    if(paid<total&&!customer)return alert('Enter the customer name for credit.');
    const s={id:uid(),no:Math.max(0,...S.sales.map(x=>x.no||0))+1,date:day(),pid:p.id,name:p.name,qty,price:p.sell,cost:qty*p.buy,total,paid,customer,method:f.method,tracked:!p.service};
    receipt=s.id;form.querySelector('button').disabled=true;
    await change(d=>{d.sales.push(s);if(s.tracked)d.products.find(x=>x.id==p.id).qty-=qty})}
  if(form.id=='expense'){if(+f.amt<=0)return alert('Enter an amount.');
    await change(d=>d.expenses.push({id:uid(),date:day(),cat:f.cat,amt:+f.amt,note:f.note,method:f.method}))}
  if(form.id=='settings'){const file=f.logo;let logo=S.settings.logo;
    if(file.size>500000)return alert('Logo is too large.');
    if(file.size)logo=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(file)});
    await change(d=>Object.assign(d.settings,{name:f.name,currency:f.currency,footer:f.footer,phone:f.phone,address:f.address,methods:f.methods,logo,type:f.type,features:{stock:!!f.stock,debts:!!f.debts,expenses:!!f.expenses}}))}
});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id=='theme')return change(d=>d.settings.dark=!d.settings.dark);
  const {act,id}=b.dataset;if(!act)return;
  if(act=='go'){page=id;edit=receipt=null;draw()}
  if(act=='edit'){edit=id;draw();scrollTo(0,0)}
  if(act=='receipt'){receipt=id;draw();scrollTo(0,0)}
  if(act=='close'){receipt=null;draw()}
  if(act=='print')print();
  if(act=='share'){const r=S.sales.find(x=>x.id==id),t=S.settings,m=n=>t.currency+' '+n.toLocaleString();
    const text=[t.name,t.phone,'Receipt '+(r.no||r.id)+', '+r.date,r.qty+' x '+r.name,'Total: '+m(r.total),'Paid: '+m(r.paid),'Balance: '+m(r.total-r.paid),t.footer].filter(Boolean).join('\n');
    if(navigator.share)navigator.share({text}).catch(()=>{});else open('https://wa.me/?text='+encodeURIComponent(text))}
  if(act=='install'){installer.prompt();installer=null;draw()}
  if(act=='period'){period=+id;draw()}
  if(act=='delProduct'&&confirm('Delete this product?'))change(d=>d.products=d.products.filter(x=>x.id!=id));
  if(act=='delExpense'&&confirm('Delete this expense?'))change(d=>d.expenses=d.expenses.filter(x=>x.id!=id));
  if(act=='delSale'){const s=S.sales.find(x=>x.id==id),k=s.customer.toLowerCase();
    if(s.total>s.paid&&S.payments.some(p=>p.customer.toLowerCase()==k))return alert('This credit customer has repayments, so this sale cannot be deleted.');
    if(confirm('Delete sale and return stock?'))change(d=>{d.sales=d.sales.filter(x=>x.id!=id);const p=d.products.find(x=>x.id==s.pid);if(p&&s.tracked!==false&&!p.service)p.qty+=s.qty})}
  if(act=='pay'){const c=debts().find(x=>x.name==id),box=b.parentElement,a=Number(box.querySelector('input').value),method=box.querySelector('select').value;
    if(a>0&&a<=c.bal)change(d=>d.payments.push({id:uid(),date:day(),customer:id,amt:a,method}));else alert('Enter an amount up to the balance.')}
  if(act=='delContact'&&confirm('Delete this contact? Sales records stay.'))change(d=>d.contacts=d.contacts.filter(x=>x.id!=id));
  if(act=='csv'){const lines=[['Date','Type','Customer','Details','Method','Amount'],...cash(period).map(x=>[x.date,x.type,x.who,x.what,x.method,x.amt])];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.map(l=>l.map(csvCell).join(',')).join('\n')],{type:'text/csv'}));a.download=`drash-report-${day()}.csv`;a.click()}
  if(act=='backup'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`drash-backup-${day()}.json`;a.click()}
});
document.addEventListener('change',async e=>{if(e.target.id!='restore'||!e.target.files[0])return;
  try{const d=JSON.parse(await e.target.files[0].text());
    if(!d.settings||!['products','sales','expenses','payments'].every(k=>Array.isArray(d[k])))throw 0;
    const nums={buy:1,sell:1,qty:1,low:1,price:1,cost:1,no:1,total:1,paid:1,amt:1};
    if([...d.products,...d.sales,...d.expenses,...d.payments].some(r=>Object.entries(r).some(([k,v])=>nums[k]&&!Number.isFinite(v))))throw 0;
    upgrade(d);if(!Array.isArray(d.contacts))throw 0;
    if(confirm('Replace ALL current records with this backup?'))await change(n=>Object.assign(n,d))
  }catch(x){alert('That is not a valid Drash backup file.')}});
let installer=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;if(S)draw()});
DB.load().then(d=>{S=d?upgrade(d):blank();draw();navigator.storage?.persist?.()}).catch(()=>$('#view').textContent='Could not open your records. Close and reopen the app.');
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
