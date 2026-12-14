# COSMOS computational physics runner

The website's deterministic experiments need no Python, account, paid API or model download. This optional runner executes independently on a student's workstation or a notebook runtime. It is not connected to a hosted inference endpoint.

```sh
python -m pip install numpy scipy
python research/physics_runner.py observations.csv --horizon 12
# Optional real foundation model (CPU or CUDA; download required)
python -m pip install "transformers==5.20.2" torch
python research/physics_runner.py observations.csv --horizon 12 --timesfm --device cpu
```

CSV format: header time,value, then 30–5000 equally spaced numerical pairs. Units must be documented by the researcher. Do not interpolate irregular samples without documenting the procedure. The default model revision is a pinned public checkpoint; if it is inaccessible, verify the correct revision and explicitly set --revision. Model failures raise errors rather than silently replacing forecasts. Free notebook resources are quota-limited and not guaranteed.

Compare JSON MAE, RMSE and signed bias on the same held-out observations. A single fixed holdout is a teaching baseline; use rolling-origin testing, additional datasets, uncertainty calibration and pretraining contamination assessment for research. The optional model is Google TimesFM 2.5, Apache 2.0 weights, via the Transformers implementation. See https://github.com/google-research/timesfm and https://huggingface.co/google/timesfm-2.5-200m-transformers for license and attribution. The script records the input hash, model revision and package versions. It does not claim AI forecasts obey physical laws.

The exported independent SciPy DOP853 trajectory is for comparison with the browser default RK4 oscillator. Both solve the same equation and initial conditions. The runner is a source-level integration; model weights and full numerical validation must be tested in a suitable runtime before claiming operational TimesFM results.
