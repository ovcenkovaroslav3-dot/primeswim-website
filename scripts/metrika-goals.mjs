const ids='111745879', date1='2026-12-19';
let stage='goal', status;
async function get(path){
  status=0;
  const r=await fetch('https://api-metrika.yandex.net'+path,{headers:{Authorization:'OAuth '+process.env.METRIKA_TOKEN},redirect:'error',signal:AbortSignal.timeout(30000)});
  status=r.status;
  if(!r.ok) throw Error();
  return r.json();
}
try {
 const {goals}=await get('/management/v1/counter/'+ids+'/goals');
 const matches=goals.filter(g=>g.type==='action' && g.conditions?.some(c=>c.url==='lead_delivered' && c.type==='exact'));
 if(matches.length!==1) throw Error();
 const goal='ym:s:goal'+matches[0].id;
 const metrics='ym:s:visits,'+goal+'visits,'+goal+'reaches';
 let valid=0;
 for(const [key,filters] of Object.entries( {anyPage:"EXISTS(ym:pv:URL=@'qa_deep_ocean')",robot:"ym:s:isRobot=='Yes' AND EXISTS(ym:pv:URL=@'qa_deep_ocean')",landing:"ym:s:startURL=@'qa_deep_ocean'",source:"ym:s:lastUTMSource=='qa_deep_ocean'"})){
  stage=key;
  try{
   const report=await get('/stat/v1/data?'+new URLSearchParams({ids,date1,date2:date1,metrics,filters,accuracy:'full'}));
   const t=report.totals;
   if(t.length!==3 || !t.every(Number.isFinite)) throw Error();
   console.log('QA_RESULT',key,'visits',t[0],'lead_delivered_visits',t[1],'reaches',t[2],'sampled',!!report.sampled);
   valid++;
  }catch{console.log('QA_ERROR',stage,status)}
 }
 if(!valid)process.exitCode=1;
}catch{console.log('QA_ERROR',stage,status);process.exitCode=1}