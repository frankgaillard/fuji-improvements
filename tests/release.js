const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:900}});
await p.goto('file://'+__dirname+'/mock.html');await p.addScriptTag({content:fs.readFileSync(require('path').join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});
await p.evaluate(()=>{window.__ups=0;document.addEventListener('mouseup',()=>window.__ups++)});await p.waitForTimeout(400);
const tile=await p.evaluate(()=>{const r=window.__tvms[2].getTileView().getTileViewportDiv().getBoundingClientRect();return [r.left+60,r.top+300]});
await p.mouse.move(...tile);await p.waitForTimeout(200);
const btn=await p.evaluate(()=>{const e=document.querySelector('.vt-four [data-m="MIP"]').getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]});
// A plain left-drag in this tile is now a tumble (ours); a drag with Ctrl held is the viewer's.
await p.keyboard.down('Control');await p.mouse.down();await p.mouse.move(...btn,{steps:4});await p.mouse.up();await p.keyboard.up('Control');
console.log('viewer saw mouseup after drag ending on control:',await p.evaluate(()=>window.__ups),'mode',await p.evaluate(()=>window.__tvms[2].getTileModel().render.getProjectionMode()));
await p.mouse.click(...btn);await p.waitForTimeout(100);console.log('viewer mouseups after clicking control (should stay 1):',await p.evaluate(()=>window.__ups),'mode',await p.evaluate(()=>window.__tvms[2].getTileModel().render.getProjectionMode()));
await p.keyboard.press('Alt+Shift+KeyM');await p.waitForTimeout(200);console.log('after off: mode',await p.evaluate(()=>window.__tvms[2].getTileModel().render.getProjectionMode()),'controls',await p.evaluate(()=>document.querySelectorAll('.vt-four').length));
await b.close();})();
