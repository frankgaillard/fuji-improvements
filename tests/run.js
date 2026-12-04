const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')errs.push(m.text())});
await p.goto('file://'+__dirname+'/mock.html');
await p.addScriptTag({content:fs.readFileSync(require('path').join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});
await p.waitForTimeout(400);
const state=()=>p.evaluate(()=>{const o={};for(const t of window.__tvms){const r=t.getTileModel().render;o[r.type]={n:[r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(4)),c:[r.c.x,r.c.y,r.c.z].map(x=>+x.toFixed(2))};}return o;});
const orth=s=>{const d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return [d(s[0].n,s[1].n),d(s[0].n,s[2].n),d(s[1].n,s[2].n)].map(x=>+x.toFixed(4));};
const handles=()=>p.evaluate(()=>[...document.querySelectorAll('[data-act]')].map(e=>{const a=(e=>{if(e.getPointAtLength){const s=e.ownerSVGElement,q=e.getPointAtLength(Math.min(15,e.getTotalLength()/2)),pt=s.createSVGPoint();pt.x=q.x;pt.y=q.y;const o=pt.matrixTransform(s.getScreenCTM());return [o.x,o.y]}const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})(e);return {act:e.dataset.act,tile:e.dataset.tile,plane:e.dataset.plane,x:a[0],y:a[1]}}));
console.log('hidden viewer crosshair:',await p.evaluate(()=>[...document.querySelectorAll('.Horizontal_LC_IV')].map(e=>getComputedStyle(e).display).join(',')));
let H=await handles();console.log('handles',H.length);
async function dragRotate(tile,plane,deg){const h=(await handles()).find(x=>x.act==='rotate'&&x.tile===tile&&x.plane===plane);
 const t=await p.evaluate(n=>{const e=[...document.querySelectorAll('[data-act="centre"]')].find(e=>e.dataset.tile===n);const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},tile);
 const vx=h.x-t[0],vy=h.y-t[1];await p.mouse.move(h.x,h.y);await p.mouse.down();
 for(let i=1;i<=10;i++){const a=deg*Math.PI/180*i/10;const x=t[0]+vx*Math.cos(a)-vy*Math.sin(a),y=t[1]+vx*Math.sin(a)+vy*Math.cos(a);await p.mouse.move(x,y);await p.waitForTimeout(30);}
 await p.mouse.up();await p.waitForTimeout(250);}
let s0=await state();console.log('start',JSON.stringify(s0));
await dragRotate('Axial','Coronal',30);
let s1=await state();console.log('after axial 30',JSON.stringify(s1),'orth',orth([s1[0],s1[1],s1[2]]));
await dragRotate('Coronal','Axial',25);
let s2=await state();console.log('after coronal 25',JSON.stringify(s2),'orth',orth([s2[0],s2[1],s2[2]]));
// check: coronal unchanged by its own drag
console.log('coronal kept during its own drag:',JSON.stringify(s1[1].n)===JSON.stringify(s2[1].n));
// line correctness: in each tile, points along each drawn line should lie on the other plane
const lineCheck=await p.evaluate(()=>{const V=window.vendor.app.viewer;const out=[];const rs={};for(const t of window.__tvms){rs[V.PlaneType[t.getTileModel().render.type]]=t;}
 for(const svg of document.querySelectorAll('.vt-mpr-svg')){const tile=svg.parentElement;const tv=window.__tvms.find(t=>t.getTileView().getTileViewportDiv()===tile);const r=tv.getTileModel().render;
  for(const h of svg.querySelectorAll('[data-act="rotate"]')){const q=h.getPointAtLength(h.getTotalLength()/2),x=q.x,y=q.y;const P=new V.Point();r.tr.convertViewportToPatient(x,y,P);const o=rs[h.dataset.plane].getTileModel().render;const dist=(P.x-o.c.x)*o.v.x+(P.y-o.c.y)*o.v.y+(P.z-o.c.z)*o.v.z;out.push(V.PlaneType[r.type]+'>'+h.dataset.plane+':'+dist.toFixed(3));}}
 return out.join(' ');});
console.log('handle distance from its plane (mm):',lineCheck);
// move a line
const mv=(await handles()).find(x=>x.act==='move'&&x.tile==='Axial'&&x.plane==='Sagittal');
await p.evaluate(()=>window.__calls.length=0);
// drag the centre in axial by 40px
const c=(await handles()).find(x=>x.act==='centre'&&x.tile==='Axial');await p.mouse.move(c.x,c.y);await p.mouse.down();await p.mouse.move(c.x+40,c.y+20,{steps:5});await p.mouse.up();await p.waitForTimeout(250);
let s3=await state();console.log('after centre drag',JSON.stringify(s3));console.log('calls',await p.evaluate(()=>[...new Set(window.__calls)].join(',')));
// reset with double click on centre
const c2=(await handles()).find(x=>x.act==='centre'&&x.tile==='Axial');await p.mouse.dblclick(c2.x,c2.y);await p.waitForTimeout(250);
let s4=await state();console.log('after reset',JSON.stringify([s4[0].n,s4[1].n,s4[2].n]));
await p.screenshot({path:__dirname+'/mock.png'});
console.log('errors',errs);await b.close();})();
