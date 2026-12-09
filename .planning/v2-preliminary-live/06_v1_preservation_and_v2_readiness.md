# DOCUMENT F: V1 Preservation and V2 Readiness Verification

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Academic Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Subject Domain:** Commercial Law I — Philippine Partnership Law (*Republic Act No. 386*)  
**Verification Date:** 2026-11-21  

---

## 1. Research Protocol Invariant: Immutability of Historical Evidence

A foundational requirement of our empirical thesis methodology is the append-only preservation of all historical evaluation data. The 315 official Iteration 1 (V1) AI evaluation records and the 105 independent attorney benchmark evaluations constitute baseline research evidence. Under no circumstances may they be modified, overwritten, or deleted.

This verification confirms the cryptographic, structural, and statistical integrity of all historical records during the implementation and live preliminary testing of Iteration 2 (V2).

---

## 2. Quantitative Record Count Verification

Database queries executed on the active production database (`prisma/dev.db`):

| Dataset Category | Dataset Type Identifier | Expected Count | Verified Observed Count | Invariance Status |
| :--- | :--- | :--- | :--- | :--- |
| **Official V1 Retest (Net Active)** | `OFFICIAL_STUDENT_RETEST` | 315 (105 / model) | **315** (105 Model A, 105 Model B, 105 Model C) | **100% PRESERVED** |
| **Historical V1 Superseded Records** | `OFFICIAL_STUDENT_RETEST` (Superseded) | 21 (Q06 regrades) | **21** | **100% PRESERVED** |
| **Independent Attorney Benchmark** | Table `expert_evaluations` | 105 | **105** | **100% PRESERVED** |
| **Original Student Evaluation (Baseline)** | `OFFICIAL_STUDENT_EVALUATION` | 315 | **315** | **100% PRESERVED** |
| **Preliminary Calibration Evaluations** | `PRELIMINARY_CALIBRATION` | 45 | **45** | **100% PRESERVED** |
| **Official Iteration 2 Evaluations** | `OFFICIAL_STUDENT_V2` | 0 | **0** | **ZERO CONTAMINATION** |

---

## 3. Cryptographic Verification & Backup Manifest

Prior to V2 development and live testing, dual physical backups were created via native SQLite online backup (`sqlite3 .backup`) and verified for integrity:

1. **Primary Checkpoint Backup:**
   - **Path:** `D:\Test\Lexify-Thesis\checkpoints\v1-pre-v2-development\dev.db.bak_v2_start`
   - **SHA-256 Checksum:** `7b305ab9c9fb74aac142913d4841c3377e5f9453152d6bc96e534618b9ffd1a9`
   - **Integrity Status:** `PRAGMA integrity_check` = `ok`

2. **Secondary Checkpoint Backup:**
   - **Path:** `D:\Test\Lexify-Thesis\backups\LEXIFY_CHECKPOINT_2026-11-21_PRE_V2_DEVELOPMENT\dev.db`
   - **Integrity Status:** `PRAGMA integrity_check` = `ok`

3. **Active Database State:**
   - **Path:** `D:\Test\Lexify-Thesis\prisma\dev.db`
   - **SHA-256 Checksum at Checkpoint:** `fc762806cac1a37c5ed83c91421d4979b912b4bcb07f4fb3b937696657f4f661`
   - **V1 Active Records Hash:** `c4585b72484714853bcf9df39ce732e850a359f39dc8f9eb2fa66ea8693414a9`
   - **Attorney Records Hash:** `717be25cdd7c338e6e426964c56828d5c552c527785372bb78518b8904b1e7e0`
   - **Current Integrity Status:** `PRAGMA integrity_check` = `ok`

---

## 4. Source Code Baseline Preservation

The full V1 implementation state of all core scoring and evaluation services was snapshotted into `checkpoints/v1-pre-v2-development/`:
- `text-analysis.service.ts.v1_snapshot`
- `ai-evaluator.service.ts.v1_snapshot`
- `scoring.ts.v1_snapshot`
- `rubric.service.ts.v1_snapshot`
- `agent-version.service.ts.v1_snapshot`
- `model-config.service.ts.v1_snapshot`

---

## 5. Live Test Isolation Guarantee

- **Zero Database Contamination:** The 36 live preliminary evaluations are executed using an isolated evaluation harness (`scripts/run-live-preliminary-v2-suite.ts`).
- **File System Persistence:** All synthetic test results are persisted exclusively in JSON format at `.planning/v2-preliminary-live/02_live_evaluation_results.json`.
- **Database Safety:** Zero synthetic records or test evaluations have been or will be inserted into the production tables (`evaluations`, `expert_evaluations`, `student_answer_drafts`, or `assessment_sessions`).
