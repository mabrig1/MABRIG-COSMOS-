'use strict';
(function(){
const $=id=>document.getElementById(id), E=window.CosmosPhysics;let result=null;
const fmt=v=>Number(v).toExponential(5);
function plot(series){
 const canvas=$('physicsPlot'),c=canvas.getContext('2d');if(!c)return;
 const w=canvas.width,h=canvas.height,p=36,all=series.flatMap(s=>s.points),xmin=Math.min(...all.map(r=>r[0])),xmax=Math.max(...all.map(r=>r[0])),ymin=Math.min(...all.map(r=>r[1])),ymax=Math.max(...all.map(r=>r[1]));
 c.clearRect(0,0,w,h);c.strokeStyle='#8191ad';c.beginPath();c.moveTo(p,10);c.lineTo(p,h-p);c.lineTo(w-10,h-p);c.stroke();
 c.font='12px system-ui';c.fillStyle='#c5d6ed';c.fillText(fmt(ymax),p+3,15);c.fillText(fmt(ymin),p+3,h-p-3);c.fillText(fmt(xmin),p,h-12);c.fillText(fmt(xmax),w-100,h-12);
 for(const s of series){c.strokeStyle=s.color;c.lineWidth=2;c.beginPath();s.points.forEach(([x,y],i)=>{const px=p+(w-p-10)*(x-xmin)/(xmax-xmin||1),py=h-p-(h-p-10)*(y-ymin)/(ymax-ymin||1);if(i)c.lineTo(px,py);else c.moveTo(px,py)});c.stroke()}
}
function execute(kind){
 result=null;$('physicsExport').disabled=true;$('physicsSummary').textContent='';const c=$('physicsPlot').getContext('2d');if(c)c.clearRect(0,0,800,320);
 try{
 if(kind==='ode'){
 result=E.oscillator(Number($('physOmega').value),Number($('physDamping').value),Number($('physDuration').value),Number($('physSteps').value));
 $('physicsSummary').textContent='RK4 · maximum step-halving position difference: '+fmt(result.maxPositionStepHalvingDifference)+' m · estimated coarse error (asymptotic): '+fmt(result.estimatedCoarsePositionError)+' m · final relative energy change: '+fmt(result.finalRelativeEnergyChange)+' (physical dissipation if damping > 0).';
 plot([{points:result.rows,color:'#64e0f5'}]);
 }else{
 result=E.forecast(E.parseSeries($('physSeries').value),Number($('physHorizon').value));
 $('physicsSummary').textContent='Chronological holdout: '+result.trainCount+' training / '+result.testCount+' testing. '+result.models.map(m=>m.method+': MAE '+fmt(m.mae)+', RMSE '+fmt(m.rmse)+', bias '+fmt(m.bias)).join(' | ');
 const colors=['#ffd18e','#b99cff','#78e1a7'];plot([{points:result.rows,color:'#64e0f5'},...result.models.map((m,i)=>({points:result.futureTimes.map((t,j)=>[t,m.future[j]]),color:colors[i]}))]);
 }
 $('physicsExport').disabled=false;
 }catch(e){result=null;$('physicsSummary').textContent=e.message}
}
$('physSample').addEventListener('click',()=>{$('physSeries').value='time,value\n'+Array.from({length:120},(_,i)=>i+','+(Math.cos(i*.14)*Math.exp(-i*.003)).toFixed(9)).join('\n');$('physicsSummary').textContent='Loaded a synthetic damped cosine; not observational data.'});
$('physRunODE').addEventListener('click',()=>execute('ode'));
$('physRunForecast').addEventListener('click',()=>execute('forecast'));
$('physicsExport').addEventListener('click',()=>{if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='cosmos-computational-experiment.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
})();
