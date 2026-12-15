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

// Dimensionless stationary Schrodinger Hamiltonian: -1/2 d²/dx² + V(x).
function quantumSpectrum(kind,L,n,k){
 if(!['box','harmonic'].includes(kind)||!Number.isFinite(L)||L<.5||L>20||!Number.isInteger(n)||n<40||n>1000||!Number.isInteger(k)||k<1||k>8)throw Error('Select a valid potential, half-width 0.5–20, 40–1000 interior points and 1–8 levels.');
 function solve(N){
  const dx=2*L/(N+1),off=-.5/(dx*dx),diag=Array.from({length:N},(_,i)=>1/(dx*dx)+(kind==='harmonic'?.5*(-L+(i+1)*dx)**2:0));
  let lower=Math.min(...diag)-2*Math.abs(off)-1,upper=Math.max(...diag)+2*Math.abs(off)+1;
  function count(e){let p=diag[0]-e,c=0;const tiny=1e-12*Math.max(1,Math.abs(off));if(Math.abs(p)<tiny)p=-tiny;if(p<0)c++;for(let i=1;i<N;i++){p=diag[i]-e-off*off/p;if(Math.abs(p)<tiny)p=-tiny;if(p<0)c++;}return c}
  const energies=Array.from({length:k},(_,j)=>{let a=lower,b=upper;for(let i=0;i<65;i++){const m=(a+b)/2;if(count(m)<=j)a=m;else b=m}return(a+b)/2});
  return {dx,energies};
 }
 const coarse=solve(n),fine=solve(2*n+1);
 const levels=coarse.energies.map((energy,i)=>{const reference=kind==='box'?(i+1)**2*Math.PI**2/(8*L*L):i+.5;return {level:i,energy,fineEnergy:fine.energies[i],reference,absoluteReferenceError:Math.abs(fine.energies[i]-reference),gridDifference:Math.abs(energy-fine.energies[i])}});
 return {version:'1.1.0',experiment:'stationary quantum spectrum',method:'central finite differences; Sturm count and eigenvalue bisection',units:'dimensionless hbar=m=1; oscillator omega=1',boundary:'Dirichlet at ±L',parameters:{kind,L,n,k},coarseSpacing:coarse.dx,fineSpacing:fine.dx,referenceNote:kind==='harmonic'?'Reference is the infinite-domain harmonic oscillator; finite-domain truncation also affects error.':'Reference is the exact continuum infinite well of width 2L.',levels};
}
function spectralAnalysis(rows,windowKind){
 if(!Array.isArray(rows)||rows.length<30||rows.length>5000||!['hann','rectangular'].includes(windowKind))throw Error('Use 30–5000 samples and a valid window.');
 const n=rows.length,dt=rows[1][0]-rows[0][0];
 if(!(dt>0)||!rows.every((r,i)=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&Math.abs(r[1])<=1e100&&(i===0||Math.abs((r[0]-rows[i-1][0])-dt)<=1e-6*dt)))throw Error('Equally spaced, finite observations required.');
 const mu=mean(rows.map(r=>r[1])),win=rows.map((_,i)=>windowKind==='hann'?.5-.5*Math.cos(2*Math.PI*i/(n-1)):1),sumW=win.reduce((a,b)=>a+b,0),y=rows.map((r,i)=>(r[1]-mu)*win[i]);
 const bins=[];for(let k=0;k<=Math.floor(n/2);k++){let re=0,im=0;for(let i=0;i<n;i++){const a=2*Math.PI*k*i/n;re+=y[i]*Math.cos(a);im-=y[i]*Math.sin(a)}const factor=k===0||(n%2===0&&k===n/2)?1:2;bins.push([k/(n*dt),factor*Math.hypot(re,im)/sumW]);}
 if(!bins.every(r=>r.every(Number.isFinite)))throw Error('Nonfinite spectrum; rescale input.');
 const peak=bins.slice(1).reduce((a,b)=>b[1]>a[1]?b:a);
 return {version:'1.1.0',experiment:'spectral analysis',method:'direct one-sided DFT amplitude, mean removed and coherent-gain corrected',window:windowKind,samples:n,sampleSpacing:dt,frequencyResolution:1/(n*dt),nyquist:1/(2*dt),removedMean:mu,peakFrequency:peak[1]>0?peak[0]:null,peakAmplitude:peak[1],columns:['frequency_per_time_unit','amplitude_in_input_units'],bins,rows};
}

const api={rk4,oscillator,parseSeries,forecast,quantumSpectrum,spectralAnalysis};if(typeof module==='object'&&module.exports)module.exports=api;else root.CosmosPhysics=api;
})(typeof globalThis==='object'?globalThis:this);
