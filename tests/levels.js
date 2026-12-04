// Double-click levels: quad -> single plane (tilt kept) -> quad (scroll kept)
// -> the viewer's own double-click. Uses a stand-in for the viewer's switch.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+__dirname+'/mock.html');
await p.evaluate(()=>{const g=document.getElementById('g'),w=document.createElement('div');w.id='FrameView0';g.parentNode.insertBefore(w,g);w.appendChild(g);});
await p.evaluate(()=>{const V=window.vendor.app.viewer;const mvm=V.MainViewModel.getInstance();const fvm=mvm.getFrameViewModel(0);
 V.ViewerType={ThreeD:4};fvm.getViewerType=()=>4;const base=V.MainViewModel.getInstance;V.MainViewModel.getInstance=()=>Object.assign(base(),{isSingleMode:()=>true});
 const quad=window.__tvms.slice();window.__switch=[];window.__presses=0;document.addEventListener('mousedown',()=>window.__presses++);
 // Like the viewer: the single view starts on the fourth tile's plane, and
 // coming down the fourth tile takes the single view's plane. Its start-up
 // also sets the plane again a little later, before it says done.
 V.Action3d={switchTo3D:(t,f,planes,defPlane)=>{window.__switch.push(planes.length);V.Action3d.update3dViewportAsync(t,f,null,planes,defPlane,null,null,null,()=>{});},
  update3dViewportAsync:(t,f,img,planes,defPlane,dp,h,id,cb)=>{setTimeout(()=>{
   if(planes.length===1){const tile=document.getElementById('g');const r4=quad[2].getTileModel().render;const r=new V.Rendering3DStatus(3,[r4.v.x,r4.v.y,r4.v.z],[r4.u.x,r4.u.y,r4.u.z]);r.c={...r4.c};const keep=[{...r.v},{...r.u}];
     const s={changedProperty:()=>{},isQuadrantView:()=>false,getTileModel:()=>({render:r}),getTileView:()=>({getTileViewportDiv:()=>tile})};window.__single=s;fvm.getTileViewModelArray=()=>[s];
     setTimeout(()=>{r.v.set(keep[0].x,keep[0].y,keep[0].z);r.u.set(keep[1].x,keep[1].y,keep[1].z);cb(true);},1500);}
   else{const r1=window.__single.getTileModel().render,r4=quad[2].getTileModel().render;r4.v=new V.Vector(r1.v.x,r1.v.y,r1.v.z);r4.u=new V.Vector(r1.u.x,r1.u.y,r1.u.z);r4.c={...r1.c};fvm.getTileViewModelArray=()=>quad;cb(true);}},300);}};});
await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});await p.waitForTimeout(500);
// Tilt the set: rotate from the axial tile.
const H=await p.evaluate(()=>{const e=[...document.querySelectorAll('[data-act="rotate"]')].find(e=>e.dataset.src==='Axial'&&e.dataset.plane==='Coronal');const s=e.ownerSVGElement,q=e.getPointAtLength(15),pt=s.createSVGPoint();pt.x=q.x;pt.y=q.y;const o=pt.matrixTransform(s.getScreenCTM());return [o.x,o.y]});
await p.mouse.move(...H);await p.mouse.down();await p.mouse.move(H[0],H[1]+60,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
const vec=(r)=>[r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(4)).join();
const cor=await p.evaluate(()=>{const r=window.__tvms[1].getTileModel().render;return [r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(4)).join()});
// A spot in the coronal tile away from the lines.
const spot=await p.evaluate(()=>{const r=window.__tvms[1].getTileView().getTileViewportDiv().getBoundingClientRect();return [r.left+30,r.top+150]});
await p.mouse.dblclick(...spot);await p.waitForTimeout(3000);
const up=await p.evaluate(()=>{const r=window.__single&&window.__single.getTileModel().render;return {sw:window.__switch.join(),v:r&&[r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(4)).join(),c:r&&[r.c.x,r.c.y,r.c.z]}});
console.log('tilted coronal',cor,'| after up',JSON.stringify(up));
// Scroll the single view 10 mm along its normal, then double-click down.
await p.evaluate(()=>{const r=window.__single.getTileModel().render;r.c={x:r.c.x+r.v.x*10,y:r.c.y+r.v.y*10,z:r.c.z+r.v.z*10}});
const sc=await p.evaluate(()=>{const r=window.__single.getTileModel().render;return [r.c.x,r.c.y,r.c.z]});
await p.mouse.dblclick(...spot);await p.waitForTimeout(1500);
const down=await p.evaluate(()=>{const r=window.__tvms[1].getTileModel().render;return {sw:window.__switch.join(),v:[r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(4)).join(),c:[r.c.x,r.c.y,r.c.z],svgs:document.querySelectorAll('.vt-mpr-svg').length}});
console.log('after down',JSON.stringify(down));
// A double-click on another plane (axial) goes up to that one instead.
const ax=await p.evaluate(()=>{const r=window.__tvms[0];const rr=r.getTileModel().render;const d=r.getTileView().getTileViewportDiv().getBoundingClientRect();return {v:[rr.v.x,rr.v.y,rr.v.z].map(x=>+x.toFixed(4)).join(),at:[d.left+30,d.top+150]}});
await p.mouse.dblclick(...ax.at);await p.waitForTimeout(3000);
const up2=await p.evaluate(()=>{const r=window.__single.getTileModel().render;return {sw:window.__switch.join(),v:[r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(4)).join()}});
console.log('axial',ax.v,'| up again',JSON.stringify(up2));
// Tumble the single axial view 20 degrees about x, then come down: the fourth tile takes the turned plane, the other three stay.
await p.evaluate(()=>{const r=window.__single.getTileModel().render,c=Math.cos(0.35),s=Math.sin(0.35),R=(a)=>new window.vendor.app.viewer.Vector(a.x,a.y*c-a.z*s,a.y*s+a.z*c);r.v=R(r.v);r.u=R(r.u);});
const turned=await p.evaluate(()=>{const r=window.__single.getTileModel().render;return [r.v.x,r.v.y,r.v.z].map(x=>+x.toFixed(3)).join()});
await p.mouse.dblclick(...ax.at);await p.waitForTimeout(150);
const hid=await p.evaluate(()=>document.documentElement.classList.contains('vt-switching'));
await p.waitForTimeout(1350);
const shownAgain=await p.evaluate(()=>!document.documentElement.classList.contains('vt-switching'));
console.log('hidden while coming down',hid,'shown after',shownAgain);
const down2=await p.evaluate(()=>{const f=(r)=>[r.v.x,r.v.y,r.v.z];const rs=window.__tvms.map(t=>t.getTileModel().render);const A=f(rs[0]),C=f(rs[1]),S=f(rs[3]);const d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];const O=f(rs[2]);return {a:A.map(x=>+x.toFixed(4)).join(),o:O.map(x=>+x.toFixed(3)).join(),ortho:Math.max(Math.abs(d(A,C)),Math.abs(d(A,S)),Math.abs(d(C,S)))}});
console.log('turned single',turned,'| down',JSON.stringify(down2));
// Then a double-click on the plane just left (axial): the viewer's own.
const pr0=await p.evaluate(()=>window.__presses);await p.mouse.dblclick(...ax.at);await p.waitForTimeout(800);
const third=await p.evaluate(()=>({sw:window.__switch.join(),presses:window.__presses}));
console.log('same plane',JSON.stringify(third),'presses seen by viewer',third.presses-pr0);
console.log(await p.evaluate(()=>window.vtDC()));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const ok=up.sw==='1'&&up.v===cor&&down.sw==='1,4'&&down.v===cor&&dist(down.c,sc)<0.6&&down.svgs===3&&up2.sw==='1,4,1'&&up2.v===ax.v&&down2.a===ax.v&&down2.o===turned&&hid&&shownAgain&&down2.ortho<1e-3&&third.sw==='1,4,1,4'&&third.presses-pr0===2;
console.log(ok?'PASS':'FAIL','errors',errs);await b.close();if(!ok||errs.length)process.exit(1);})();
