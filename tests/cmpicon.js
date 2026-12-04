// The view-type icon by the flag gives way to a Compare button: the
// viewer's own glyph is hidden, the button shows, and a click runs the
// viewer's compare-similar-series action for that view's tile.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:700,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+__dirname+'/slab.html');
await p.evaluate(()=>{const V=window.vendor.app.viewer,g=V.MainViewModel.getInstance;window.__acts=[];
  V.ActionMessageType={CompareSimilarSeries:77};V.ViewType={Viewer:0};V.ExtOperation={SameSeriesComparisons:10};
  V.MainViewModel.getInstance=()=>Object.assign(g(),{getTileInFocus:()=>null,getEventHandler:()=>({executeActionByType:(t,tg,par,ev,tvm)=>window.__acts.push([t,tg,!!tvm&&tvm===g().getFrameViewModel(0).getTileViewModelArray()[0]])})});});
await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'..','viewer-tweaks.user.js'),'utf8')});await p.waitForTimeout(1600);
const st=()=>p.evaluate(()=>{const v=document.querySelector('.Vtype_FI_IV'),c=v&&v.querySelector('.vt-cmp'),g=v&&v.querySelector('.mode2D, .slabThickness2D');
  const vis=(e)=>!!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;
  let hidden=false;for(let x=v;x;x=x.parentElement)if(getComputedStyle(x).display==='none')hidden=true;
  return{btn:vis(c)&&!hidden,glyph:vis(g),first:v&&v.firstElementChild===c}});
const fails=[];let s=await st();console.log('start',JSON.stringify(s));
if(!s.btn||s.glyph||!s.first)fails.push('start '+JSON.stringify(s));
await p.click('.Vtype_FI_IV .vt-cmp');await p.waitForTimeout(200);
const a=await p.evaluate(()=>window.__acts);console.log('acts',JSON.stringify(a));
if(a.length!==1||a[0][0]!==77||a[0][1]!==0||!a[0][2])fails.push('action '+JSON.stringify(a));
console.log(fails.length||errs.length?'FAIL':'PASS',fails,errs);await b.close();if(fails.length||errs.length)process.exit(1)})();
