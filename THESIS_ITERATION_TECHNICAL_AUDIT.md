# THESIS ITERATION TECHNICAL AUDIT: RECONSTRUCTION OF V1, V2, AND V3

**Thesis Title:** *Development and Evaluation of an AI Agent for Commercial Law I Text-Based Responses among FSUU College of Law Students Using Lexical and Semantic Analysis*  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Domain:** Commercial Law I — Philippine Partnership Law (Republic Act No. 386, Civil Code Arts. 1767–1867)  
**Audit Date:** December 2, 2026  
**Audit Mode:** Strictly Read-Only Forensic Reconstruction (Zero source-code, prompt, rubric, configuration, or database modifications; zero new AI evaluations executed)  
**Approved Agreement Metric:** Quadratic Weighted Cohen's Kappa (QWK) exclusively, alongside descriptive statistics (Mean, Sample SD, Median, Min, Max, Sum)

---

## 1. Executive Overview

This technical audit reconstructs, exclusively from verifiable historical project artifacts, what actually occurred across the three official evaluation iterations (**V1**, **V2**, and **V3**) of the **Lexify** AI legal essay evaluation prototype.

Across all three official iterations, the same **105 written student responses** (7 anonymized law students, `Student-01` through `Student-07` $\times$ 15 `TEST_1` Philippine Partnership Law hypotheticals, `TEST1-Q01` through `TEST1-Q15`) were evaluated by three locally hosted open-weight Large Language Models via Ollama:

1. **Meta Llama 3.2 3B** (`MODEL_A`, `llama3.2:3b`)
2. **Microsoft Phi-4-mini 3.8B** (`MODEL_B`, `phi4-mini:3.8b`)
3. **Google Gemma 2 2B** (`MODEL_C`, `gemma2:2b`)

This produced **315 active official AI evaluations per iteration** (**945 official AI evaluations** total across V1–V3), benchmarked against **105 independent double-blind Attorney evaluations** scored on the identical 5-point decimal ARAC rubric (**Form** `0.75` [15%], **Answer** `0.75` [15%], **Rule** `1.50` [30%], **Application** `1.50` [30%], **Conclusion** `0.50` [10%]; Total = `5.00` per question, `75.00` per 15-question exam, `525.00` across 105 responses).

### Key Forensic Findings

1. **No Weight Retraining — Pipeline & Rubric Refinements Only:** All V1 $\to$ V2 and V2 $\to$ V3 changes were applied symmetrically to the shared TypeScript evaluation pipeline, prompt architecture, and database rubrics—never by fine-tuning model weights and never via model-specific branching (`if (modelSlot === ...)`).
2. **Unreported V1 $\to$ V2 Inference Parameter Shift Identified:** Although V2 documentation emphasizes shared hyperparameter parity across models, forensic inspection of `evaluations.modelConfigSnapshot` and `scripts/execute-official-test1-retest.ts` reveals that Official V1 (`V1.0_RETEST`) ran at **`temperature = 0.10, topP = 0.90`**, whereas Official V2 and Official V3 ran at **`temperature = 0.20, topP = 0.95`** (loaded from `model_config_settings`).
3. **Critical V2 Pre-Freeze vs. Final-Freeze Distinction:** During intermediate synthetic testing prior to V2 freeze (`checkpoints/v2_prefreeze_checkpoint_20261121_2255/`), a temporary server-side `0.75` partial-credit cap was tested. Prior to the Official V2 Freeze (`checkpoints/v2_final_research_freeze_20261122_reconciled/`), that cap was **explicitly removed** to preserve empirical research integrity. Simultaneously, a residual V2 defect remained: `attorney-arac-v2-official` in SQLite still contained the V1 banded `detailedInstructions` (including `"Contradictory rules capped at 0.25 max"`), which V2 continued injecting into Pass 2 prompts via `${rubricDescription}`.
4. **Non-Linear Empirical Progression (V1 $\to$ V2 Dip, V2 $\to$ V3 Recovery):**
   - **Attorney Benchmark ($N = 105$):** Mean = `4.3898`, SD = `0.5506` (Sum = `460.93 / 525`).
   - **V1 $\to$ V2:** Removing rigid V1 caps and evidence zeroing eliminated V1 false-zero anomalies (`44` `EVIDENCE_GROUNDING_FAILURE` flags in V1 $\to$ `0` in V2), raising mean scores closer to the attorney benchmark, **but** severe score clustering (`77/105` Llama evaluations at `4.45`; `65/105` Phi at `5.00`; `103/105` Gemma at `3.50`) coincided with **decreased QWK** for Llama (`0.1042` $\to$ `0.0438`, $\Delta = -0.0604$) and Gemma (`0.0470` $\to$ `0.0037`, $\Delta = -0.0433$) and virtually unchanged QWK for Phi (`0.1317` $\to$ `0.1330`, $\Delta = +0.0013$).
   - **V2 $\to$ V3:** Rewriting the database rubric (`attorney-arac-v3-official`), reordering Pass 2 context for proximity optimization, removing `${rubricDescription}` banded text, adding explicit `1.50 (NOT 0.75!)` scale clarity, and introducing the **Reason-First Chain-of-Thought** JSON schema (`legalAssessment` + `criterionReasoning` before scores) coincided with **QWK increases across all three models**:
     - **Llama 3.2 3B:** `0.0438` $\to$ **`0.3820`** ($\Delta = +0.3382$; Net V1 $\to$ V3: $+0.2778$; Fair agreement)
     - **Phi-4-mini 3.8B:** `0.1330` $\to$ **`0.3143`** ($\Delta = +0.1813$; Net V1 $\to$ V3: $+0.1826$; Fair agreement)
     - **Gemma 2 2B:** `0.0037` $\to$ **`0.1975`** ($\Delta = +0.1938$; Net V1 $\to$ V3: $+0.1505$; Slight agreement)
5. **Documentation Discrepancy Detected in Earlier Export Report:** While the official QWK figures in `exports/LEXIFY_APPROVED_METHODOLOGY_STATISTICAL_ANALYSIS_REPORT.md` match `prisma/dev.db` exactly (`0.3820`, `0.3143`, `0.1975`), the hand-transcribed V3 contingency tables in Section 4 of that earlier report contained miscounted cell frequencies. Section 11 of this audit reports the **exact database-verified contingency matrices**.

---

## 2. Evidence Sources and Reliability

### 2.1 Epistemic Status Classification

Every technical claim in this audit is classified under one of five strict evidence tags:

| Evidence Tag | Definition |
| :--- | :--- |
| **`VERIFIED_CODE_CHECKPOINT`** | Directly confirmed by SHA-256 checksummed source files preserved in `checkpoints/` and/or Git history. |
| **`VERIFIED_DB_RECORD`** | Directly retrieved in read-only mode (`file:prisma/dev.db?mode=ro`) from SQLite tables (`evaluations`, `expert_evaluations`, `agent_versions`, `rubrics`, `rubric_criteria`, `model_config_settings`, `audit_logs`). |
| **`VERIFIED_EXECUTION_LOG`** | Directly confirmed in preserved run summaries and execution audit logs (`exports/v2/`, `exports/v3/`, `reports/`). |
| **`PLANNED_OR_INTERMEDIATE`** | Documented in planning or pre-freeze development reports (`.planning/`) but superseded or altered before official execution. |
| **`NOT_VERIFIED`** | Absent from source code, database snapshots, manifests, and logs; explicitly reported as unrecovered rather than assumed. |

### 2.2 Inventory of Primary Historical Artifacts

| Artifact / Source | Path | Reliability | What It Reliably Establishes |
| :--- | :--- | :---: | :--- |
| **SQLite Production Database** | `prisma/dev.db` (`PRAGMA integrity_check = ok`) | **Authoritative** | All 1,334 evaluation rows (945 active official V1–V3, 21 superseded V1 Q06, 315 legacy 100-pt V1, 45 V0 calibration, 8 demo), 105 `expert_evaluations`, per-row `modelConfigSnapshot`, `rubricSnapshot`, `criterionScores`, `reviewFlags`, `agent_versions`, `rubrics`, `rubric_criteria`, and `audit_logs`. |
| **V1 Pre-V2 Frozen Checkpoint** | `checkpoints/v1-pre-v2-development/` + `v1_preservation_manifest.json` | **Authoritative** | Exact SHA-256 frozen V1 source code (`ai-evaluator.service.ts`, `text-analysis.service.ts`, `scoring.ts`) and pre-V2 DB backup (`dev.db.bak_v2_start`). |
| **V2 Pre-Freeze Intermediate Checkpoint** | `checkpoints/v2_prefreeze_checkpoint_20261121_2255/` | **Historical (Intermediate)** | Proves the temporary `partialRuleCap = 0.75` experiment existed during pre-freeze testing and was **later removed** before official V2 execution. |
| **V2 Final Reconciled Freeze** | `checkpoints/v2_final_research_freeze_20261122_reconciled/` + `manifest.json` | **Authoritative** | Exact SHA-256 frozen V2 source code (`ai-evaluator.service.ts`, `text-analysis.service.ts`, `scoring.ts`, `execute-official-v2-evaluations.ts`) executed for the 315 Official V2 records. |
| **V3 Final Research Freeze** | `checkpoints/v3_final_research_freeze_20261124/` + `v3_freeze_manifest.json` | **Authoritative** | Exact SHA-256 frozen V3 source code (`ai-evaluator.service.ts`, `text-analysis.service.ts`, `scoring.ts`, `execute-official-v3-evaluations.ts`) executed for the 315 Official V3 records; matches current working tree byte-for-byte. |
| **Execution Scripts** | `scripts/execute-official-test1-retest.ts`, `scripts/retest-q6-erratum.ts`, frozen V2/V3 executors | **Authoritative** | Exact runtime inference parameters, rubric bindings, and `systemInstructions` passed into `AiEvaluatorService.evaluateAnswer()` in each iteration. |
| **Provider Implementation** | `src/providers/openai-compatible.provider.ts` (0 diff vs. Git HEAD `264075f`) | **Authoritative** | Exact HTTP JSON payload sent to Ollama (`http://localhost:11434/v1/chat/completions`), including `temperature`, `top_p`, `frequency_penalty`, `presence_penalty`, `max_tokens`, `response_format`, and omitted parameters (`top_k`, `seed`, `num_ctx`). |
| **Official Execution Logs & Summaries** | `exports/v2/official_v2_*`, `exports/v3/official_v3_*` | **Authoritative** | Run completion counts (315/315), timestamps, zero-defect integrity checks, and summary totals. |
| **V1 Mathematical Erratum** | `reports/ERRATUM-V1-MATHEMATICAL-RECONCILIATION.md` | **Authoritative** | Reconciles V1 per-student arithmetic and score frequency distributions against `prisma/dev.db`. |
| **Refinement & Preliminary Reports** | `.planning/v2-evidence/`, `.planning/v2-preliminary-live/`, `.planning/v3-preliminary-live/` | **Supporting (Cross-checked against code)** | Design rationales, REF-01 through REF-12 specifications, and 36-run synthetic test diagnostics. |
| **Git Repository History** | `.git` (HEAD `264075f`, Oct 17, 2026) | **Partial (Pre-Retest Only)** | Establishes Phases 1–4 platform build through Oct 17, 2026. **Crucial limitation:** V1 retest, V2 refinements, and V3 refinements (Nov 2026) were preserved via `checkpoints/` and `backups/` rather than new Git commits, so Git history alone does not contain V1.0_RETEST, V2, or V3 diffs. |
| **Offline Statistical Scripts & Reports** | `scratch/verify_all_stats.py`, `scratch/calculate-all-stats.ts`, `exports/LEXIFY_APPROVED_METHODOLOGY_STATISTICAL_ANALYSIS_REPORT.md` | **Verified with Caveat** | Confirms QWK rounding/weighting logic and exact QWK figures; earlier report still included ICC/Spearman (now removed from thesis methodology) and had miscounted Section 4 contingency tables (corrected in Section 11). |

### 2.3 Cryptographic File Lineage Across Iterations (SHA-256 Proof)

Direct SHA-256 verification across the three freeze manifests and the current working tree establishes which core modules actually changed between iterations:

| Source File | V1 Freeze (`v1-pre-v2-development`) | V2 Freeze (`v2_final_research_freeze_20261122_reconciled`) | V3 Freeze (`v3_final_research_freeze_20261124`) | Current Working Tree | Iteration Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `src/utils/scoring.ts` | `2015256a...439ff11` | `2015256a...439ff11` | `2015256a...439ff11` | `2015256a...439ff11` | **Unchanged across V1, V2, V3** |
| `src/services/text-analysis.service.ts` | `d4ef72eb...7406b7f` | `a6abef5a...80a1082` | `a6abef5a...80a1082` | `a6abef5a...80a1082` | **Modified V1 $\to$ V2 only; unchanged V2 $\to$ V3** |
| `src/services/ai-evaluator.service.ts` | `351f3943...bd7a1471` | `57d3417d...575f236b` | `494114f8...2b2b49eb` | `494114f8...2b2b49eb` | **Modified V1 $\to$ V2 and V2 $\to$ V3** |
| `src/providers/openai-compatible.provider.ts` | Git `264075f` (0 diff) | Git `264075f` (0 diff) | Git `264075f` (0 diff) | Git `264075f` (0 diff) | **Unchanged across V1, V2, V3** |

---

## 3. Development and Iteration Timeline

*Note: Timestamps are reconstructed from Git commits (`+08:00`), SQLite epoch timestamps (converted to UTC), freeze manifests, and quick-task summaries. Not all commits correspond to official research iterations.*

| Date (UTC / Local) | Milestone / Event | Category | Supporting Evidence |
| :--- | :--- | :--- | :--- |
| **2026-08-15 to 2026-08-21** | Core platform build (Phases 1–4): RBAC, question/rubric APIs, semantic evaluator, expert double-blind portal, surveys, exports, and adversarial/calibration test suites. | Platform Development | Git commits `ac3b7a2` through `750328a` |
| **2026-09-26 to 2026-10-17** | Multi-model Ollama integration, ARAC scoring module, V1/V2 agent consolidation (`V4` dev consolidated to official `V1`), and client error handling. | Platform Consolidation | Git commits `ded5b17` through `264075f`; `agent_versions` (`V1` created `2026-10-14 17:15:41 UTC`) |
| **2026-10-20** | **V0 Preliminary Calibration** (`n = 45`, 15 questions $\times$ 3 models) and creation of `V2` AgentVersion lineage shell (`2026-10-20 13:08:29 UTC`). | Preliminary Calibration | `evaluations` (`researchVersion='V0'`, `09:16–09:38 UTC`); `agent_versions` |
| **2026-11-01** | **Legacy 100-Point V1 Run** (`n = 315`, `datasetType='OFFICIAL_STUDENT_EVALUATION'`, `rubricId='default-criminal-law-rubric'`). Later superseded by the Attorney 5.00-point decimal ARAC retest. | Legacy Pre-Decimal Baseline | `evaluations` (`09:15–12:48 UTC`) |
| **2026-11-13 to 2026-11-14** | **Official V1 Baseline (`V1.0_RETEST`) Executed** (`n = 315` initial records across 7 students $\times$ 15 questions $\times$ 3 models under `attorney-arac-v1-official` 5.00-pt decimal scale). | **Official Iteration 1 (V1)** | `scripts/execute-official-test1-retest.ts`; `evaluations` (`2026-11-13 18:12 UTC` to `2026-11-14`) |
| **2026-11-14 to 2026-11-15** | **Attorney `TEST1-Q06` Erratum Integration & Re-Evaluation:** Added Civil Code Art. 1773 and attorney-approved Q06 model answer; re-evaluated 21 Q06 records (`7 students × 3 models`), linking `regradedFromEvaluationId` to isolate 21 superseded V1 rows while maintaining 315 active official V1 records. | Official V1 Erratum | `.planning/quick/integrate-attorney-q6-erratum-model-answer/SUMMARY.md`, `one-time-correction-q6-model-answer/SUMMARY.md`, `scripts/retest-q6-erratum.ts`, `evaluations` (`regrade=1`, `n=21`, `2026-11-14 17:32–17:41 UTC`) |
| **2026-11-20** | **V1 Preservation Checkpoint & Manifest:** Froze V1 source files and database backup prior to V2 development. | Checkpoint / Freeze | `checkpoints/v1-pre-v2-development/v1_preservation_manifest.json` (`19:08:45 UTC`) |
| **2026-11-21** | **V1 $\to$ V2 Refinement Implementation & Synthetic Live Testing:** Implemented REF-01 through REF-06; ran 36 live synthetic evaluations + 15 targeted retests (testing and then removing an experimental `0.75` pre-freeze cap); Go/No-Go audit passed; froze V2 reconciled checkpoint (`20:08:22 UTC`). | V2 Refinement & Freeze | `.planning/v2-evidence/`, `.planning/v2-preliminary-live/07_*`, `09_*`, `checkpoints/v2_final_research_freeze_20261122_reconciled/` |
| **2026-11-21** | **Official V2 Evaluation Executed** (`n = 315` evaluations, `20:21:46 UTC` to `23:41:56 UTC`; summary exported `23:43:37 UTC`). | **Official Iteration 2 (V2)** | `exports/v2/official_v2_execution_audit.log`, `official_v2_evaluation_summary.json`, `evaluations` (`researchVersion='V2'`) |
| **2026-11-22** | V1 mathematical documentation erratum issued; `AgentVersion V3` created (`18:02:43 UTC`); V3 Preliminary Run 1 (banded, `18:56:23 UTC`) executed on 36 isolated synthetic cases. | V2 Diagnosis & V3 Start | `reports/ERRATUM-V1-MATHEMATICAL-RECONCILIATION.md`, `agent_versions`, `.planning/v3-preliminary-live/03_preliminary_analysis.md` |
| **2026-11-23** | **V2 $\to$ V3 Refinements (REF-07 to REF-12):** Unbanded `attorney-arac-v3-official` rubric seeded; Run 2 (score-first unbanded), Run 3 (Reason-First pre-fix, `14:46:55 UTC`), and Run 4 (Reason-First + Proximity Context Optimization, `16:49:37 UTC`) completed; V3 Final Research Freeze created (`18:42:24 UTC`). | V3 Refinement & Freeze | `.planning/v3-preliminary-live/07_*`, `09_*`, `checkpoints/v3_final_research_freeze_20261124/v3_freeze_manifest.json` |
| **2026-11-23 to 2026-11-24** | **Official V3 Evaluation Executed** (`n = 315` evaluations, `2026-11-23 23:23:40 UTC` to `2026-11-24 02:23:49 UTC`; summary exported `02:25:19 UTC`). | **Official Iteration 3 (V3)** | `exports/v3/official_v3_execution_audit.log`, `official_v3_evaluation_summary.json`, `evaluations` (`researchVersion='V3'`) |
| **2026-11-28 to 2026-11-30** | Frontend cleanup (no evaluation logic changes); final three-iteration statistical analysis and workbook generation. | Post-V3 Analysis | `.planning/quick/20261128-*`, `scratch/verify_all_stats.py`, `exports/LEXIFY_FINAL_STATISTICAL_ANALYSIS_APPROVED_METHODOLOGY.xlsx` |

---

## 4. V1 Baseline Configuration

*Scope clarification:* In `prisma/dev.db`, two V1 datasets exist: (a) an earlier 100-point legacy run (`researchVersion='V1'`, Nov 1, 2026, `rubricId='default-criminal-law-rubric'`) and (b) the **Official Active V1 Baseline** (`researchVersion='V1.0_RETEST'`, `datasetType='OFFICIAL_STUDENT_RETEST'`, Nov 13–14, 2026, `rubricId='attorney-arac-v1-official'`, 315 active records after isolating 21 pre-erratum Q06 records). All three-iteration comparisons in the thesis use the **Official Active V1 Baseline (`V1.0_RETEST`)** on the 5.00-point decimal ARAC scale.

### 4.1 Complete V1 Parameter Matrix

| Parameter / Component | Verified Official V1 Value (`V1.0_RETEST`) | Evidence Status | Supporting Artifact / Exact Location |
| :--- | :--- | :---: | :--- |
| **Model A Identifier** | `llama3.2:3b` (Meta Llama 3.2 3B) | `VERIFIED_DB_RECORD` | `evaluations.modelConfigSnapshot`, `scripts/execute-official-test1-retest.ts:18-27` |
| **Model B Identifier** | `phi4-mini:3.8b` (Microsoft Phi-4-mini 3.8B) | `VERIFIED_DB_RECORD` | `evaluations.modelConfigSnapshot`, `scripts/execute-official-test1-retest.ts:28-37` |
| **Model C Identifier** | `gemma2:2b` (Google Gemma 2 2B) | `VERIFIED_DB_RECORD` | `evaluations.modelConfigSnapshot`, `scripts/execute-official-test1-retest.ts:38-47` |
| **Inference Runtime & Endpoint** | Ollama OpenAI-compatible API (`http://localhost:11434/v1/chat/completions`), timeout `180000` ms | `VERIFIED_CODE_CHECKPOINT` | `src/providers/openai-compatible.provider.ts:17-20, 63` |
| **Ollama Server Version & Weight Digest** | **Not verified** (note: earlier V0/legacy-V1 snapshots logged `"quantization": "Q4_K_M"`, but `V1.0_RETEST` snapshots did not log digest or Ollama binary version) | `NOT_VERIFIED` | `evaluations.modelConfigSnapshot` |
| **Temperature (Pass 1, Repair, Pass 2)** | **`0.1`** (hardcoded in retest & Q06 erratum scripts, overriding DB default `0.2`) | `VERIFIED_DB_RECORD` | `evaluations.modelConfigSnapshot`, `scripts/execute-official-test1-retest.ts:24,34,44`, `scripts/retest-q6-erratum.ts:27,37,47` |
| **Temperature (Pass 2 Anomaly Retry)** | `0.0` (only if refusal/echo anomaly triggered) | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts:1103` |
| **Top-p (`top_p`)** | **`0.9`** (hardcoded in retest & Q06 erratum scripts, overriding DB default `0.95`) | `VERIFIED_DB_RECORD` | `evaluations.modelConfigSnapshot`, `scripts/execute-official-test1-retest.ts:25,35,45` |
| **Top-k (`top_k`)** | **Not verified** (not passed in HTTP payload; governed by Ollama runtime default) | `NOT_VERIFIED` | `src/providers/openai-compatible.provider.ts:43-62` |
| **Frequency / Presence Penalty** | `frequency_penalty: 0.1`, `presence_penalty: 0.1` | `VERIFIED_CODE_CHECKPOINT` | `src/providers/openai-compatible.provider.ts:58-59` |
| **Max Output Tokens (`max_tokens`)** | `2048` | `VERIFIED_DB_RECORD` | `evaluations.modelConfigSnapshot`, `openai-compatible.provider.ts:60` |
| **Context Window (`num_ctx`)** | **Not verified** (not passed in HTTP payload; governed by Ollama runtime default) | `NOT_VERIFIED` | `src/providers/openai-compatible.provider.ts:43-62` |
| **Random Seed (`seed`)** | **Not set / Not verified** (omitted from API payload) | `NOT_VERIFIED` | `src/providers/openai-compatible.provider.ts:43-62` |
| **Response Format** | `{ type: 'json_object' }` | `VERIFIED_CODE_CHECKPOINT` | `src/providers/openai-compatible.provider.ts:61` |
| **Agent Version Record** | `V1` (`8dc6b8dd-42a8-47a4-9eb6-4c75a532aa96`) | `VERIFIED_DB_RECORD` | `evaluations.agentVersionId`, `agent_versions` |
| **Rubric Record** | `attorney-arac-v1-official` (`V1.0 (Official Attorney ARAC Scoring)`, version `1.0`) | `VERIFIED_DB_RECORD` | `evaluations.rubricId`, `rubrics`, `rubric_criteria` |
| **System Instructions Passed to Pass 2** | `officialRubric.scoringInstructions` (2-sentence summary string, NOT `agent_versions.V1.systemInstructions`) | `VERIFIED_CODE_CHECKPOINT` | `scripts/execute-official-test1-retest.ts:192` |
| **ARAC Point Allocation** | Form `0.75` (15%), Answer `0.75` (15%), Rule `1.50` (30%), Application `1.50` (30%), Conclusion `0.50` (10%); Max `5.00` | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_utils_scoring.ts:61-70` |
| **Lexical Analysis** | Regex word-boundary matching against RA 386 `LEGAL_LEXICON` + question `statutoryElements` & `conceptVariations` (`TextAnalysisService.analyzeLexical`) | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_text-analysis.service.ts` |
| **Semantic Analysis & Concept Equivalence** | Rule-based regex semantic analyzer (`TextAnalysisService.analyzeSemantic`) detecting ARAC component presence, concept equivalences, and statutory contradictions | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_text-analysis.service.ts` |
| **Contradiction Detection (V1)** | **Naive whole-text regex conjunctions** (no sentence-level negation/refutation awareness) | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_text-analysis.service.ts:436-500` |
| **Evidence Extraction & Validation (V1)** | Two-pass pipeline: Pass 1 verbatim extraction + strict substring check (`verifyStrictStudentSpan`) + Pass 2 quote rescue; **no** multi-sentence `ansEv` partitioning, **no** deterministic sentence fallback scan, **binary zeroing** on empty arrays (`EVIDENCE_GROUNDING_FAILURE` + `EVALUATOR_ANOMALY`) | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts:343-355, 920-925, 1206-1270` |
| **Hardcoded Scoring Caps & Penalties (V1)** | (1) Contradiction detected $\implies$ **`ruleCap = 0.25`**, **`appCap = 0.50`** (`CONTRADICTION_PENALTY_APPLIED`); (2) Direct stance mismatch $\implies$ **automatic `answerScore = 0`**, **`conclusionScore = 0`** (if $> 0.15$) | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts:1160-1202` |
| **Pass 2 Prompt Calibration & Schema (V1)** | Numeric fractional bands embedded both in `buildPass2ScoringPrompt` (`0.83–1.0`, `0.60–0.80`, etc.) and in DB `rubric_criteria.detailedInstructions`; **Score-First** JSON schema (`formScore`..`conclusionScore` emitted before `scoringBasis` and `criterionScores`); Form allowed up to full credit for single-paragraph answers | `VERIFIED_CODE_CHECKPOINT` | `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts:508-680`; `rubric_criteria` (`attorney-arac-v1-official`) |
| **Score Storage & Rounding (V1)** | Two-decimal clamped criteria summed deterministically in TypeScript (`numericalScore` stored as exact decimal `0.00–5.00`, no premature integer rounding); QWK rounding (`.50` down, `> .50` up) applied only offline | `VERIFIED_CODE_CHECKPOINT` | `src/utils/scoring.ts:263-298, 578-592` |

---

## 5. V1 Observed Problems and Results

### 5.1 Quantitative V1 Results (Verified Directly from `prisma/dev.db`, $N = 105$ per Model)

| Evaluator / Model | $N$ | Total (/525) | Mean (/5.00) | Sample SD ($s$) | Median | Min | Max | Top Score Modes (Count) | QWK ($\kappa$) | Exact Cat Match |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :---: |
| **Attorney Benchmark** | 105 | `460.93` | `4.3898` | `0.5506` | `4.5300` | `0.91` | `4.73` | `4.71` (10), `4.60` (8), `4.57` (6) | — | — |
| **Llama 3.2 3B (`MODEL_A`)** | 105 | `344.09` | `3.2770` | `0.6469` | `3.7600` | `1.60` | `3.76` | `3.76` (53), `3.40` (22), `2.56` (11) | **`0.1042`** | `21/105` (20.0%) |
| **Phi-4-mini 3.8B (`MODEL_B`)** | 105 | `419.80` | `3.9981` | `0.6924` | `4.0500` | `1.95` | `5.00` | `4.05` (32), `3.95` (21), `5.00` (17) | **`0.1317`** | `38/105` (36.2%) |
| **Gemma 2 2B (`MODEL_C`)** | 105 | `360.20` | `3.4305` | `0.4637` | `3.5000` | `1.50` | `5.00` | `3.50` (81), `2.75` (15), `4.65` (5) | **`0.0470`** | `4/105` (3.8%) |

#### V1 Criterion-Level Means & Sample SDs (`prisma/dev.db`)

| Evaluator / Model | Form (`0.75`) | Answer (`0.75`) | Rule (`1.50`) | Application (`1.50`) | Conclusion (`0.50`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Attorney Benchmark** | `0.6330` (`0.0967`) | `0.7267` (`0.0938`) | `1.2766` (`0.1941`) | `1.3017` (`0.1768`) | `0.4518` (`0.0539`) |
| **V1 Llama 3.2 3B** | `0.4000` (`0.0000`) | `0.5886` (`0.0824`) | `0.9119` (`0.5012`) | `0.9880` (`0.2529`) | `0.3886` (`0.0670`) |
| **V1 Phi-4-mini 3.8B** | `0.7500` (`0.0000`) | `0.6286` (`0.1103`) | `1.0995` (`0.4276`) | `1.0905` (`0.2864`) | `0.4295` (`0.0771`) |
| **V1 Gemma 2 2B** | `0.7500` (`0.0000`) | `0.7357` (`0.1030`) | `0.7171` (`0.2840`) | `0.7429` (`0.1944`) | `0.4848` (`0.0718`) |

### 5.2 Documented Technical Limitations Observed in V1

1. **False-Positive Contradiction Penalties (21 Total `CONTRADICTION_PENALTY_APPLIED` Flags):**
   - *Verified DB count:* Exactly **7 flags per model** (`MODEL_A: 7`, `MODEL_B: 7`, `MODEL_C: 7` = 21 total across 315 V1 rows).
   - *Technical root cause:* `TextAnalysisService.analyzeSemantic()` used whole-text regex conjunctions without negation awareness. Students correctly *refuting* an erroneous premise (e.g., Q04 *"Kiefer never became a partner"* or Q09 *"no separate existence is an erroneous defense"*) triggered contradiction detection, which in `ai-evaluator.service.ts` forcibly capped Rule at `0.25` and Application at `0.50` (`03_v2_implementation_changelog.md:25-28`).
2. **Pass 1 Extraction Drops Triggering False Zero-Clamping (44 Total `EVIDENCE_GROUNDING_FAILURE` Flags):**
   - *Verified DB count:* **`MODEL_A`: 24/105 (22.9%)**, **`MODEL_B`: 11/105 (10.5%)**, **`MODEL_C`: 9/105 (8.6%)** — 44 total rows flagged `EVIDENCE_GROUNDING_FAILURE` + `EVALUATOR_ANOMALY`.
   - *Technical root cause:* When Pass 1 missed embedded or multi-sentence rules/applications in continuous prose, V1 enforced strict binary zeroing (`parsed.ruleScore = 0`, etc.) with no sentence-partitioning rescue or deterministic fallback scan. This severely depressed Llama 3.2's Rule mean (`0.9119`, SD `0.5012`) and total cohort score (`344.09` vs. Attorney `460.93`).
3. **Zero Variance on Form Across All Three Models:**
   - *Verified DB evidence:* Every single V1 Form score was constant per model—Llama 3.2 assigned **`0.40`** on 105/105 responses (SD = `0.0000`), while Phi-4-mini and Gemma 2 assigned **`0.75`** on 105/105 responses (SD = `0.0000`). Llama 3.2 also never exceeded `3.76 / 5.00` (53/105 responses clustered identically at `3.76`, producing **0** Category 5 scores vs. the Attorney's 58 Category 5 scores).
4. **Prompt Anchor Clustering & Gemma 2 Mode Collapse at `3.50`:**
   - *Verified DB evidence:* Gemma 2 scored **`3.50`** on **81/105 responses (77.1%)**, awarding `0.75` to Form, `0.75` to Answer, `0.75` to Rule (50% of 1.50), `0.75` to Application (50% of 1.50), and `0.50` to Conclusion. Because `.50` rounds down under the mandatory QWK rule (`3.50` $\to$ Category 3), Gemma 2 landed in Category 3 on 97/105 responses, yielding QWK = `0.0470`.
5. **Score-Feedback Mismatches & Exact Citation Over-Penalization:**
   - Documented in `.planning/v2-evidence/03_v2_implementation_changelog.md` (REF-05, REF-06): V1 occasionally produced generic positive boilerplate alongside low/zero scores and penalized accurate conceptual rules lacking explicit `"Article XXXX"` numbers.

---

## 6. V1-to-V2 Implemented Modifications

All modifications below were verified by running a unified line-by-line diff between `checkpoints/v1-pre-v2-development/` and `checkpoints/v2_final_research_freeze_20261122_reconciled/` plus database snapshot inspection. Every code modification was **100% shared symmetrically across all three models** (zero model-specific forks).

| ID / Area | Component Modified | Original V1 Behavior / Value | Revised V2 Behavior / Value (Frozen Reconciled) | Motivating V1 Problem | Technical Justification | Exact File & Function | Supporting Record | Shared Across 3 Models? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **REF-01** | Semantic Contradiction Engine | Whole-text regex conjunctions (`subj && pred` on `lower`); no clause splitting or negation awareness. | Added sentence splitting + `isPropositionRefutedOrNegated()` + `hasAffirmativeContradiction()` checking refutational verb frames (`is incorrect`, `unmeritorious`, `does not`, `never became`, `no partnership`). | 21 false-positive `CONTRADICTION_PENALTY_APPLIED` flags when students refuted erroneous claims (Q04, Q09). | Distinguish affirmative misstatement of RA 386 from correct legal refutation of an opposing party's contention. | `src/services/text-analysis.service.ts` (`analyzeSemantic`, lines 433–620) | Unified diff (+145/-24 lines); SHA `d4ef72e` $\to$ `a6abef5`; `03_v2_implementation_changelog.md` | **Yes** |
| **REF-02a** | Pass 1 Extraction Prompt | No scope constraint on `answerEvidence`; brief `ruleEvidence` instruction. | Added `SCOPE CONSTRAINT` limiting `answerEvidence` to the direct stance sentence + `RECOGNIZE EMBEDDED & MULTI-SENTENCE RULES` directive. | Pass 1 dumped full paragraphs into `answerEvidence` or skipped embedded rules. | Keep criterion evidence spans cleanly partitioned during Pass 1 extraction. | `src/services/ai-evaluator.service.ts` (`buildPass1ExtractionPrompt`, lines 343–356) | Unified diff; `03_v2_implementation_changelog.md` | **Yes** |
| **REF-02b** | Evidence Partitioning, Fallback Scans & 4-Tier Guard | Binary zeroing on empty arrays (`EVIDENCE_GROUNDING_FAILURE`); no partitioning of multi-sentence `ansEv`; no deterministic fallback sentence scan. | Added (1) `ansEv` multi-sentence partitioning defense, (2) deterministic regex fallback sentence scans for Answer/Rule/Application/Conclusion, and (3) 4-tier `evidenceState` (`VERIFIED_EVIDENCE`, `EXTRACTION_FAILURE_RECOVERED`, `EVIDENCE_ABSENT`, `UNRESOLVED_UNCERTAINTY`), zeroing **only** confirmed `EVIDENCE_ABSENT`. | 44 `EVIDENCE_GROUNDING_FAILURE` false-zero drops in V1 (24 Llama, 11 Phi, 9 Gemma). | Prevent extractor recall errors in 2B–3.8B models from corrupting grades when valid student text exists. | `src/services/ai-evaluator.service.ts` (`evaluateAnswer`, lines 915–947, 1241–1385) | Unified diff; `03_v2_implementation_changelog.md` | **Yes** |
| **REF-03** | Contradiction & Stance Post-Inference Caps | Hardcoded `ruleCap = 0.25`, `appCap = 0.50` on contradictions; hardcoded `answerScore = 0` & `conclusionScore = 0` on stance mismatch. | **Removed all hardcoded score caps and automatic stance zeroing.** Replaced with diagnostic flags (`CONTRADICTION_AUDIT_NOTED`, `STANCE_CONCORDANCE_AUDIT_NOTED`) and proportional prompt guidance. | Artificial downward cascades and over-penalization of partially valid rules. | Preserve criterion independence and measure genuine LLM grading fidelity without post-hoc score distortion. | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt` & `evaluateAnswer`, lines 499–504, 1179–1235) | Unified diff; `03_v2_implementation_changelog.md`; `09_v2_final_go_nogo_audit_report.md` | **Yes** |
| **REF-04** | Pass 2 Prompt Calibration & Form Metadata | Embedded numeric fraction tiers (`0.83–1.0`, `0.60–0.80`, etc.) in `buildPass2ScoringPrompt`; Form metadata only had word/sentence count. | Removed numeric fraction bands from `buildPass2ScoringPrompt`; added qualitative descriptors + anti-clustering directive; injected `Paragraph Count` and `Distinct ARAC Paragraphs: YES/NO` metadata for Form calibration. | Severe score clustering on prompt anchor values (Llama `3.76`, Gemma `3.50`) and flat Form scores. | Encourage continuous two-decimal merit grading and distinct ARAC paragraph evaluation isolated to Form. | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 510–581, 639–645) | Unified diff; `03_v2_implementation_changelog.md`; `05_development_changelog.md` | **Yes** |
| **REF-05** | Feedback Consistency & Stance Sanitization | Static fallback criterion reasoning; no stance praise sanitization; no approved-outcome remediation hint. | Added `buildReasoning()`, `getEvidenceDisplay()`, stance-mismatch praise filtering in `strengths`/`scoringBasis`, and `Approved Legal Outcome:` hint in `areasForImprovement`. | Contradictory praise on low-scored or inverted answers; generic boilerplate deductions. | Align qualitative student feedback with numerical scores and legal ground truth. | `src/services/ai-evaluator.service.ts` (`evaluateAnswer`, lines 1198–1240, 1436–1523) | Unified diff; `07_prefreeze_grading_corrections_report.md` | **Yes** |
| **REF-06** | Legal Attribution & Alternative Reasoning Directives | Strict statutory concordance phrasing without explicit article-number exemption or alternative-reasoning rule. | Explicitly instructed Pass 2 to award substantial-to-full credit for accurate doctrine without exact `"Article XXXX"` numbers, recognize defensible alternative arguments, and downgrade inapplicable cited laws. | V1 penalized accurate conceptual explanations lacking explicit Civil Code article numbers. | Align AI grading with substantive legal pedagogy rather than rote article-number recall. | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 518–565) | Unified diff; `03_v2_implementation_changelog.md` | **Yes** |
| **Config Shift (Unplanned / Script Change)** | Inference Hyperparameters & `systemInstructions` | `execute-official-test1-retest.ts` hardcoded `temperature: 0.1`, `topP: 0.9` and passed `officialRubric.scoringInstructions`. | `execute-official-v2-evaluations.ts` loaded DB `model_config_settings`: **`temperature: 0.2`, `topP: 0.95`**, and passed `v2AgentVersion.systemInstructions` (1,561 chars). | Execution harness standardized on `model_config_settings` and `agent_versions.V2`. | Align batch execution with locked DB `model_config_settings` and V2 `AgentVersion`. | `checkpoints/v2_final_research_freeze_20261122_reconciled/execute-official-v2-evaluations.ts:533-556` | `evaluations.modelConfigSnapshot` (`V1.0_RETEST` vs. `V2`) | **Yes** |

### 6.1 Planned / Pre-Freeze Changes NOT Retained in Official V2

To maintain strict distinction between **planned/intermediate** changes and **actually implemented** changes:

1. **Intermediate `0.75` Inverted-Stance Partial-Credit Cap (`PLANNED_OR_INTERMEDIATE` — Reverted Before Official V2 Freeze):**
   - Documented in `.planning/v2-preliminary-live/07_prefreeze_grading_corrections_report.md` and present in `checkpoints/v2_prefreeze_checkpoint_20261121_2255/ai-evaluator.service.ts` (`L1211–1212`: `partialRuleCap = 0.75`, `partialAppCap = 0.75`).
   - **Verified absent** from `checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts` following the Go/No-Go audit decision (`09_v2_final_go_nogo_audit_report.md:18, 119`) that artificial post-inference caps mask genuine 2B–3.8B model behavior.
2. **Unchanged Modules in V2:**
   - `src/utils/scoring.ts` (SHA-256 unchanged from V1).
   - `src/providers/openai-compatible.provider.ts` (unchanged from Git HEAD `264075f`).
   - **Critical Omission — Database Rubric `attorney-arac-v2-official`:** Although a new DB row (`attorney-arac-v2-official`, version `2.0`) was created for V2, its `rubric_criteria.detailedInstructions` remained **character-for-character identical to V1**, retaining banded numbers (`0.50–0.75`, `0.60–0.75`, `1.25–1.50`, `0.90–1.20`, `1.20–1.50`, `0.80–1.15`, `0.40–0.75`) and `"Contradictory rules capped at 0.25 max"`, which were still injected into Pass 2 via `${rubricDescription}`.

---

## 7. V2 Configuration and Results

### 7.1 Frozen Official V2 Configuration Summary

- **Agent Version:** `V2` (`2f254b86-9a95-4042-a3a0-19b9d2d3346a`, *Ground-Truth-First RA 386 Evaluator*)
- **Rubric:** `attorney-arac-v2-official` (5.00 max decimal ARAC; retained V1 banded `detailedInstructions`)
- **Inference Parameters (All 3 Models Identical):** `provider = ollama`, `temperature = 0.20`, `top_p = 0.95`, `frequency_penalty = 0.1`, `presence_penalty = 0.1`, `max_tokens = 2048`, `response_format = json_object` (`top_k`, `seed`, `num_ctx`: `NOT_VERIFIED` / Ollama defaults)
- **Execution Integrity (`exports/v2/official_v2_execution_audit.log`):** `315 / 315` completed (`2026-11-21 20:21:46 UTC` – `23:41:56 UTC`), `0` duplicates, `0` out-of-bounds scores, `0` arithmetic mismatches.

### 7.2 Quantitative V2 Results (`prisma/dev.db`, $N = 105$ per Model)

| Evaluator / Model | $N$ | Total (/525) | Mean (/5.00) | Sample SD ($s$) | Median | Min | Max | Top Score Modes (Count) | QWK ($\kappa$) | $\Delta\text{QWK}$ (V1 $\to$ V2) | Exact Cat Match |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :---: | :---: |
| **Attorney Benchmark** | 105 | `460.93` | `4.3898` | `0.5506` | `4.5300` | `0.91` | `4.73` | `4.71` (10), `4.60` (8), `4.57` (6) | — | — | — |
| **Llama 3.2 3B (`MODEL_A`)** | 105 | `470.62` | `4.4821` | `0.2349` | `4.4500` | `3.50` | `5.00` | **`4.45` (77)**, `5.00` (12), `4.50` (6) | **`0.0438`** | `-0.0604` | `44/105` (41.9%) |
| **Phi-4-mini 3.8B (`MODEL_B`)** | 105 | `484.50` | `4.6143` | `0.4964` | `5.0000` | `3.50` | `5.00` | **`5.00` (65)**, **`4.00` (39)**, `3.50` (1) | **`0.1330`** | `+0.0013` | `52/105` (49.5%) |
| **Gemma 2 2B (`MODEL_C`)** | 105 | `367.55` | `3.5005` | `0.0110` | `3.5000` | `3.45` | `3.60` | **`3.50` (103)**, `3.60` (1), `3.45` (1) | **`0.0037`** | `-0.0433` | `2/105` (1.9%) |

#### V2 Criterion-Level Means & Sample SDs (`prisma/dev.db`)

| Evaluator / Model | Form (`0.75`) | Answer (`0.75`) | Rule (`1.50`) | Application (`1.50`) | Conclusion (`0.50`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Attorney Benchmark** | `0.6330` (`0.0967`) | `0.7267` (`0.0938`) | `1.2766` (`0.1941`) | `1.3017` (`0.1768`) | `0.4518` (`0.0539`) |
| **V2 Llama 3.2 3B** | `0.7395` (`0.0531`) | `0.7081` (`0.0231`) | `1.2510` (`0.1122`) | `1.3778` (`0.0940`) | `0.4057` (`0.0565`) |
| **V2 Phi-4-mini 3.8B** | `0.7500` (`0.0000`) | `0.7500` (`0.0000`) | `1.3095` (`0.2440`) | `1.3095` (`0.2440`) | `0.4952` (`0.0488`) |
| **V2 Gemma 2 2B** | `0.7500` (`0.0000`) | `0.7476` (`0.0175`) | `0.7533` (`0.0262`) | `0.7495` (`0.0049`) | `0.5000` (`0.0000`) |

---

## 8. V2 Observed Problems

Although V2 completely eliminated V1's false-zero grounding anomalies (`EVIDENCE_GROUNDING_FAILURE`: `44` $\to$ `0`) and false-positive contradiction penalties (`CONTRADICTION_PENALTY_APPLIED`: `21` $\to$ `0`), official V2 execution exposed **five severe empirical scoring defects** documented in `agent_versions.V3.changelog`, `.planning/v3-preliminary-live/03_preliminary_analysis.md`, and `07_reason_first_preliminary_analysis.md`:

1. **Severe Variance Collapse & Mode Clustering Across All Three Models:**
   - **Llama 3.2 3B:** `77 / 105` (73.3%) of evaluations clustered at exactly **`4.45`** (SD fell from `0.6469` to `0.2349`; min score `3.50`, missing all failing/weak answers).
   - **Phi-4-mini 3.8B:** Bimodal leniency ceiling—`65 / 105` (61.9%) scored **`5.00`** and `39 / 105` (37.1%) scored **`4.00`** (`104 / 105` responses took only two values!), with Form (`0.75`) and Answer (`0.75`) showing `0.0000` variance and Rule/Application scoring identically (`1.3095` each).
   - **Gemma 2 2B:** Near-total discrete mode collapse—**`103 / 105` (98.1%) scored exactly `3.50`** (SD = `0.0110`; Rule mean `0.7533`, Application mean `0.7495`), demonstrating an attention trap where Gemma defaulted Rule and Application to `0.75` (mirroring Form/Answer's `0.75` maximum).
2. **Residual Banded Instructions in DB Rubric (`attorney-arac-v2-official`):**
   - As verified in SQLite, `attorney-arac-v2-official` retained V1's numeric bands inside `rubric_criteria.detailedInstructions`, which were still injected via `${rubricDescription}` into Pass 2, reinforcing anchor clustering.
3. **Score-First Auto-Regressive Sycophancy:**
   - V2's JSON schema required models to generate `formScore` through `conclusionScore` *before* generating any legal reasoning (`scoringBasis` / `criterionScores`). In V3 preliminary diagnostics (`.planning/v3-preliminary-live/07_reason_first_preliminary_analysis.md:74-76`), this Score-First ordering caused all three compact models to reward fluent legal prose with `4.50–5.00` even on legally inverted answers, because once high numbers were emitted early in the token stream, subsequent reasoning rationalized them.
4. **Long-Context Attention Drift in 2B–3.8B Models:**
   - In V2's Pass 2 prompt layout, ~70 lines of general scoring rules and criterion instructions were placed *between* the student essay and the JSON output schema, separating the student text from score generation.
5. **Over-Broad Echo/Refusal Retry Trigger:**
   - V2's retry check (`formScore === 0 && answerScore === 0 && ruleScore === 0 && totalExtractedSpans > 0`) could falsely re-run genuine zero-scored inverted essays instead of isolating true template echoes, missing fields, or explicit refusals.

---

## 9. V2-to-V3 Implemented Modifications

All V2 $\to$ V3 changes were verified via unified diff between `checkpoints/v2_final_research_freeze_20261122_reconciled/` and `checkpoints/v3_final_research_freeze_20261124/`, plus SQLite comparison of `attorney-arac-v2-official` vs. `attorney-arac-v3-official` and `agent_versions.V3.changelog`. Four isolated synthetic development runs (36 runs each: Run 1 Banded $\to$ Run 2 Score-First Unbanded $\to$ Run 3 Reason-First Pre-Fix $\to$ Run 4 Reason-First Proximity-Optimized) guided the final V3 freeze. Every change was **100% shared across all three models**.

| ID | Component Modified | Original V2 Behavior / Value | Revised V3 Behavior / Value (Frozen Official) | Motivating V2 Problem | Technical Justification | Exact File / DB Object & Function | Supporting Record | Shared Across 3 Models? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **REF-07 & REF-11** | Database Rubric (`rubric_criteria`) & Unbanded Qualitative Scoring | `attorney-arac-v2-official` still contained V1 numeric score bands (`0.50–0.75`, `1.25–1.50`, `0.25 cap`), injected into Pass 2 via `${rubricDescription}`. | Seeded `attorney-arac-v3-official` with **zero numeric score bands/caps** (purely qualitative continuous descriptors across all 5 criteria); **removed `${rubricDescription}` injection** from Pass 2 prompt so controlling rules come solely from unified `criterionSpecificInstructions`. | Mode clustering at `4.45` (Llama) and `4.13` (Phi in Run 1) driven by numeric band anchors. | Eliminate prompt-induced numeric anchoring while maintaining complete Attorney ARAC descriptors. | SQLite `rubrics` / `rubric_criteria` (`attorney-arac-v3-official`); `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 512–670) | DB query; unified diff (+202/-161 lines); `agent_versions.V3.changelog` | **Yes** |
| **REF-08** | Form Calibration (Grammar & Paragraphing) | Form prompt distinguished 4 paragraphs vs. single paragraph but lacked explicit typo/fluency deduction guidance. | Added explicit minor fluency deductions (typos, word duplication, spelling, subject-verb agreement) isolated strictly to Form (`CRITICAL ISOLATION`). | Flat Form scoring (`0.75` SD `0.00` in Phi & Gemma; `0.74` in Llama) vs. Attorney Form mean `0.6330`. | Align Form sensitivity with actual attorney deductions (e.g., Q01 duplicate `"not"`). | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 514–519); `attorney-arac-v3-official` | Unified diff; `agent_versions.V3.changelog` | **Yes** |
| **REF-09** | Explicit Scale Clarity (`1.50 NOT 0.75!`) | Rule and Application headers showed `(0.00 to 1.50)` without anti-collapse warning. | Added explicit warning in both rubric instructions and JSON field hints: **`MAXIMUM POSSIBLE SCORE IS 1.50 (NOT 0.75!). A score of 0.75 represents only 50% partial credit.`** | Gemma 2 V2 discrete mode collapse at `3.50` (`103/105` rows) caused by defaulting Rule & Application to `0.75`. | Counter small-model attention leakage from Form/Answer (`0.75` max) into Rule/Application (`1.50` max). | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 529, 549, 686–687); `attorney-arac-v3-official` | Unified diff; `agent_versions.V3.changelog` | **Yes** |
| **REF-10** | Element-by-Element Rule & Syllogism-Depth Application Discrimination | General qualitative tiers for Rule & Application; weak discrimination on omitted exceptions or fluent inapplicable reasoning. | Added `SUBSTANTIVE STANCE EXAMINATION`, `Confidence & Fluency Invariant`, `Proportional Element Deductions` for omitted statutory requisites/exceptions, and explicit penalty guidance for fluent rhetoric built on inapplicable rules. | Phi-4-mini leniency ceiling (`65/105` at `5.00`) and overgrading of fluent but legally inverted synthetic answers. | Force models to audit statutory sub-elements and syllogistic relevance rather than surface fluency. | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 520–565) | Unified diff; `agent_versions.V3.changelog` | **Yes** |
| **REF-12** | **Reason-First Chain-of-Thought JSON Schema** & Zod Extension | **Score-First JSON:** `formScore`..`conclusionScore` emitted first, followed by `scoringBasis` and a redundant 5-object `criterionScores` array. | **Reason-First JSON:** Model MUST emit `legalAssessment` (9 structured fields including `stanceCorrectness` 5-way enum) and `criterionReasoning` (5 criterion evaluations) **BEFORE** emitting `formScore`..`conclusionScore`. Removed redundant inline `criterionScores` array from LLM prompt; added `legalAssessment` & `criterionReasoning` to `EvaluationOutputSchema`. | Auto-regressive prose fluency sycophancy (Run 2 Score-First gave `4.50–5.00` to `INCORRECT` cases). | Condition numeric score tokens causally on explicit prior legal-issue, verbatim-stance, and requisite-audit tokens; reduce JSON token bloat. | `src/services/ai-evaluator.service.ts` (`EvaluationOutputSchema` lines 109–110; `buildPass2ScoringPrompt` lines 660–710) | Unified diff; `.planning/v3-preliminary-live/07_*`, `09_*`; `agent_versions.V3.changelog` | **Yes** |
| **V3 Context Optimization** | **Proximity Context Layout** in Pass 2 Prompt | Order: Question $\to$ Ground Truth $\to$ Benchmark $\to$ Checklist $\to$ DB Rubric $\to$ Student Essay $\to$ 70 lines of Rules $\to$ JSON Output. | Reordered to: **Rules & Formula FIRST** $\to$ **Question & Ground Truth Benchmark** $\to$ **Student Essay & Validated Evidence** $\to$ **Required JSON Output Format** immediately below. | Run 3 (Reason-First Pre-Fix) showed misgrading on correct answers (`Llama` `2.99`, `Gemma` `0.00` glitches) due to long-range attention dilution. | Place student essay and verified spans immediately adjacent to output generation for 2B–3.8B attention windows. | `src/services/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 602–673) | Unified diff; `.planning/v3-preliminary-live/09_targeted_accuracy_preliminary_analysis.md` | **Yes** |
| **V3 Reliability & Synthesis** | Narrowed Anomaly Retry Guard & `legalAssessment` Feedback Synthesis | Retry fired on `(form=0 && answer=0 && rule=0 && spans>0)`; feedback read only `criterionScores`. | Retry triggers **only** on `isTemplateEcho`, `isMissingScores` (`undefined`/`NaN`), or `isExplicitRefusal`, tagging `DETERMINISTIC_RETRY_EXECUTED`; `buildDeduction`, `buildReasoning`, `scoringBasis`, `strengths`, `missingElements`, and `areasForImprovement` synthesize directly from `legalAssessment` and `criterionReasoning`. | Risk of falsely retrying legitimate zero-scored inverted answers; need to preserve rich Reason-First analysis in persisted `criterionScores`. | Eliminate false retries while persisting Reason-First legal assessment into structured student/researcher feedback. | `src/services/ai-evaluator.service.ts` (`evaluateAnswer`, lines 1070–1115, 1405–1567) | Unified diff; DB check (1 `DETERMINISTIC_RETRY_EXECUTED` event in V3 Phi-4-mini) | **Yes** |

### 9.1 Unchanged Components Between V2 and V3

- **Inference Parameters:** Identical to V2 (`temperature = 0.20`, `top_p = 0.95`, `frequency_penalty = 0.1`, `presence_penalty = 0.1`, `max_tokens = 2048`, `response_format = json_object`). *Note:* `v3_freeze_manifest.json` lists `"contextWindowTokens": 4096` as descriptive metadata, but code inspection verifies `num_ctx` was **not** added to `src/providers/openai-compatible.provider.ts`.
- **Lexical & Semantic Engine:** `src/services/text-analysis.service.ts` was **byte-for-byte identical** to V2 (SHA-256 `a6abef5a...`).
- **Scoring Math & Clamping Engine:** `src/utils/scoring.ts` was **byte-for-byte identical** to V1 and V2 (SHA-256 `2015256a...`).
- **Pass 1 Extraction Prompt & 4-Tier Evidence Guard:** Unchanged from V2.

---

## 10. V3 Final Configuration and Results

### 10.1 Frozen Official V3 Configuration Summary

- **Agent Version:** `V3` (`aed0d284-c89e-4f94-bde7-85723f0a9615`, *Balanced Multi-Tier Evaluator*)
- **Rubric:** `attorney-arac-v3-official` (`V3.0 (Official Attorney ARAC Scoring)`, continuous unbanded decimal `0.00–5.00`)
- **Inference Parameters (All 3 Models Identical):** `provider = ollama`, `temperature = 0.20`, `top_p = 0.95`, `frequency_penalty = 0.1`, `presence_penalty = 0.1`, `max_tokens = 2048`, `response_format = json_object` (`top_k`, `seed`, `num_ctx`: `NOT_VERIFIED` / Ollama defaults)
- **Execution Integrity (`exports/v3/official_v3_execution_audit.log`):** `315 / 315` completed (`2026-11-23 23:23:40 UTC` – `2026-11-24 02:23:49 UTC`), `0` duplicates, `0` out-of-bounds scores, `0` arithmetic mismatches, `1` logged `DETERMINISTIC_RETRY_EXECUTED` (Phi-4-mini), `2` logged `UNRESOLVED_EXTRACTION_UNCERTAINTY` (Gemma 2), `6` logged `STANCE_CONCORDANCE_AUDIT_NOTED` (2 per model).

### 10.2 Quantitative V3 Results (`prisma/dev.db`, $N = 105$ per Model)

| Evaluator / Model | $N$ | Total (/525) | Mean (/5.00) | Sample SD ($s$) | Median | Min | Max | Top Score Modes (Count) | QWK ($\kappa$) | $\Delta\text{QWK}$ (V2 $\to$ V3) | Exact Cat Match |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :---: | :---: |
| **Attorney Benchmark** | 105 | `460.93` | `4.3898` | `0.5506` | `4.5300` | `0.91` | `4.73` | `4.71` (10), `4.60` (8), `4.57` (6) | — | — | — |
| **Llama 3.2 3B (`MODEL_A`)** | 105 | **`458.22`** | **`4.3640`** | `0.9886` | `5.0000` | `0.20` | `5.00` | `5.00` (56), `4.00` (6), `4.50` (6) | **`0.3820`** | **`+0.3382`** | `53/105` (50.5%) |
| **Phi-4-mini 3.8B (`MODEL_B`)** | 105 | `407.10` | `3.8771` | `0.4130` | `4.0000` | `1.00` | `4.00` | **`4.00` (92)**, `2.75` (4), `3.00` (3) | **`0.3143`** | `+0.1813` | `39/105` (37.1%) |
| **Gemma 2 2B (`MODEL_C`)** | 105 | `408.60` | `3.8914` | `0.2054` | `4.0000` | `2.60` | `4.00` | **`4.00` (70)**, `3.80` (14), `3.70` (6) | **`0.1975`** | `+0.1938` | `39/105` (37.1%) |

#### V3 Criterion-Level Means & Sample SDs (`prisma/dev.db`)

| Evaluator / Model | Form (`0.75`) | Answer (`0.75`) | Rule (`1.50`) | Application (`1.50`) | Conclusion (`0.50`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Attorney Benchmark** | `0.6330` (`0.0967`) | `0.7267` (`0.0938`) | `1.2766` (`0.1941`) | `1.3017` (`0.1768`) | `0.4518` (`0.0539`) |
| **V3 Llama 3.2 3B** | `0.7133` (`0.1189`) | `0.7257` (`0.1017`) | `1.2402` (`0.3864`) | `1.2510` (`0.3781`) | `0.4338` (`0.1585`) |
| **V3 Phi-4-mini 3.8B** | `0.7429` (`0.0732`) | `0.7238` (`0.0976`) | `0.9786` (`0.0703`) | `0.9510` (`0.1592`) | `0.4810` (`0.0827`) |
| **V3 Gemma 2 2B** | `0.7476` (`0.0244`) | `0.7471` (`0.0206`) | `0.9762` (`0.0613`) | `0.9214` (`0.1284`) | `0.4990` (`0.0098`) |

#### Per-Student 15-Question Exam Totals (`/75.00`, Anonymized, Verified from `prisma/dev.db`)

| Student Code | Attorney | V1 Llama | V1 Phi | V1 Gemma | V2 Llama | V2 Phi | V2 Gemma | V3 Llama | V3 Phi | V3 Gemma |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `Student-01` | `67.36` | `55.68` | `62.40` | `53.65` | `68.35` | `69.00` | `52.50` | `65.75` | `58.65` | `58.90` |
| `Student-02` | `67.66` | `52.32` | `65.75` | `53.65` | `67.40` | `70.00` | `52.50` | `67.57` | `59.50` | `58.80` |
| `Student-03` | `64.66` | `43.13` | `59.50` | `52.15` | `66.35` | `70.00` | `52.50` | `66.70` | `58.75` | `58.20` |
| `Student-04` | `67.75` | `53.35` | `60.85` | `51.70` | `68.95` | `66.00` | `52.50` | `66.35` | `59.25` | `58.80` |
| `Student-05` | `68.86` | `45.85` | `56.05` | `49.50` | `67.40` | `69.00` | `52.60` | `64.95` | `57.50` | `58.00` |
| `Student-06` | `55.16` | `43.47` | `54.95` | `47.40` | `65.40` | `69.50` | `52.45` | `60.50` | `54.50` | `57.20` |
| `Student-07` | `69.48` | `50.29` | `60.30` | `52.15` | `66.77` | `71.00` | `52.50` | `66.40` | `58.95` | `58.70` |
| **Cohort Total (`/525`)** | **`460.93`** | **`344.09`** | **`419.80`** | **`360.20`** | **`470.62`** | **`484.50`** | **`367.55`** | **`458.22`** | **`407.10`** | **`408.60`** |

### 10.3 Resolution vs. Persistence of V2 Problems in V3

- **Resolved:**
  - Gemma 2's `3.50` discrete mode collapse (`103/105` in V2) was broken—Gemma's Rule/Application means rose from `~0.75` to `0.98 / 0.92`, shifting its median to `4.00` and raising QWK from `0.0037` to `0.1975`.
  - Llama 3.2's `4.45` mode clustering (`77/105` in V2) was eliminated—Llama utilized the full `0.20–5.00` scale (`s = 0.9886`), closely matching the Attorney's cohort mean (`4.3640` vs. `4.3898`) and achieving the study's highest QWK (`0.3820`).
  - Phi-4-mini's `5.00` leniency inflation (`65/105` in V2) was eliminated.
- **New / Unresolved Issues Persisting After V3:**
  - **Emergent `4.00` Ceiling in Phi-4-mini & Gemma 2:** Both Phi-4-mini (`92/105` at `4.00`; max `4.00`) and Gemma 2 (`70/105` at `4.00`; max `4.00`) anchored Rule and Application at `1.00 / 1.50` (`0.75 + 0.75 + 1.00 + 1.00 + 0.50 = 4.00`), producing **0 Category 5 scores** out of 105 (vs. 58 Attorney Category 5 scores). This pattern had already appeared in V3 Preliminary Run 4 (`09_targeted_accuracy_preliminary_analysis.md:45-67`).
  - **Higher Score Dispersion / Occasional Over-Penalization in Llama 3.2:** Llama 3.2's SD (`0.9886`) exceeded the Attorney's SD (`0.5506`), including sharp deductions on partial-omission answers (e.g., `Student-01` `TEST1-Q06`: `0.70` vs. Attorney `3.94`).
  - **Persistent Form Over-Scoring in Phi-4-mini & Gemma 2:** Both still averaged `~0.74–0.75` on Form compared to the Attorney's `0.6330`.

---

## 11. QWK Comparison Across Three Iterations

### 11.1 Verified QWK Computation Procedure

QWK is **not** implemented inside the live Express backend (`src/services/statistics.service.ts`); it was computed offline via `scratch/verify_all_stats.py`, `scratch/calculate-all-stats.ts`, and `scratch/generate_revised_approved_workbook.py`, and preserved in `exports/LEXIFY_FINAL_STATISTICAL_ANALYSIS_APPROVED_METHODOLOGY.xlsx` and `exports/LEXIFY_APPROVED_METHODOLOGY_STATISTICAL_ANALYSIS_REPORT.md` (with V2 QWK values also recorded in `scripts/create-v3-dev-checkpoint.ts:105-107`). *(Note: Earlier exports also calculated ICC and Spearman's $\rho$, which have been removed from the revised thesis methodology and are therefore excluded here.)*

Exact verified QWK specification (`scratch/verify_all_stats.py:8-38`, cross-verified read-only against `prisma/dev.db`):

| QWK Specification Element | Verified Implementation |
| :--- | :--- |
| **Pairing Key** | Exact `(sessionId, questionId)` match across the 7 canonical student sessions $\times$ 15 `TEST_1` questions. |
| **Paired Observations ($N$)** | Exactly **$N = 105$** pairs per model per iteration (`0` missing values, `0` duplicates; 21 superseded V1 Q06 rows excluded via `regradedFromEvaluationId`). |
| **Ordered Category Range ($K$)** | $K = 6$ discrete ordinal categories: $\{0, 1, 2, 3, 4, 5\}$. |
| **Decimal-to-Category Rounding Rule** | Custom Lexify rule (`roundToCustomFivePoint` / `round_for_qwk`): fractional part $\le 0.50 \implies \text{round down}$; fractional part $> 0.50 \implies \text{round up}$ (e.g., `3.50` $\to$ `3`, `3.51` $\to$ `4`, `4.50` $\to$ `4`, `4.51` $\to$ `5`), scaled by `1e6` to prevent IEEE-754 precision artifacts. |
| **Quadratic Weight Matrix** | $w_{ij} = \dfrac{(i - j)^2}{(K - 1)^2} = \dfrac{(i - j)^2}{25}$ for $i, j \in \{0,\dots,5\}$. |
| **Formula** | $\kappa_w = 1 - \dfrac{\sum_{i,j} w_{ij} O_{ij}}{\sum_{i,j} w_{ij} E_{ij}}$, where $E_{ij} = \dfrac{(\sum_c O_{ic})(\sum_r O_{rj})}{N}$. |
| **Missing Value Handling** | Strict dictionary lookup (`expert_dict[(sess_id, q_id)]`, `ai_dict[(sess_id, q_id)]`); raises error if any pair is missing (`0` missing in all 9 model-iteration sets). |
| **Interpretation Scale** | Landis & Koch (1977): `< 0.00` Poor, `0.00–0.20` Slight, `0.21–0.40` Fair, `0.41–0.60` Moderate, `0.61–0.80` Substantial, `0.81–1.00` Almost Perfect. |

### 11.2 Verified Three-Iteration QWK Progression Table

| Model | V1 QWK | V2 QWK | V3 QWK | $\Delta\text{QWK}$ (V1 $\to$ V2) | $\Delta\text{QWK}$ (V2 $\to$ V3) | Net $\Delta\text{QWK}$ (V1 $\to$ V3) | V3 Landis & Koch Band |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Meta Llama 3.2 3B (`MODEL_A`)** | `0.1042` | `0.0438` | **`0.3820`** | `-0.0604` (Decreased) | **`+0.3382`** (Increased) | **`+0.2778`** (Increased) | **Fair (0.21–0.40)** |
| **Microsoft Phi-4-mini 3.8B (`MODEL_B`)** | `0.1317` | `0.1330` | **`0.3143`** | `+0.0013` (Flat / +0.001) | `+0.1813` (Increased) | `+0.1826` (Increased) | **Fair (0.21–0.40)** |
| **Google Gemma 2 2B (`MODEL_C`)** | `0.0470` | `0.0037` | **`0.1975`** | `-0.0433` (Decreased) | `+0.1938` (Increased) | `+0.1505` (Increased) | **Slight (0.00–0.20)** |

*Methodological caution:* Changes in QWK across V1 $\to$ V2 $\to$ V3 represent **observed associations** coinciding with bundled pipeline, rubric, prompt, and (for V1 $\to$ V2) `temperature`/`topP` changes. Because individual refinements were not ablated independently on the official 105-response dataset, this audit does **not** claim isolated causal attribution for any single modification.

### 11.3 Database-Verified V3 Contingency Matrices (Correcting Earlier Export Table Discrepancy)

*Audit Correction Notice:* In `exports/LEXIFY_APPROVED_METHODOLOGY_STATISTICAL_ANALYSIS_REPORT.md` (Section 4.1–4.4), the reported QWK values (`0.3820`, `0.3143`, `0.1975`) were accurate, but the narrative contingency matrices had miscounted marginals (showing Attorney Cat 1=1, Cat 3=0, Cat 4=51, Cat 5=53, which would yield QWK = `0.4511` for Llama). Below are the **exact SQLite-verified V3 contingency matrices** that mathematically yield `0.3820`, `0.3143`, and `0.1975` (`N = 105`; Attorney true category totals: **Cat 0 = 0, Cat 1 = 2, Cat 2 = 0, Cat 3 = 2, Cat 4 = 43, Cat 5 = 58**):

#### V3 Attorney (Rows) vs. Meta Llama 3.2 3B (Columns) — QWK = `0.3820` | Exact: `53/105` (50.5%) | Within $\pm 1$: `94/105` (89.5%)

| Attorney \ Llama 3.2 | Cat 0 | Cat 1 | Cat 2 | Cat 3 | Cat 4 | Cat 5 | Row Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Cat 0** | 0 | 0 | 0 | 0 | 0 | 0 | **0** |
| **Cat 1** | 1 | **0** | 0 | 1 | 0 | 0 | **2** |
| **Cat 2** | 0 | 0 | **0** | 0 | 0 | 0 | **0** |
| **Cat 3** | 0 | 0 | 0 | **0** | 1 | 1 | **2** |
| **Cat 4** | 0 | 2 | 3 | 3 | **13** | 22 | **43** |
| **Cat 5** | 0 | 0 | 1 | 3 | 14 | **40** | **58** |
| **Col Total** | **1** | **2** | **4** | **7** | **28** | **63** | **105** |

#### V3 Attorney (Rows) vs. Microsoft Phi-4-mini 3.8B (Columns) — QWK = `0.3143` | Exact: `39/105` (37.1%) | Within $\pm 1$: `102/105` (97.1%)

| Attorney \ Phi-4-mini | Cat 0 | Cat 1 | Cat 2 | Cat 3 | Cat 4 | Cat 5 | Row Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Cat 0** | 0 | 0 | 0 | 0 | 0 | 0 | **0** |
| **Cat 1** | 0 | **1** | 0 | 1 | 0 | 0 | **2** |
| **Cat 2** | 0 | 0 | **0** | 0 | 0 | 0 | **0** |
| **Cat 3** | 0 | 0 | 0 | **1** | 1 | 0 | **2** |
| **Cat 4** | 0 | 0 | 0 | 6 | **37** | 0 | **43** |
| **Cat 5** | 0 | 0 | 0 | 2 | 56 | **0** | **58** |
| **Col Total** | **0** | **1** | **0** | **10** | **94** | **0** | **105** |

#### V3 Attorney (Rows) vs. Google Gemma 2 2B (Columns) — QWK = `0.1975` | Exact: `39/105` (37.1%) | Within $\pm 1$: `103/105` (98.1%)

| Attorney \ Gemma 2 | Cat 0 | Cat 1 | Cat 2 | Cat 3 | Cat 4 | Cat 5 | Row Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Cat 0** | 0 | 0 | 0 | 0 | 0 | 0 | **0** |
| **Cat 1** | 0 | **0** | 0 | 2 | 0 | 0 | **2** |
| **Cat 2** | 0 | 0 | **0** | 0 | 0 | 0 | **0** |
| **Cat 3** | 0 | 0 | 0 | **0** | 2 | 0 | **2** |
| **Cat 4** | 0 | 0 | 0 | 4 | **39** | 0 | **43** |
| **Cat 5** | 0 | 0 | 0 | 0 | 58 | **0** | **58** |
| **Col Total** | **0** | **0** | **0** | **6** | **99** | **0** | **105** |

---

## 12. Verified Technical Limitations

1. **Compact-Model Ceiling & Compression Effects (2B–3.8B Parameter Class):** Even under V3's unbanded Reason-First schema, Phi-4-mini (`92/105` at `4.00`) and Gemma 2 (`70/105` at `4.00`) exhibited a hard `4.00` ceiling (`0` Category 5 scores), while Llama 3.2 displayed wider variance (`s = 0.9886`) and occasional harsh penalties on partial-omission essays.
2. **Hyperparameter Confound Between V1 and V2:** Official V1 (`V1.0_RETEST`) ran at `temperature = 0.10, topP = 0.90`, whereas V2 and V3 ran at `temperature = 0.20, topP = 0.95`. Because this shift occurred alongside REF-01–REF-06, V1 $\to$ V2 differences reflect both pipeline refinements and a minor sampling-parameter shift.
3. **Unseeded Non-Deterministic Inference:** No `seed` was passed in `src/providers/openai-compatible.provider.ts`, so exact token-for-token repeatability across fresh runs is not guaranteed (though all official outputs are permanently frozen in SQLite).
4. **Rule-Based Lexical & Semantic Analysis Boundaries:** `TextAnalysisService` relies on curated RA 386 dictionaries and regex clause rules rather than neural embeddings or syntactic dependency parsers; unusual phrasing outside defined patterns falls back to the LLM's Pass 2 comprehension.
5. **Skewed Ground-Truth Distribution & Small Nested Cohort:** The Attorney benchmark is heavily concentrated in Categories 4 (`43/105`) and 5 (`58/105`), with only `4/105` responses in Categories 0–3. Under high prevalence/skew (the Kappa paradox), QWK is sensitive to marginal imbalance, and the 105 responses are nested within 7 students.
6. **Non-Git Version Tracking During November Iterations:** Post-October 17 refinements were preserved via cryptographic checkpoint directories (`checkpoints/`) and database backups (`backups/`) rather than incremental Git commits.
7. **Prototype Scope Boundary:** Maximum achieved V3 agreement (`QWK = 0.3820`, Fair) confirms Lexify is strictly an **academic research prototype and formative feedback aid**, not a replacement for law professors or official grading.

---

## 13. Recommended Thesis Code Snippets

All snippets below are **verbatim** from verified files/checkpoints.

### 13.1 Baseline Inference Payload & Execution Configuration (V1)

**File:** `src/providers/openai-compatible.provider.ts` (`OpenAICompatibleProvider.evaluatePrompt`, lines 40–64; unchanged from Git commit `264075f` across V1, V2, and V3):

```ts
    const modelTag = config.exactModelId || config.modelId;
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: modelTag,
        messages: [
          {
            role: 'system',
            content:
              'You are an authoritative legal evaluation AI assisting legal education research. Return ONLY a valid JSON object adhering strictly to the requested schema.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: config.temperature ?? 0.2,
        top_p: config.topP ?? 0.95,
        frequency_penalty: 0.1,
        presence_penalty: 0.1,
        max_tokens: config.maxOutputTokens ?? config.maxTokens ?? 2048,
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(isOllama ? 180000 : 60000),
    });
```

### 13.2 V1 $\to$ V2 Modification: Negation-Aware Contradiction Engine (REF-01)

**Before (V1)** — `checkpoints/v1-pre-v2-development/src_services_text-analysis.service.ts` (`analyzeSemantic`, lines 436–438):
```ts
    if (/\b(contributes? money to finance|lending money|loan|advance|financial accommodation)\b/i.test(lower) &&
        /\b(automatically becomes a partner|became partnership capital|is a general partner|created a partnership|makes?.*a partner)\b/i.test(lower)) {
      contradictionsOrUnsupportedClaims.push('Contradicts Article 1767 & 1769: Creditor advancing money or extending loans does not automatically become a partner.');
    }
```

**After (V2 & V3)** — `checkpoints/v2_final_research_freeze_20261122_reconciled/text-analysis.service.ts` (`analyzeSemantic`, lines 437–474):
```ts
    const sentences = trimmed.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

    const isPropositionRefutedOrNegated = (sentence: string, prohibitedPattern: RegExp): boolean => {
      if (/\b(is incorrect|incorrect to (claim|state|argue)|is unmeritorious|has no merit|is untenable|must fail|cannot be sustained|does not hold|is rejected|unfounded|baseless)\b/i.test(sentence)) {
        return true;
      }
      if (/\b(does not|did not|do not|never|cannot|neither|nor|without|fails? to|does not of itself|not of itself|not automatically|cannot demand|not entitled|not liable|not bound|no partnership|not formed|did not form|not a partner|never became)\b/i.test(sentence)) {
        if (!prohibitedPattern.source.includes('no separate existence') && !prohibitedPattern.source.includes('no partnership liability')) {
          return true;
        }
        if (/\b(does not erase|not true that|incorrect that|wrong that|unmeritorious to claim)\b/i.test(sentence)) {
          return true;
        }
      }
      return false;
    };

    const hasAffirmativeContradiction = (subjRegex: RegExp, predRegex: RegExp): boolean => {
      if (!subjRegex.test(lower) || !predRegex.test(lower)) return false;
      return sentences.some((s) => subjRegex.test(s) && predRegex.test(s) && !isPropositionRefutedOrNegated(s, predRegex));
    };
```

### 13.3 V1 $\to$ V2 Modification: Removal of Rigid Contradiction Caps (REF-03)

**Before (V1)** — `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts` (`evaluateAnswer`, lines 1160–1176):
```ts
      const contradictions = semanticAnalysis.contradictionsOrUnsupportedClaims || [];
      if (contradictions.length > 0) {
        const ruleCap = isDecimal ? 0.25 : Math.min(5, Math.round(weights.rule * 0.17));
        if (parsed.ruleScore > ruleCap) {
          parsed.ruleScore = ruleCap;
          parsed.reviewFlags.push('CONTRADICTION_PENALTY_APPLIED');
        }
        const appCap = isDecimal ? 0.50 : Math.min(10, Math.round(weights.application * 0.33));
        if (parsed.applicationScore > appCap) {
          parsed.applicationScore = appCap;
        }
      }
```

**After (V2 & V3)** — `checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts` (`evaluateAnswer`, lines 1181–1190):
```ts
      // REF-03: FLEXIBLE CONTRADICTION AUDIT (NO RIGID CAPS OR AUTOMATIC CLAMPS)
      const contradictions = semanticAnalysis.contradictionsOrUnsupportedClaims || [];
      if (contradictions.length > 0) {
        if (!parsed.reviewFlags) parsed.reviewFlags = [];
        parsed.reviewFlags.push('CONTRADICTION_AUDIT_NOTED');
        parsed.areasForImprovement.push(
          `Statutory Concordance Notice: Stated rule addresses statutory concepts with contradictions to RA 386 ground truth: ${contradictions[0]}`
        );
      }
```

### 13.4 V2 $\to$ V3 Modification: Score-First vs. Reason-First Chain-of-Thought Schema (REF-12)

**Before (V2 Score-First)** — `checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 730–736):
```json
{
  "formScore": <award decimal from 0.00 to 0.75>,
  "answerScore": <award decimal from 0.00 to 0.75>,
  "ruleScore": <award decimal from 0.00 to 1.50>,
  "applicationScore": <award decimal from 0.00 to 1.50>,
  "conclusionScore": <award decimal from 0.00 to 0.50>,
  "scoringBasis": "<write your overall evaluation rationale here>"
}
```

**After (V3 Reason-First)** — `checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts` (`buildPass2ScoringPrompt`, lines 669–692):
```json
{
  "legalAssessment": {
    "legalIssue": "<concise statement of the core legal issue presented by the scenario>",
    "studentStance": "<quote verbatim the student's stated legal stance from Answer Evidence, or 'NONE'>",
    "benchmarkStance": "<quote direct legal stance from the Reference Benchmark Answer>",
    "stanceCorrectness": "<CORRECT | LEGALLY_DEFENSIBLE_ALTERNATIVE | PARTIALLY_CORRECT | INCORRECT_INVERTED | ABSENT>",
    "stanceAnalysis": "<concise explanation comparing student stance with benchmark stance under governing law>",
    "governingDoctrinesPresent": ["<valid statutory doctrines / Civil Code requisites stated in Rule Evidence>"],
    "omittedOrContradictedDoctrines": ["<missing or contradicted statutory elements from ground truth checklist>"],
    "factualApplicationSynthesis": "<evaluation of factual syllogism...>",
    "conclusionAlignment": "<evaluation of final outcome...>"
  },
  "criterionReasoning": {
    "form": "...", "answer": "...", "rule": "...", "application": "...", "conclusion": "..."
  },
  "formScore": <0.00 to 0.75>, "answerScore": <0.00 to 0.75>,
  "ruleScore": <0.00 to 1.50 (not 0.75!)>, "applicationScore": <0.00 to 1.50 (not 0.75!)>,
  "conclusionScore": <0.00 to 0.50>
}
```

### 13.5 Lexical Analysis, Evidence Grounding Guard & ARAC Programmatic Summation

- **Lexical Analysis:** `src/services/text-analysis.service.ts` (`analyzeLexical`, lines 108–133) — multi-token word-boundary regex matching against `LEGAL_LEXICON` and question `statutoryElements`.
- **4-Tier Evidence Absence Guard:** `src/services/ai-evaluator.service.ts` (`evaluateAnswer`, lines 1326–1364) — zeroes criterion score strictly on `EVIDENCE_ABSENT` (`validatedEvidence.length === 0 && !semanticAnalysis.has*`), otherwise flags `UNRESOLVED_EXTRACTION_UNCERTAINTY`.
- **ARAC Clamping & Programmatic Summation:** `src/utils/scoring.ts` (`ATTORNEY_DECIMAL_MAX_POINTS` lines 61–70; `calculateStandardEvaluationScores` lines 263–298) and `src/services/ai-evaluator.service.ts` (`evaluateAnswer`, lines 1160–1164, 1369–1381) — guarantees `0` arithmetic/range violations across all 945 official evaluations.

### 13.6 QWK Rounding & Quadratic Weighting Procedure

**File:** `scratch/verify_all_stats.py` (lines 8–38; identical rounding rule in `src/utils/scoring.ts:578-592`):

```python
def round_for_qwk(val):
    floor = math.floor(val)
    frac = round((val - floor) * 1e6) / 1e6
    if frac <= 0.50:
        return max(0, min(5, int(floor)))
    else:
        return max(0, min(5, int(floor + 1)))

def calc_qwk(r1, r2):
    N = len(r1)
    K = 6
    O = np.zeros((K, K), dtype=float)
    r1_counts = np.zeros(K, dtype=float)
    r2_counts = np.zeros(K, dtype=float)
    for c1, c2 in zip(r1, r2):
        O[c1, c2] += 1
        r1_counts[c1] += 1
        r2_counts[c2] += 1
    max_diff_sq = 25.0
    num = sum((((i - j) ** 2) / max_diff_sq) * O[i, j] for i in range(K) for j in range(K))
    den = sum((((i - j) ** 2) / max_diff_sq) * ((r1_counts[i] * r2_counts[j]) / N) for i in range(K) for j in range(K))
    return 1.0 if den == 0 else 1.0 - (num / den)
```

---

## 14. Missing Evidence and Unverified Information

To preserve full academic transparency, the following items **could not be recovered** from project records and are explicitly marked **`Not verified`**:

| Unverified Item | Why Missing | Additional Records Needed to Verify |
| :--- | :--- | :--- |
| **Ollama Server Binary Version & Host GPU/CPU Specs** | Not logged in `evaluations.modelConfigSnapshot`, `audit_logs`, or execution audit logs. | Output of `ollama --version` and host hardware inventory recorded at runtime. |
| **Exact Model Weight Digests (`sha256`) & Quantization for `V1.0_RETEST`, V2, V3** | `V0` and legacy 100-pt `V1` logged `"quantization": "Q4_K_M"`, but `V1.0_RETEST`, V2, and V3 execution scripts omitted quantization and Ollama digest fields. | Output of `ollama list` / `ollama show <model> --modelfile` captured during Nov 13–24, 2026 runs. |
| **Runtime `top_k` and `num_ctx` Defaults** | `src/providers/openai-compatible.provider.ts` does not pass `top_k` or `num_ctx`; `v3_freeze_manifest.json` states `"contextWindowTokens": 4096` as documentation without payload enforcement. | Ollama Modelfiles for `llama3.2:3b`, `phi4-mini:3.8b`, and `gemma2:2b`. |
| **Random Seed (`seed`)** | Omitted from `OpenAICompatibleProvider.evaluatePrompt()`; sampling was non-seeded. | Not recoverable retroactively; would require explicit `seed` logging in future work. |
| **Database `refinement_logs` Rows** | SQLite table `refinement_logs` contains `0` rows; refinement provenance was instead recorded in `agent_versions.changelog` and `.planning/` markdown changelogs. | Already documented via `agent_versions.changelog` and `.planning/` artifacts; note explicitly in Chapter 2/3 that DB `refinement_logs` remained empty. |
| **Single-Factor Ablation Effects** | Refinements REF-01–REF-06 (V2) and REF-07–REF-12 (V3) were evaluated as bundled iteration releases on the official 105-response corpus, not ablated one-by-one. | Controlled single-change ablation runs (out of scope for this completed study; note as Future Work). |
| **Incremental Git Commits for Nov 2026 Iterations** | Git HEAD stopped at `264075f` (Oct 17, 2026); Nov 2026 changes were archived via `checkpoints/` and `backups/`. | Preserved SHA-256 checkpoint manifests serve as the authoritative substitute. |

---

## 15. Suggested Chapter 2 Methodology Additions

To ensure Chapter 2 accurately reflects the verified system and revised statistical protocol:

1. **System Architecture & Two-Pass Pipeline Specification:** Present the four verified pipeline stages—(1) Lexical Analysis (`TextAnalysisService.analyzeLexical`), (2) Rule-Based Semantic & Negation-Aware Contradiction Analysis (`TextAnalysisService.analyzeSemantic`), (3) Two-Pass Verbatim Evidence Grounding (`verifyStrictStudentSpan` + 4-tier `evidenceState` guard), and (4) Deterministic ARAC Scoring (`scoring.ts` clamping + programmatic summation + Zod schema validation).
2. **Exact Inference & Experimental Control Table:** Report the exact Ollama endpoint, model tags (`llama3.2:3b`, `phi4-mini:3.8b`, `gemma2:2b`), `max_tokens = 2048`, `frequency_penalty = 0.1`, `presence_penalty = 0.1`, `response_format = json_object`, and transparently disclose the `temperature`/`topP` shift from `0.10 / 0.90` in Official V1 (`V1.0_RETEST`) to `0.20 / 0.95` in Official V2 and V3, noting that `top_k`, `seed`, and `num_ctx` used Ollama defaults.
3. **Iterative Refinement Protocol (V1 $\to$ V2 $\to$ V3) Without Weight Retraining:** Explicitly document REF-01 through REF-06 (V1 $\to$ V2) and REF-07 through REF-12 + Proximity Context Optimization (V2 $\to$ V3), emphasizing symmetrical cross-model application, zero exposure of attorney scores during inference, and SHA-256 checkpoint governance.
4. **Revised Statistical Evaluation Protocol (QWK Only):** Define **Quadratic Weighted Cohen's Kappa (QWK)** as the sole inter-rater agreement statistic alongside descriptive statistics (Mean, Sample SD, Median, Min, Max, Sum). State explicitly the custom rounding rule (`.50` down, `> .50` up to ordered integer categories `0–5`), the quadratic weight formula $w_{ij} = (i-j)^2 / 25$, $N = 105$ paired observations, and Landis & Koch (1977) interpretation bands—removing all references to ICC and Spearman's $\rho$.

---

## 16. Suggested Chapter 3 Results and Analysis Structure

Organize Chapter 3 cleanly around verified, auditable evidence:

1. **Section 3.1 — Dataset Integrity & Preservation Baseline:** Summarize the 7 anonymized participants (`Student-01`–`Student-07`), 15 `TEST_1` RA 386 questions, 105 Attorney benchmark grades (`Sum = 460.93`, `Mean = 4.3898`, `SD = 0.5506`), 945 active official AI evaluations (`315 × 3` iterations), `0` arithmetic/range violations, and transparent disclosure of the 21 isolated pre-erratum `TEST1-Q06` V1 records.
2. **Section 3.2 — Iteration 1 (V1) Baseline Results & Error Diagnosis:** Present V1 Means, SDs, criterion means, mode clustering (`3.76` Llama, `3.50` Gemma), QWK (`0.1042`, `0.1317`, `0.0470`), and verified V1 anomaly counts (`44` `EVIDENCE_GROUNDING_FAILURE`, `21` `CONTRADICTION_PENALTY_APPLIED`).
3. **Section 3.3 — Iteration 2 (V2) Refinements, Results & Residual Defects:** Document REF-01–REF-06, report V2 descriptive stats and QWK (`0.0438`, `0.1330`, `0.0037`), and explain the key empirical insight: eliminating V1 penalties raised mean scores closer to the Attorney benchmark **without** improving agreement because of mode collapse (`77/105` Llama at `4.45`; `103/105` Gemma at `3.50`; `65/105` Phi at `5.00`), retained V1 banded DB rubric text, and Score-First sycophancy.
4. **Section 3.4 — Iteration 3 (V3) Refinements, Final Results & Contingency Analysis:** Document REF-07–REF-12 and Proximity Context Optimization, present V3 Means, SDs, criterion means, QWK (`0.3820`, `0.3143`, `0.1975`), and the **database-verified V3 contingency matrices** (Section 11.3), contrasting Llama 3.2's full-range discrimination (`0.20–5.00`) against Phi-4-mini's and Gemma 2's persistent `4.00` ceiling.
5. **Section 3.5 — Longitudinal QWK Progression & Final Agent Selection:** Present the three-iteration QWK trajectory table (Section 11.2), justify selecting **V3 Meta Llama 3.2 3B (`QWK = 0.3820`, Fair agreement)** as the strongest prototype agent under the sole agreement metric, and highlight the divergence between score-level closeness and categorical agreement.
6. **Section 3.6 — Technical Limitations & Research Prototype Boundaries:** Incorporate Section 12's verified limitations (compact-model ceilings, V1 $\to$ V2 hyperparameter shift, ground-truth skew / Kappa paradox, nested 7-student cohort, and academic prototype disclaimer).
