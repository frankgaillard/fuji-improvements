// Line zones: inner half moves the plane, outer half rotates, ticks mark the
// change, and each zone carries a pointer turned to its line.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+__dirname+'/mock.html');await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const svg=document.querySelector('.vt-mpr-svg');const pick=(a)=>[...svg.querySelectorAll('[data-act="'+a+'"]')];
 const len=(e)=>e.getTotalLength();const mv=pick('move'),ro=pick('rotate');
 return {circles:svg.querySelectorAll('circle').length,ticks:svg.querySelectorAll('.vt-tick').length,move:mv.length,rotate:ro.length,
  moveLen:mv.map(len).map(Math.round),rotLen:ro.map(len).map(Math.round),
  curs:[...new Set([...mv,...ro,...pick('centre')].map(e=>e.style.cursor.startsWith('url("data:image/svg+xml')))],
  rotCursDiffer:ro[0].style.cursor!==ro[1].style.cursor, moveSame:mv[0].style.cursor===mv[1].style.cursor};});
console.log(JSON.stringify(r));
// (The fourth tile is left out: picking a line changes what it shows.)
// Drag the outer half: other planes rotate. Drag the inner half: no rotation.
const vecs=()=>p.evaluate(()=>window.__tvms.filter((t,i)=>i!==2).map(t=>{const x=t.getTileModel().render;return [x.v.x,x.v.y,x.v.z].map(n=>n.toFixed(3)).join()}).join('/'));
const at=(act)=>p.evaluate(a=>{const e=[...document.querySelectorAll('[data-act="'+a+'"]')].find(e=>e.dataset.src==='Axial'&&e.dataset.plane==='Sagittal');const svg=e.ownerSVGElement;const q=e.getPointAtLength(Math.min(15,e.getTotalLength()/2));const pt=svg.createSVGPoint();pt.x=q.x;pt.y=q.y;const s=pt.matrixTransform(svg.getScreenCTM());return [s.x,s.y,e.style.cursor]},act);
const v0=await vecs();const m=await at('move');await p.mouse.move(m[0],m[1]);await p.mouse.down();await p.mouse.move(m[0]+20,m[1]+10,{steps:4});
const dragCur=await p.evaluate(()=>getComputedStyle(document.body).cursor.slice(0,30));await p.mouse.up();await p.waitForTimeout(200);const v1=await vecs();
const o=await at('rotate');await p.mouse.move(o[0],o[1]);await p.mouse.down();await p.mouse.move(o[0]+10,o[1]+60,{steps:5});await p.mouse.up();await p.waitForTimeout(200);const v2=await vecs();
console.log('inner drag rotated:',v1!==v0,'outer drag rotated:',v2!==v1,'drag cursor kept:',dragCur);
const ok=r.circles===2&&r.ticks===4&&r.move===4&&r.rotate===4&&r.curs.length===1&&r.curs[0]&&r.rotCursDiffer&&r.moveSame&&v1===v0&&v2!==v1&&dragCur.startsWith('url(');
console.log(ok?'PASS':'FAIL','errors',errs);await b.close();if(!ok||errs.length)process.exit(1);})();
