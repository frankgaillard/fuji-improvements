const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/mock.html');
await p.addScriptTag({content:fs.readFileSync(require('path').join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});await p.waitForTimeout(600);
const h=await p.evaluate(()=>{const e=[...document.querySelectorAll('[data-act="rotate"]')].find(e=>e.dataset.src==='Axial'&&e.dataset.plane==='Sagittal');return (e=>{if(e.getPointAtLength){const s=e.ownerSVGElement,q=e.getPointAtLength(Math.min(15,e.getTotalLength()/2)),pt=s.createSVGPoint();pt.x=q.x;pt.y=q.y;const o=pt.matrixTransform(s.getScreenCTM());return [o.x,o.y]}const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})(e)});
await p.mouse.move(...h);await p.mouse.down();await p.mouse.move(h[0]+30,h[1]+50,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
await p.evaluate(()=>window.__calls.length=0);await p.waitForTimeout(2000);
console.log('calls during 2 s idle:',await p.evaluate(()=>window.__calls.length));await b.close();})();
