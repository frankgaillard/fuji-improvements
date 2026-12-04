// Compare similar series: the list sent on has each study once (the picked
// series' own copy wins, otherwise the first); priors from either archive
// stay; with nothing left to compare it is not sent. Made-up identifiers only.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const src=fs.readFileSync(path.join(__dirname,'..','viewer-tweaks.user.js'),'utf8');
await p.setContent('<html><body></body></html>');
await p.evaluate(()=>{window.__got=[];class MVM{notifyContainer(m){window.__got.push(JSON.parse(JSON.stringify(m)));return 'ok'}}
  window.vendor={app:{viewer:{MainViewModel:MVM,ExtOperation:{SameSeriesComparisons:10,ChangeSeries:7}}}};});
await p.addScriptTag({content:src});await p.waitForTimeout(1600);
const send=(m)=>p.evaluate((m)=>{window.__got=[];new window.vendor.app.viewer.MainViewModel().notifyContainer(m);return window.__got},m);
const id=(u,d)=>({studyInstanceId:u,dataSource:d});
const fails=[];
let g=await send({operation:10,studyId:id('A','PROD'),studyIds:[id('A','PROD'),id('A','MINI'),id('B','PROD'),id('C','MINI'),id('B','prod')],seriesId:'s'});
console.log('mixed',JSON.stringify(g));
if(g.length!==1||JSON.stringify(g[0].studyIds.map(x=>x.studyInstanceId+x.dataSource))!==JSON.stringify(['APROD','BPROD','CMINI']))fails.push('mixed '+JSON.stringify(g));
g=await send({operation:10,studyId:id('A','PROD'),studyIds:[id('A','PROD'),id('A','MINI')],seriesId:'s'});
console.log('only itself',JSON.stringify(g));if(g.length!==0)fails.push('sent with nothing to compare');
g=await send({operation:10,studyId:id('C','MINI'),studyIds:[id('A','PROD'),id('C','MINI'),id('D','MINI'),id('B','PROD')],seriesId:'s'});
console.log('prior picked',JSON.stringify(g));if(g.length!==1||g[0].studyIds.length!==4)fails.push('prior picked '+JSON.stringify(g));
g=await send({operation:7,studyIds:[id('A','PROD'),id('A','MINI')]});if(g.length!==1||g[0].studyIds.length!==2)fails.push('other message changed');
g=await send({operation:10,studyId:id('A','PROD'),studyIds:[id('A','PROD'),id('A','MINI')],mgLayoutStepId:1});if(g.length!==1||g[0].studyIds.length!==2)fails.push('mammo layout changed');
const ids=(g)=>g.length?g[0].studyIds.map(x=>x?(x.studyInstanceId||'-')+(x.dataSource||''):'null').join():'none';
g=await send({operation:10,studyId:id('A','MINI'),studyIds:[id('A','PROD'),id('A','MINI'),id('B','MINI'),id('B','PROD')],seriesId:'s'});
console.log('picked copy',ids(g));if(ids(g)!=='AMINI,BMINI')fails.push('picked copy '+ids(g));
g=await send({operation:10,studyId:{studyInstanceId:'A'},studyIds:[id('A','PROD'),id('A','MINI'),id('B','MINI')],seriesId:'s'});
console.log('no source',ids(g));if(ids(g)!=='APROD,BMINI')fails.push('no source '+ids(g));
g=await send({operation:10,studyId:id('A','PROD'),studyIds:[id('A','PROD'),id('A','MINI')],mgLayoutStepId:0});if(ids(g)!=='APROD,AMINI')fails.push('mammo step 0 '+ids(g));
g=await send({operation:10,studyId:id('A','PROD'),studyIds:[id('A','PROD'),{dataSource:'PROD'},{dataSource:'PROD'}],seriesId:'s'});
console.log('no uid',ids(g));if(ids(g)!=='APROD,-PROD,-PROD')fails.push('no uid '+ids(g));
console.log(fails.length||errs.length?'FAIL':'PASS',fails,errs);await b.close();if(fails.length||errs.length)process.exit(1)})();
