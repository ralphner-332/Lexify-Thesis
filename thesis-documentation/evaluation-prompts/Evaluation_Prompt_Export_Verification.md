# Evaluation Prompt Export Verification Report

## 1. Purpose and Scope
This report verifies the completeness, source traceability, database alignment, and privacy compliance of the three exported evaluation prompt appendix files created for the thesis manuscript:
- `thesis-documentation/evaluation-prompts/Appendix_A_V1_Evaluation_Prompts.md`
- `thesis-documentation/evaluation-prompts/Appendix_B_V2_Evaluation_Prompts.md`
- `thesis-documentation/evaluation-prompts/Appendix_C_V3_Evaluation_Prompts.md`

All extractions were performed strictly in **read-only** mode. No application source code, database records, evaluation scores, rubrics, or historical checkpoints were modified.

---

## 2. Official Checkpoint Paths and Extracted Source Line Ranges

| Iteration | Official Checkpoint Directory | Manifest & SHA-256 Verification | Extracted Source Files & Exact Line Ranges |
| :--- | :--- | :--- | :--- |
| **V1** (`V1.0_RETEST`) | `checkpoints/v1-pre-v2-development/` | `v1_preservation_manifest.json` (`351f3943...bd7a1471`; `315` active V1 rows + `21` superseded Q06 rows) | `src/providers/openai-compatible.provider.ts` (`L40–64`)<br>`checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts` (`L336–757`, `L762–1451`)<br>`scripts/execute-official-test1-retest.ts` (`L188–196`)<br>`scripts/retest-q6-erratum.ts` (`L224–231`) |
| **V2** | `checkpoints/v2_final_research_freeze_20261122_reconciled/` | `manifest.json` (`57d3417d...575f236b`; `315` official V2 rows) | `src/providers/openai-compatible.provider.ts` (`L40–64`)<br>`checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts` (`L336–751`, `L756–1584`)<br>`checkpoints/v2_final_research_freeze_20261122_reconciled/execute-official-v2-evaluations.ts` (`L552–557`) |
| **V3** | `checkpoints/v3_final_research_freeze_20261124/` | `v3_freeze_manifest.json` (`494114f8...0b2b49eb`; `315` official V3 rows) | `src/providers/openai-compatible.provider.ts` (`L40–64`)<br>`checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts` (`L338–711`, `L717–1625`)<br>`checkpoints/v3_final_research_freeze_20261124/execute-official-v3-evaluations.ts` (`L533–539`) |

---

## 3. Database Instruction Sources Verified (`prisma/dev.db`)

| Iteration | Passed Into `${systemInstructions}` | Controlling Rubric Record (`rubrics.id`) | `${rubricDescription}` Injected in Pass 2? | Key Database Findings |
| :--- | :--- | :--- | :---: | :--- |
| **V1** | `rubrics['attorney-arac-v1-official'].scoringInstructions` | `attorney-arac-v1-official` (`3,148`-char snapshot) | **Yes** (`L639–640`) | Official V1 scripts (`execute-official-test1-retest.ts:192`, `retest-q6-erratum.ts:228`) passed `officialRubric.scoringInstructions` rather than `agent_versions.V1.systemInstructions`. Both are documented separately in Appendix A. |
| **V2** | `agent_versions` (`V2`, `2f254b86-9a95-4042-a3a0-19b9d2d3346a`) `.systemInstructions` | `attorney-arac-v2-official` (`3,148`-char snapshot) | **Yes** (`L631–632`) | Although V2 TypeScript instructions removed numeric bands, `attorney-arac-v2-official` in SQLite retained V1's banded `detailedInstructions` (including `"Contradictory rules capped at 0.25 max"`), which were injected via `${rubricDescription}`. Also, `V2.systemInstructions` principle 4 retained legacy `0-15/30/10` wording. |
| **V3** | `agent_versions` (`V3`, `aed0d284-c89e-4f94-bde7-85723f0a9615`) `.systemInstructions` | `attorney-arac-v3-official` (`10,423`-char snapshot) | **No (Removed)** | V3 removed the `${rubricDescription}` injection block from `buildPass2ScoringPrompt()`, updated `V3.systemInstructions` to continuous decimal scales (`0.00–0.75/1.50/0.50` + `NOT 0.75!`), and stored unbanded qualitative descriptors in `attorney-arac-v3-official`. |

---

## 4. List of Exported Prompt Components
Each of the three appendix files independently contains, in execution order:
1. Provider-level `role: "system"` JSON-only instruction (`OpenAICompatibleProvider.evaluatePrompt()`).
2. Complete Pass 1 verbatim evidence extraction prompt (`buildPass1ExtractionPrompt()`).
3. Complete conditional Pass 1 repair prompt (`buildPass1RepairPrompt()`).
4. Complete Pass 2 scoring prompt (`buildPass2ScoringPrompt()`), including:
   - Main template body with preserved dynamic placeholders (`${systemInstructions}`, `${accuracyLevel}`, `${question.*}`, `${formattedLegalSources}`, `${elementsList}`, `${variationsList}`, `${studentAnswerText}`, `${formatList(validatedEvidence.*)}`, `${contradictionSection}`).
   - Full expanded `${criterionSpecificInstructions}` (`isDecimal === true` Attorney ARAC decimal system).
   - Full expanded `${scoringFormulaInstructions}` (`isDecimal === true`).
   - Full required JSON output schema (Score-First in V1 and V2; Reason-First in V3).
   - Conditional Pass 2 retry mandate (`evaluateAnswer()`).
5. Verbatim database `agent_versions` and `rubrics` / `rubric_criteria` instructions.

---

## 5. Conditional Prompt Execution Rules Summary

| Conditional Prompt / Section | V1 Behavior | V2 Behavior | V3 Behavior |
| :--- | :--- | :--- | :--- |
| **Pass 1 Repair (`buildPass1RepairPrompt`)** | Triggers if `hasRawExtractedText && totalExtractedSpans === 0` (`L1047–1059`). | Triggers if `hasRawExtractedText && totalExtractedSpans === 0` (`L1069–1081`). | Triggers if `hasRawExtractedText && totalExtractedSpans === 0` (`L1030–1042`). |
| **Pass 2 `${contradictionSection}`** | Triggers if `contradictionsOrUnsupportedClaims.length > 0` (`7/105` responses = `21/315` runs). Mandates `0–0.25` Rule cap. | Triggers if `contradictionsOrUnsupportedClaims.length > 0` (`0/105` responses after `REF-01`). Softened to proportional guidance. | Triggers if `contradictionsOrUnsupportedClaims.length > 0` (`0/105` responses). Uses the softened proportional guidance introduced in V2. |
| **Pass 2 Retry (`retryPrompt` at `temp = 0.0`)** | Triggers if `(form===0 && answer===0 && rule===0 && totalExtractedSpans>0)` OR template echo regexes match (`L1090–1108`). | Triggers if `(form===0 && answer===0 && rule===0 && totalExtractedSpans>0)` OR template echo regexes match (`L1112–1130`). | Narrowed strictly to `isTemplateEcho || isMissingScores || isExplicitRefusal` (`L1073–1115`); logged `1` `DETERMINISTIC_RETRY_EXECUTED` event. |

*(Note: Deterministic TypeScript post-processing—such as `verifyStrictStudentSpan()`, the 4-tier `evidenceState` guard, V1's hardcoded `0.25`/`0.50` caps, and programmatic ARAC summation—did not modify LLM prompt strings and is distinguished accordingly.)*

---

## 6. Prompt Consistency Across Three AI Models
SQLite verification across all **945 active official evaluation records** (`315` V1, `315` V2, `315` V3) confirms **100% prompt, rubric, schema, and hyperparameter parity** across **Meta Llama 3.2 3B (`MODEL_A`)**, **Microsoft Phi-4-mini 3.8B (`MODEL_B`)**, and **Google Gemma 2 2B (`MODEL_C`)** within every iteration:
- Zero model-conditional prompt branches exist in `OpenAICompatibleProvider` or `AiEvaluatorService`.
- Within each iteration, all three models shared the exact same `agentVersionId`, `rubricId`, `rubricSnapshot` length (`3,148` chars in V1/V2; `10,423` chars in V3), `accuracyLevel` (`STANDARD`), and Ollama sampling settings (`0.1/0.9/2048` in V1; `0.2/0.95/2048` in V2/V3).

---

## 7. Completeness, Privacy, and Reconstruction Checks
- **Self-Contained Appendices:** Verified that none of the three appendix files substitute `"Same as V1"` or `"Identical to V2"` in place of complete prompt templates.
- **Placeholder & Schema Integrity:** Verified that dynamic template variables (`${...}`), `isDecimal` ARAC scoring blocks, and complete JSON schemas (Score-First in V1/V2; Reason-First in V3) are preserved verbatim.
- **Zero Student PII / Private Data:** Verified that no real student names, emails, or actual student essay responses appear in any of the exported files (examples inside Pass 1 instructions reference fictional scenario characters from the exam questions only).
- **Template Reconstruction vs. Runtime Logs:** Because `prisma/dev.db` does not store raw rendered prompt strings per evaluation row, the exported appendices represent **verified original prompt templates reconstructed directly from the frozen checkpoint source code and associated SQLite `agent_versions` and `rubrics` records**, rather than raw runtime prompt logs.
- **Missing / Unverifiable Runtime Metadata:** Runtime `top_k`, `num_ctx`, `seed`, Ollama server version, and model weight digests were not logged in `evaluations.modelConfigSnapshot`.
