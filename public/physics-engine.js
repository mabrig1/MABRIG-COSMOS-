'use strict';
(function(root){
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function rk4(w,z,duration,n){
 if(!Number.isFinite(w)||w<.01||w>100||!Number.isFinite(z)||z<0||z>5||!Number.isFinite(duration)||duration<=0||duration>1000||!Number.isInteger(n)||n<20||n>10000||duration/n*w*Math.max(1,2*z)>.2)throw Error('Use 20–10000 steps and step × frequency × max(1,2 damping) ≤ 0.2; reduce duration or increase steps.');
 const dt=duration/n, acc=(x,v)=>-w*w*x-2*z*w*v;
 let x=1,v=0; const rows=[[0,x,v,.5*w*w]];
 for(let i=1;i<=n;i++){
  const a=acc(x,v), b=acc(x+dt*v/2,v+dt*a/2), c=acc(x+dt*(v+dt*a/2)/2,v+dt*b/2), d=acc(x+dt*(v+dt*b/2),v+dt*c);
  x+=dt*(v+2*(v+dt*a/2)+2*(v+dt*b/2)+(v+dt*c))/6;
  v+=dt*(a+2*b+2*c+d)/6;
  rows.push([i*dt,x,v,.5*(v*v+w*w*x*x)]);
 }
 return rows;
}
function oscillator(w,z,duration,n){
 if(!Number.isInteger(n)||n>5000)throw Error('Use at most 5000 coarse steps for the step-halving check.');
 const rows=rk4(w,z,duration,n);
 const fine=rk4(w,z,duration,n*2);let delta=0;
 for(let i=0;i<=n;i++)delta=Math.max(delta,Math.abs(rows[i][1]-fine[2*i][1]));
 const e0=rows[0][3];let maxRelativeEnergyChange=0;
 for(const row of rows)maxRelativeEnergyChange=Math.max(maxRelativeEnergyChange,Math.abs(row[3]-e0)/e0);
 return {version:'1.0.0',model:'unit-mass damped harmonic oscillator',method:'fixed-step RK4',parameters:{w,z,duration,n,x0:1,v0:0},columns:['time_s','position_m','velocity_m_s','energy_J'],rows,maxPositionStepHalvingDifference:delta,estimatedCoarsePositionError:delta*16/15,maxRelativeEnergyChange,finalRelativeEnergyChange:(rows.at(-1)[3]-e0)/e0};
}
function parseSeries(raw){
 if(typeof raw!=='string'||raw.length>300000)throw Error('Input limit: 300 KB.');
 const lines=raw.trim().split(/\r?\n/).filter(s=>s.trim());if(/^(time|t),\s*(value|y)$/i.test(lines[0]?.trim()||''))lines.shift();
 if(lines.length<30||lines.length>5000)throw Error('Provide 30–5000 time,value rows.');
 const rows=lines.map((line,i)=>{const p=line.split(',').map(s=>s.trim());if(p.length!==2||p.some(s=>!s||!Number.isFinite(Number(s))||Math.abs(Number(s))>1e100))throw Error('Invalid row '+(i+1));return p.map(Number)});
 const dt=rows[1][0]-rows[0][0];if(!(dt>0))throw Error('Time must increase.');
 for(let i=1;i<rows.length;i++)if(Math.abs((rows[i][0]-rows[i-1][0])-dt)>1e-6*dt)throw Error('Equally spaced times required. Resampling must be documented separately.');
 return rows;
}
function predict(train,horizon,method){
 const last=train.at(-1), slope=(last-train[0])/(train.length-1);let a=0,b=0;
 if(method==='ar1'){const x=train.slice(0,-1),y=train.slice(1),mx=mean(x),my=mean(y),den=x.reduce((s,v)=>s+(v-mx)**2,0);a=den>0?x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/den:0;b=my-a*mx;}
 let prev=last;return Array.from({length:horizon},(_,i)=>{prev=method==='naive'?last:method==='drift'?last+(i+1)*slope:b+a*prev;return prev});
}
function forecast(rows,h){
 if(!Number.isInteger(h)||h<1||h>Math.min(100,Math.floor(rows.length/3)))throw Error('Horizon must be 1–100 and at most one third of observations.');
 const values=rows.map(r=>r[1]), train=values.slice(0,-h), test=values.slice(-h),dt=rows[1][0]-rows[0][0];
 const models=['naive','drift','ar1'].map(method=>{const predictions=predict(train,h,method),future=predict(values,h,method),errors=predictions.map((v,i)=>v-test[i]);if(![...predictions,...future,...errors,...errors.map(x=>x*x)].every(Number.isFinite))throw Error('Unstable forecast; rescale data or shorten horizon.');return {method,mae:mean(errors.map(Math.abs)),rmse:Math.sqrt(mean(errors.map(x=>x*x))),bias:mean(errors),predictions,future}});
 return {version:'1.0.0',method:'fixed chronological holdout; recursive multi-step predictions',horizon:h,trainCount:train.length,testCount:h,rows,futureTimes:Array.from({length:h},(_,i)=>rows.at(-1)[0]+dt*(i+1)),models};
}
const api={rk4,oscillator,parseSeries,forecast};if(typeof module==='object'&&module.exports)module.exports=api;else root.CosmosPhysics=api;
})(typeof globalThis==='object'?globalThis:this);
