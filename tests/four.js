const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()!=='log')errs.push(m.text())});
await p.goto('file://'+__dirname+'/mock.html');
// The viewer starts all four on MIP: the script puts axial, coronal and sagittal on MPR.
await p.evaluate(()=>window.__tvms.forEach(t=>{const r=t.getTileModel().render;r.pm=1;r.th=15;}));
await p.addScriptTag({content:fs.readFileSync(require('path').join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});await p.waitForTimeout(500);
const st=()=>p.evaluate(()=>window.__tvms.map(t=>{const r=t.getTileModel().render;return r.type+':'+r.getProjectionMode()+'/'+r.getSlabThickness()}).join(' '));
const tile=await p.evaluate(()=>{const r=window.__tvms[2].getTileView().getTileViewportDiv().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
await p.mouse.move(...tile);await p.waitForTimeout(250);
console.log('control count',await p.evaluate(()=>document.querySelectorAll('.vt-four').length),'visible',await p.evaluate(()=>getComputedStyle(document.querySelector('.vt-four')).visibility));
const barMid=()=>p.evaluate(()=>{const e=document.querySelector('.vt-four').getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]});
// Near the bar first, so it opens out, then the button.
const btn=async(sel)=>{await p.mouse.move(...await barMid());await p.waitForTimeout(250);const r=await p.evaluate(s=>{const e=document.querySelector('.vt-four '+s).getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]},sel);await p.mouse.click(...r);await p.waitForTimeout(250);};
const thv=()=>p.evaluate(()=>document.querySelector('.vt-four .vt-th').value);
const start=await st();const mipOn=await p.evaluate(()=>document.querySelector('.vt-four [data-m="MIP"]').classList.contains('on'));console.log('start',start,'MIP selected',mipOn);
if(!mipOn||start!=='0:3/1 1:3/1 3:1/10 2:3/1')errs.push('should start with the fourth on a 10 mm MIP and the others on MPR');
// Away from the mouse: compact; near: open.
await p.mouse.move(5,890);await p.waitForTimeout(300);const wSmall=await p.evaluate(()=>document.querySelector('.vt-four').getBoundingClientRect().width);
await p.mouse.move(...await barMid());await p.waitForTimeout(300);const wBig=await p.evaluate(()=>document.querySelector('.vt-four').getBoundingClientRect().width);
console.log('bar width away',Math.round(wSmall),'near',Math.round(wBig));if(!(wBig>wSmall*2))errs.push('bar does not open out');
await btn('[data-t="1"]');console.log('+1',await st(),await thv());if(!(await st()).includes('3:1/15'))errs.push('step 10 -> 15 failed');
await btn('[data-t="-1"]');await btn('[data-t="-1"]');console.log('-2',await st(),await thv());if(!(await st()).includes('3:1/8'))errs.push('step 15 -> 8 failed');
// Typed thickness.
await btn('.vt-th');await p.keyboard.type('7');await p.keyboard.press('Enter');await p.waitForTimeout(250);console.log('typed 7',await st(),await thv());
if(!(await st()).includes('3:1/7')||await thv()!=='7 mm')errs.push('typed thickness failed');
await btn('.vt-th');await p.keyboard.type('thin');await p.keyboard.press('Enter');await p.waitForTimeout(250);console.log('typed thin',await st(),await thv());
if(!(await st()).includes('3:3/')||await thv()!=='thin')errs.push('typed thin failed');
await btn('.vt-th');await p.keyboard.type('45');await p.keyboard.press('Enter');await p.waitForTimeout(250);await btn('[data-t="1"]');await btn('[data-t="1"]');console.log('45 then + +',await st());if(!(await st()).includes('3:1/50'))errs.push('+ at the top went wrong');
await btn('.vt-th');await p.keyboard.type('12');await p.keyboard.press('Enter');await p.waitForTimeout(250);
const th=await p.evaluate(()=>{const e=document.querySelector('.vt-th').getBoundingClientRect();return [e.left+5,e.top+5]});await p.mouse.move(...th);await p.mouse.wheel(0,100);await p.waitForTimeout(250);console.log('wheel down from 12',await st());
if(!(await st()).includes('3:1/10'))errs.push('wheel step failed');
await btn('[data-m="MinIP"]');console.log('MinIP',await st());
// viewer changes everything -> fourth restored after tick
await p.evaluate(()=>window.__tvms.forEach(t=>t.getTileModel().render.setProjectionMode(4)));await p.waitForTimeout(50);console.log('after viewer sets all AvIP',await st());
await btn('[data-m=""]');console.log('Linked',await st());
// A layer of the viewer's covering the control: a click on MIP still reaches it.
await p.evaluate(()=>{const t=window.__tvms[2].getTileView().getTileViewportDiv();const o=document.createElement('div');o.id='cover';o.style.cssText='position:absolute;inset:0;z-index:9999';t.appendChild(o);});
await btn('[data-m="MIP"]');const covered=await st();console.log('MIP under a cover',covered);
if(!covered.includes('3:1/'))errs.push('covered control check failed');
await p.evaluate(()=>document.getElementById('cover').remove());
await p.evaluate(()=>window.__calls.length=0);await p.waitForTimeout(1500);console.log('idle calls',await p.evaluate(()=>window.__calls.length));
await p.screenshot({path:__dirname+'/four.png',clip:{x:0,y:400,width:410,height:120}});
console.log('errors',errs);await b.close();})();
