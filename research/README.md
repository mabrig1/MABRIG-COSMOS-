# Experiment COSMOS-001
Flat constant-w late-time background and phenomenological effective gravity mu(a)=1+epsilon*a^s. Models have exactly the same expansion by construction, but different linear growth. The full DESI DR2 BAO covariance is applied through its independent blocks. Initial growth at a=.01; common early amplitude, standard reference sigma8=.81 today. Illustrative separation score assumes constant independent measurement error and is not a detection significance. No real growth data fitted, no complete relativistic theory, no new law claimed.

Data provenance: DESI DR2 all-tracer mean and covariance retrieved 2026-12-13 and transcribed into engine.js, preserving order:
- https://raw.githubusercontent.com/CobayaSampler/bao_data/master/desi_bao_dr2/desi_gaussian_bao_ALL_GCcomb_mean.txt
- https://raw.githubusercontent.com/CobayaSampler/bao_data/master/desi_bao_dr2/desi_gaussian_bao_ALL_GCcomb_cov.txt
- https://arxiv.org/abs/2503.14738

Run python validate.py with NumPy, SciPy and Node. Future: real growth likelihoods, blinded tests, CLASS/CAMB and PySR, nuisance parameters, experiment design with covariance and information gain. Novelty requires systematic comparison. Fixed sound horizon illustrative; BAO alone does not independently determine H0 and r_d.
