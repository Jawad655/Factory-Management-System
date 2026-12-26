const {useState,useEffect}=React,{motion,AnimatePresence}=Motion,html=htm.bind(React.createElement);
const today=new Date().toLocaleDateString('en-CA'),month=today.slice(0,7);
let READ=[],WRITE=[];
const api=async(url,method='GET',body)=>{const r=await fetch('/api/'+url,{method,headers:{'Content-Type':'application/json','X-CSRFToken':document.cookie.match(/csrftoken=([^;]+)/)?.[1]||''},body:body&&JSON.stringify(body)});const j=r.status===204?null:await r.json().catch(()=>null);if(!r.ok)throw Error(j?Object.values(j).flat().join(' '):'Server error '+r.status);return j};
const FIELDS=Object.fromEntries(Object.entries({items:'name category unit opening min cost',moves:'date item type qty note',suppliers:'name contact material',departments:'name head',employees:'name department designation joined salary status',advances:'date employee amount reason',performance:'date employee rating remarks',attendance:'date employee status checkin checkout overtime',leaves:'employee type start_date end_date status',shifts:'name start end',holidays:'date title',sales:'date customer item qty price cost',expenses:'date category amount note',customers:'name city phone',production:'date product target produced rejected shift supervisor',orders:'date customer product qty due status'}).map(([k,v])=>[k,v.split(' ')]));
const rs=n=>'Rs '+Math.round(n).toLocaleString('en-PK'),sum=(a,f)=>a.reduce((t,x)=>t+Number(f(x)||0),0);
const label=k=>({qty:'Quantity',min:'Min level',checkin:'Check in',checkout:'Check out',overtime:'Overtime hrs',item:'Item'}[k]||k[0].toUpperCase()+k.slice(1));
const NUM='opening min cost qty salary amount rating overtime price target produced rejected'.split(' ');
const DATE='date joined start_date end_date due'.split(' '),TIME=['checkin','checkout','start','end'];
const OPT={category:{items:['Raw Material','Accessories','Finished Goods','Packing'],expenses:['Electricity','Gas','Maintenance','Transport','Rent','Other']},type:{moves:['IN','OUT'],leaves:['Casual','Sick','Annual']},status:{employees:['Active','Resigned'],attendance:['Present','Late','Absent','Leave'],leaves:['Pending','Approved','Rejected'],orders:['Pending','In Production','Delivered']}};

const stock=db=>db.items.map(i=>({...i,value:i.stock*i.cost,status:i.stock<=0?'Out of stock':i.stock<=+i.min?'Low stock':'In stock'}));
const period=(db,len)=>{const g={};const at=d=>{let k=d.slice(0,len==='week'?10:len);if(len==='week'){const x=new Date(d+'T12:00');x.setDate(x.getDate()-(x.getDay()+6)%7);k=x.toLocaleDateString('en-CA')}return g[k]=g[k]||{period:k,sales:0,cost:0,expense:0}};
db.sales.forEach(s=>{const r=at(s.date);r.sales+=s.qty*s.price;r.cost+=s.qty*s.cost});db.expenses.forEach(e=>at(e.date).expense+=+e.amount);
return Object.values(g).sort((a,b)=>b.period.localeCompare(a.period)).map(r=>{const margin=r.sales-r.cost,net=margin-r.expense;return{...r,margin,'margin %':r.sales?Math.round(margin/r.sales*100)+'%':'-',profit:Math.max(net,0),loss:Math.max(-net,0)}})};
const payroll=db=>db.employees.filter(e=>e.status==='Active').map(e=>{const a=db.attendance.filter(x=>x.employee===e.name&&x.date.startsWith(month)),absent=a.filter(x=>x.status==='Absent').length,ot=sum(a,x=>x.overtime),adv=sum(db.advances.filter(x=>x.employee===e.name&&x.date.startsWith(month)),x=>x.amount),cut=Math.round(absent*e.salary/30),extra=Math.round(ot*e.salary/240*2);return{employee:e.name,salary:+e.salary,absent,deduction:cut,'overtime pay':extra,advance:adv,'net pay':+e.salary-cut+extra-adv}});
const summary=db=>db.employees.map(e=>{const a=db.attendance.filter(x=>x.employee===e.name&&x.date.startsWith(month)),n=s=>a.filter(x=>x.status===s).length;return{employee:e.name,present:n('Present'),late:n('Late'),absent:n('Absent'),leave:n('Leave'),'overtime hrs':sum(a,x=>x.overtime)}});

// [title, data table] or [title, computed function]
const NAV={Dashboard:['▦',{Overview:null}],Production:['◈',{'Daily Production':'production'}],Orders:['▤',{'All Orders':'orders'}],
Inventory:['▣',{'Items':'items','Stock In / Out':'moves','Total Stock':stock,'Low Stock':d=>stock(d).filter(x=>x.status==='Low stock'),'Out of Stock':d=>stock(d).filter(x=>x.status==='Out of stock'),Suppliers:'suppliers'}],
Employees:['♙',{Directory:'employees',Departments:'departments',Payroll:payroll,Advances:'advances',Performance:'performance'}],
Attendance:['◷',{'Daily Attendance':'attendance','Monthly Summary':summary,Leaves:'leaves',Shifts:'shifts',Holidays:'holidays'}],
Sales:['▧',{'Sales Entries':'sales',Daily:d=>period(d,10),Weekly:d=>period(d,'week'),Monthly:d=>period(d,7),Expenses:'expenses',Customers:'customers'}],
Reports:['▥',{'Profit & Loss':d=>period(d,7),'Stock Valuation':stock,'Payroll Report':payroll,'Attendance Report':summary,'Production Efficiency':d=>d.production.map(p=>({date:p.date,product:p.product,target:p.target,produced:p.produced,rejected:p.rejected,'efficiency %':Math.round(p.produced/p.target*100),'reject %':+(p.rejected/p.produced*100||0).toFixed(1)}))}]};
const MONEY=['cost','value','salary','amount','price','sales','expense','margin','profit','loss','deduction','overtime pay','advance','net pay'];

function csv(name,data){if(!data.length)return;const k=Object.keys(data[0]).filter(x=>x!=='id'),t=[k,...data.map(r=>k.map(c=>r[c]))].map(r=>r.map(v=>{let s=String(v??'');if(/^[=+\-@]/.test(s)&&isNaN(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'}).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=name+'.csv';a.click()}

function Form({table,row,db,onSave,onClose}){
const keys=FIELDS[table];
const list=k=>k==='employee'||k==='head'||k==='supervisor'?db.employees.map(x=>x.name):(k==='item'||k==='product')?db.items.map(x=>x.name):k==='customer'?db.customers.map(x=>x.name):k==='department'?db.departments.map(x=>x.name):k==='shift'?db.shifts.map(x=>x.name):OPT[k]?.[table];
const [f,set]=useState(()=>row||Object.fromEntries(keys.map(k=>[k,list(k)?.[0]??(DATE.includes(k)?today:'')])));
return html`<${motion.div} className="overlay" initial=${{opacity:0}} animate=${{opacity:1}} exit=${{opacity:0}}><${motion.form} className="glass modal" initial=${{scale:.85,y:30}} animate=${{scale:1,y:0}} onSubmit=${e=>{e.preventDefault();onSave(f)}}><h3>${row?'Edit':'Add'} record</h3>
${keys.map(k=>html`<label key=${k}>${label(k)}${list(k)?.length?html`<select value=${f[k]} onChange=${e=>set({...f,[k]:e.target.value})}>${[...new Set([...list(k),f[k]])].filter(Boolean).map(o=>html`<option key=${o}>${o}</option>`)}</select>`:html`<input type=${NUM.includes(k)?'number':DATE.includes(k)?'date':TIME.includes(k)?'time':'text'} min="0" step="any" required=${!TIME.includes(k)&&k!=='note'} value=${f[k]} onChange=${e=>set({...f,[k]:e.target.value})}/>`}</label>`)}
<div className="actions"><button type="button" onClick=${onClose}>Cancel</button><button className="primary">Save</button></div></${motion.form}></${motion.div}>`}

function Table({title,source,db,reload}){
const [q,setQ]=useState(''),[edit,setEdit]=useState(),[err,setErr]=useState('');
const editable=typeof source==='string',data=editable?db[source]:source(db),shown=data.filter(r=>Object.values(r).join(' ').toLowerCase().includes(q.toLowerCase()));
const keys=editable?FIELDS[source]:Object.keys(data[0]||{}).filter(k=>k!=='id');
const run=async(url,method,body)=>{try{await api(url,method,body);await reload();setErr('');setEdit()}catch(e){setErr(e.message)}};
const put=f=>run(source+'/'+(f.id?f.id+'/':''),f.id?'PUT':'POST',f);
return html`<div className="glass panel"><div className="bar"><input placeholder="Search..." value=${q} onChange=${e=>setQ(e.target.value)}/><span>${shown.length} records</span><button onClick=${()=>csv(title,shown)}>Export CSV</button><button onClick=${()=>print()}>Print</button>${editable&&WRITE.includes(source)&&html`<button className="primary" onClick=${()=>{setErr('');setEdit(null)}}>+ Add</button>`}</div>
${err&&html`<p className="error">${err}</p>`}<div className="scroll"><table><thead><tr>${keys.map(k=>html`<th key=${k}>${label(k)}</th>`)}${editable&&html`<th></th>`}</tr></thead><tbody>
${shown.map((r,i)=>html`<${motion.tr} key=${r.id??i} initial=${{opacity:0,x:-15}} animate=${{opacity:1,x:0}} transition=${{delay:Math.min(i*.03,.4)}}>${keys.map(k=>html`<td key=${k}>${k==='status'?html`<span className=${'badge '+String(r[k]).replace(/ /g,'-')}>${r[k]}</span>`:MONEY.includes(k)?rs(r[k]):r[k]}</td>`)}${editable&&WRITE.includes(source)&&html`<td><button onClick=${()=>{setErr('');setEdit(r)}}>Edit</button> <button onClick=${()=>confirm('Delete karna hai?')&&run(source+'/'+r.id+'/','DELETE')}>✕</button></td>`}</${motion.tr}>`)}</tbody></table></div>${!shown.length&&html`<p>Koi record nahi.</p>`}
<${AnimatePresence}>${edit!==undefined&&html`<${Form} table=${source} row=${edit} db=${db} onSave=${put} onClose=${()=>setEdit()}/>`}</${AnimatePresence}>${edit!==undefined&&err&&html`<p className="toast">${err}</p>`}</div>`}

function Cards({list}){return html`<div className="cards">${list.map(([n,v],i)=>html`<${motion.div} className="glass card" key=${n} initial=${{opacity:0,y:25}} animate=${{opacity:1,y:0}} transition=${{delay:i*.07}} whileHover=${{y:-6,scale:1.03}}><small>${n}</small><strong>${v}</strong></${motion.div}>`)}</div>`}
function Bars({title,data}){const max=Math.max(1,...data.map(d=>d[1]));return html`<div className="glass panel"><h3>${title}</h3><div className="chart">${data.map(([n,v],i)=>html`<div key=${n} title=${rs(v)}><${motion.i} initial=${{height:0}} animate=${{height:v/max*150}} transition=${{delay:i*.08,type:'spring'}}/><small>${n}</small></div>`)}</div></div>`}
function cardsFor(mod,db){const s=stock(db),m=period(db,7).find(x=>x.period===month)||{sales:0,expense:0,margin:0,profit:0,loss:0},t=db.attendance.filter(a=>a.date===today),n=x=>s.filter(i=>i.status===x).length;
if(mod==='Inventory')return[['Total items',s.length],['Stock value',rs(sum(s,i=>i.value))],['Low stock',n('Low stock')],['Out of stock',n('Out of stock')]];
if(mod==='Employees')return[['Employees',db.employees.length],['Departments',db.departments.length],['Monthly salaries',rs(sum(payroll(db),p=>p.salary))]];
if(mod==='Attendance')return['Present','Late','Absent','Leave'].map(x=>[x+' today',t.filter(a=>a.status===x).length]);
if(mod==='Sales'||mod==='Dashboard')return[['Sales (month)',rs(m.sales)],['Margin',rs(m.margin)],['Expenses',rs(m.expense)],[m.loss?'Net loss':'Net profit',rs(m.loss||m.profit)],...(mod==='Dashboard'?[['Stock alerts',n('Low stock')+n('Out of stock')],['Open orders',db.orders.filter(o=>o.status!=='Delivered').length]]:[])];
return[]}

function Login({onLogin}){const [u,setU]=useState(''),[p,setP]=useState(''),[bad,setBad]=useState(''),[busy,setBusy]=useState(false);
return html`<div className="login"><${motion.form} className="glass modal" initial=${{opacity:0,scale:.8}} animate=${{opacity:1,scale:1}} onSubmit=${async e=>{e.preventDefault();setBusy(true);try{await api('login/','POST',{username:u,password:p});await onLogin()}catch(x){setBad(x.message)}setBusy(false)}}>
<h1>DENIM PRO</h1><small>Manufacturing ERP</small><label>Username<input autoComplete="username" required value=${u} onChange=${e=>setU(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value=${p} onChange=${e=>setP(e.target.value)}/></label>${bad&&html`<p className="error">${bad}</p>`}<button className="primary" disabled=${busy}>${busy?'Please wait...':'Login'}</button></${motion.form}></div>`}

function App(){const [me,setMe]=useState(),[fail,setFail]=useState(''),[hash,setHash]=useState(location.hash),[menu,setMenu]=useState(false);
const reload=async()=>{const j=await api('data/');READ=j.read||[];WRITE=j.write||[];setMe(j)};
useEffect(()=>{reload().catch(e=>setFail(e.message))},[]);
useEffect(()=>{const f=()=>{setHash(location.hash);setMenu(false)};addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);
if(fail)return html`<p className="error">${fail}</p>`;
if(!me)return html`<${motion.h1} animate=${{opacity:[.3,1,.3]}} transition=${{repeat:Infinity}}>Loading...</${motion.h1}>`;
if(!me.user)return html`<${Login} onLogin=${reload}/>`;
const db=me.data,full=['Admin','Manager'].includes(me.role),need={Production:'production',Orders:'orders',Inventory:'moves',Employees:'employees',Attendance:'attendance',Sales:'sales'};
const nav=Object.entries(NAV).filter(([m])=>m==='Dashboard'?full:m==='Reports'?full:READ.includes(need[m]));
let [mod,sub]=decodeURIComponent(hash.slice(1)).split('~');if(!nav.some(x=>x[0]===mod))mod=nav[0]?.[0];if(!mod)return html`<p>Is user ko koi role nahi mila.</p>`;const subs=NAV[mod][1];if(!(sub in subs))sub=Object.keys(subs)[0];
const href=(m,s)=>'#'+encodeURIComponent(m+'~'+s);
return html`<div className="app"><button className="burger" onClick=${()=>setMenu(!menu)}>☰</button><aside className=${'glass side'+(menu?' open':'')}><h2>DENIM PRO</h2>
${nav.map(([m,[icon,s]])=>html`<div key=${m}><${motion.a} whileHover=${{x:6}} className=${m===mod?'on':''} href=${href(m,Object.keys(s)[0])}>${icon} ${m}</${motion.a}>${m===mod&&Object.keys(s).length>1&&html`<${motion.div} initial=${{height:0,opacity:0}} animate=${{height:'auto',opacity:1}} className="subs">${Object.keys(s).map(n=>html`<a key=${n} className=${n===sub?'on':''} href=${href(m,n)}>${n}</a>`)}</${motion.div}>`}</div>`)}
<p><small>${me.user} (${me.role})</small></p><button onClick=${async()=>{await api('logout/','POST');location.hash='';await reload()}}>Logout</button></aside>
<main><${motion.div} key=${mod+sub} initial=${{opacity:0,y:30,filter:'blur(8px)'}} animate=${{opacity:1,y:0,filter:'blur(0px)'}} transition=${{duration:.4}}><h1>${mod} <small>/ ${sub}</small></h1>
<${Cards} list=${cardsFor(mod,db)}/>
${subs[sub]?html`<${Table} title=${sub} source=${subs[sub]} db=${db} reload=${reload}/>`:html`<${Bars} title="Monthly sales" data=${period(db,7).slice(0,6).reverse().map(x=>[x.period,x.sales])}/><${Bars} title="Stock value" data=${stock(db).map(x=>[x.name,x.value])}/>`}</${motion.div}></main></div>`}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${Motion.MotionConfig} reducedMotion="user"><${App}/></${Motion.MotionConfig}>`);
