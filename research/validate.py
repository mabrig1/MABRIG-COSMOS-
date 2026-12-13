"""Independent SciPy comparison with JS RK4 solver and block covariance likelihood."""
import json, subprocess, pathlib
import numpy as np
from scipy.integrate import solve_ivp, quad
from scipy.optimize import minimize
HERE=pathlib.Path(__file__).parent
js=json.loads(subprocess.check_output(['node','-e', '''const e=require('./engine.js');const p={h0:67.4,om:.315,w:-1,rd:147.1};console.log(JSON.stringify({rows:e.rows,diag:e.diag,off:e.off,base:e.experiment(p,0,2,.025),alt:e.experiment(p,.2,2,.025),negative:e.experiment(p,-.2,2,.025),convergence:e.growth(p,.2,2,3200).at(-1)}));'''],cwd=HERE))
z=np.array([x['z'] for x in js['alt']['grid']]); x=-np.log1p(z)
C=np.diag(js['diag'])
for i,v in enumerate(js['off']): C[1+2*i,2+2*i]=C[2+2*i,1+2*i]=v
np.linalg.cholesky(C)
def E(z,om=.315,w=-1): return np.sqrt(om*(1+z)**3+(1-om)*(1+z)**(3*(1+w)))
def solve(eps):
 def f(t,y):
  a=np.exp(t); m=.315*a**-3/E(1/a-1)**2
  return [y[1],-(2-1.5*m)*y[1]+1.5*m*(1+eps*a*a)*y[0]]
 return solve_ivp(f,[np.log(.01),0],[.01,.01],rtol=1e-11,atol=1e-13,dense_output=True)
b=solve(0); a=solve(.2); norm=.81/b.y[0,-1]; err=max(abs(a.sol(x)[1]*norm-np.array([q['alt'] for q in js['alt']['grid']]))); assert err<2e-6
assert all(q['score']==0 for q in js['base']['grid'])
assert js['alt']['chi']==js['negative']['chi']==js['base']['chi']
assert all(q['alt']>q['base'] for q in js['alt']['grid'])
assert all(q['alt']<q['base'] for q in js['negative']['grid'])
assert np.max(np.abs(np.array(js['convergence'][1:])-a.y[:,-1]))<1e-8
def chi(theta):
 h0,om=theta; v=[]
 for z,y,k in js['rows']:
  dm=299792.458/h0*quad(lambda zz:1/E(zz,om),0,z,epsabs=1e-11)[0]; dh=299792.458/(h0*E(z,om)); dv=(z*dm**2*dh)**(1/3)
  v.append({'DM':dm,'DH':dh,'DV':dv}[k]/147.1-y)
 return float(np.array(v)@np.linalg.solve(C,v))
assert abs(chi((67.4,.315))-js['alt']['chi'])<1e-6
fit=minimize(chi,[67.4,.315],bounds=[(55,85),(.2,.45)],method='L-BFGS-B'); assert fit.success
out={'status':'PASS','checks':['covariance positive definite','zero-modification null','identical BAO chi-square','positive/negative injection direction','RK4 convergence','independent SciPy growth agreement','independent full matrix BAO agreement'],'max_growth_absolute_error':float(err),'fiducial_bao_chi2':js['alt']['chi'],'independent_bao_fit_fixed_w_rd':{'H0':float(fit.x[0]),'Omega_m':float(fit.x[1]),'chi2':float(fit.fun)},'default_toy_best':js['alt']['best'],'limitations':'Numerical verification only; no growth observations, no statistical discovery claim.'}
print(json.dumps(out,indent=2)); (HERE/'validation.json').write_text(json.dumps(out,indent=2)+'\n')
