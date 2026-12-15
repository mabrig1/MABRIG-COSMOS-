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

let quantumResult=null,spectralResult=null;
function download(data,name){if(!data)return;const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('quantumKind').addEventListener('change',()=>{$('quantumWidth').value=$('quantumKind').value==='harmonic'?8:1;$('quantumGrid').value=$('quantumKind').value==='harmonic'?400:200});
$('quantumRun').addEventListener('click',()=>{quantumResult=null;$('quantumRows').replaceChildren();$('quantumExport').disabled=true;try{quantumResult=E.quantumSpectrum($('quantumKind').value,Number($('quantumWidth').value),Number($('quantumGrid').value),Number($('quantumLevels').value));for(const level of quantumResult.levels){const tr=document.createElement('tr');for(const v of [level.level,fmt(level.energy),fmt(level.fineEnergy),fmt(level.reference),fmt(level.absoluteReferenceError),fmt(level.gridDifference)]){const td=document.createElement('td');td.textContent=String(v);tr.append(td)}$('quantumRows').append(tr)}$('quantumStatus').textContent='Grid spacing '+fmt(quantumResult.coarseSpacing)+' → '+fmt(quantumResult.fineSpacing)+'. '+quantumResult.referenceNote;$('quantumExport').disabled=false}catch(e){quantumResult=null;$('quantumStatus').textContent=e.message}});
$('quantumExport').addEventListener('click',()=>download(quantumResult,'cosmos-quantum-spectrum.json'));
$('spectralSample').addEventListener('click',()=>{$('spectralSeries').value='time,value\n'+Array.from({length:256},(_,i)=>i/64+','+(3*Math.sin(2*Math.PI*8*i/64)+5).toFixed(12)).join('\n');$('spectralStatus').textContent='Synthetic signal: 8 Hz sinusoid, amplitude 3, DC offset 5, sampling 64 Hz.'});
$('spectralRun').addEventListener('click',()=>{spectralResult=null;$('spectralExport').disabled=true;const canvas=$('spectralPlot'),c=canvas.getContext('2d');if(c)c.clearRect(0,0,canvas.width,canvas.height);try{spectralResult=E.spectralAnalysis(E.parseSeries($('spectralSeries').value),$('spectralWindow').value);const r=spectralResult;$('spectralStatus').textContent='Peak frequency: '+(r.peakFrequency===null?'no nonzero component':fmt(r.peakFrequency))+' per time unit; amplitude '+fmt(r.peakAmplitude)+'; bin spacing '+fmt(r.frequencyResolution)+'; Nyquist '+fmt(r.nyquist)+'.';if(c){const w=canvas.width,h=canvas.height,p=40,top=Math.max(...r.bins.map(b=>b[1]))||1;c.strokeStyle='#8191ad';c.beginPath();c.moveTo(p,10);c.lineTo(p,h-p);c.lineTo(w-10,h-p);c.stroke();c.fillStyle='#c5d6ed';c.font='12px system-ui';c.fillText(fmt(top),p+4,18);c.fillText('0',p,h-12);c.fillText(fmt(r.nyquist),w-100,h-12);c.strokeStyle='#64e0f5';c.beginPath();for(const [f,a] of r.bins){const x=p+(w-p-10)*f/r.nyquist,y=h-p-(h-p-10)*a/top;c.moveTo(x,h-p);c.lineTo(x,y)}c.stroke()}$('spectralExport').disabled=false}catch(e){spectralResult=null;$('spectralStatus').textContent=e.message}});
$('spectralExport').addEventListener('click',()=>download(spectralResult,'cosmos-frequency-spectrum.json'));
})();
