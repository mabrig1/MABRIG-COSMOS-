"""Compare TimesFM 2.5 with deterministic baselines on a chronological holdout."""
import argparse, csv, hashlib, json, platform
from pathlib import Path
import numpy as np
import scipy
from scipy.integrate import solve_ivp
from scipy.stats import linregress

def baseline(y,h,kind):
    if kind=="naive": return np.repeat(y[-1],h)
    if kind=="drift": return y[-1]+np.arange(1,h+1)*(y[-1]-y[0])/(len(y)-1)
    if np.ptp(y[:-1])==0: return np.repeat(np.mean(y[1:]),h)
    fit=linregress(y[:-1],y[1:])
    out=[]; last=y[-1]
    for _ in range(h):
        last=fit.intercept+fit.slope*last; out.append(last)
    return np.asarray(out)

def score(pred,test):
    err=np.asarray(pred)-test
    if not np.isfinite(err).all(): raise ValueError("Nonfinite prediction")
    return dict(mae=float(np.mean(abs(err))),rmse=float(np.sqrt(np.mean(err**2))),bias=float(np.mean(err)))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("csv",type=Path); p.add_argument("--horizon",type=int,default=12)
    p.add_argument("--timesfm",action="store_true"); p.add_argument("--device",choices=["cpu","cuda"],default="cpu")
    p.add_argument("--revision",default="bb292705198ee472945af609d466aff69a7e72e8")
    p.add_argument("--output",type=Path,default=Path("physics-benchmark.json"))
    a=p.parse_args()
    raw=a.csv.read_bytes()
    if len(raw)>2_000_000: raise ValueError("CSV exceeds 2 MB")
    rows=list(csv.reader(raw.decode("utf-8-sig").splitlines()))
    if rows and [x.strip().lower() for x in rows[0]]==["time","value"]: rows=rows[1:]
    data=np.asarray([[float(v) for v in r] for r in rows if r],dtype=float)
    if data.ndim!=2 or data.shape[1]!=2 or not 30<=len(data)<=5000 or not np.isfinite(data).all(): raise ValueError("Provide 30–5000 finite time,value rows")
    dt=np.diff(data[:,0])
    if dt[0]<=0 or not np.allclose(dt,dt[0],rtol=1e-6,atol=0): raise ValueError("Equally spaced increasing times required")
    h=a.horizon
    if not 1<=h<=min(100,len(data)//3): raise ValueError("Invalid horizon")
    y=data[:,1]; train,test=y[:-h],y[-h:]
    models={}
    for name in ["naive","drift","ar1"]:
        pred=baseline(train,h,name); future=baseline(y,h,name)
        models[name]={**score(pred,test),"holdout_predictions":pred.tolist(),"future":future.tolist()}
    provenance={"python":platform.python_version(),"numpy":np.__version__,"scipy":scipy.__version__,"sha256":hashlib.sha256(raw).hexdigest()}
    if a.timesfm:
        import torch, transformers
        from transformers import TimesFm2_5ModelForPrediction
        model_id="google/timesfm-2.5-200m-transformers"
        model=TimesFm2_5ModelForPrediction.from_pretrained(model_id,revision=a.revision).to(a.device).eval()
        def run(context):
            with torch.inference_mode():
                out=model(past_values=[torch.tensor(context,dtype=torch.float32,device=a.device)],forecast_context_len=min(4096,len(context)),truncate_negative=False,return_dict=True)
            pred=out.mean_predictions[0,:h].detach().cpu().numpy().astype(float)
            if pred.shape!=(h,) or not np.isfinite(pred).all(): raise ValueError("Invalid TimesFM output")
            return pred
        pred,future=run(train),run(y)
        models["timesfm_2_5"]={**score(pred,test),"holdout_predictions":pred.tolist(),"future":future.tolist()}
        provenance.update(model_id=model_id,model_revision=a.revision,device=a.device,torch=torch.__version__,transformers=transformers.__version__)
    # Independent numerical reference for the browser's default RK4 experiment.
    t=np.linspace(0,20,401)
    ode=solve_ivp(lambda t,y:[y[1],-4*y[0]-.2*y[1]],(0,20),[1,0],t_eval=t,rtol=1e-11,atol=1e-13,method="DOP853")
    if not ode.success: raise RuntimeError(ode.message)
    result=dict(protocol="fixed chronological holdout; future forecast refitted on all data",provenance=provenance,train_count=len(train),test_count=h,holdout_actual=test.tolist(),future_times=(data[-1,0]+dt[0]*np.arange(1,h+1)).tolist(),models=models,scipy_ode_reference={"method":"DOP853","omega":2,"damping":.05,"time":t.tolist(),"position":ode.y[0].tolist(),"velocity":ode.y[1].tolist()})
    a.output.write_text(json.dumps(result,indent=2,allow_nan=False)+"\n")
    print("Wrote",a.output)

if __name__=="__main__": main()
