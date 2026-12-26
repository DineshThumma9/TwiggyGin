# Evaluation Reports Index

Canonical reports referenced by the root [`README.md`](../../README.md):

| File | Description |
| --- | --- |
| `sarvam_lakera_full40.json` | Latest 40-intent end-to-end eval (`sarvam` + `lakera`, per-role token/cost/latency breakdown) |
| `deepeval_sarvam_lakera_full40.json` | DeepEval deterministic scoring of `sarvam_lakera_full40.json` |
| `llm_judge_sarvam_lakera_full40.json` | 40-case LLM-as-a-Judge scoring (`nvidia/nemotron-3.5-lightning-30b-a3b`) of `sarvam_lakera_full40.json` |
| `nvidia_limit8_full40.json` | Comparison 40-intent run (`nvidia`) |
| `deepeval_nvidia_full40.json` | DeepEval deterministic scoring of `nvidia_limit8_full40.json` |
| `deterministic_report.json` | Earlier baseline 40-intent run |
| `deepeval_report.json` | DeepEval deterministic scoring of `deterministic_report.json` |
| `mcp_direct_report.json` | 5/5 LLM-free MCP server contract & guardrail trap checks |
| `security_136_lakera.json` | 136-case prompt-injection benchmark — **Lakera Guard v2 (prod detector)** |
| `security_136_onnx_tev.json` | 136-case prompt-injection benchmark — Local INT8 ONNX |
| `security_136_piguard.json` | 136-case prompt-injection benchmark — PiGuard |
| `archive/` | Earlier 5-intent scratch/comparison snapshots (`*_first5.json`) |
