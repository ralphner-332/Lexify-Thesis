"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const agreement_analysis_controller_1 = require("../controllers/agreement-analysis.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateToken, agreement_analysis_controller_1.AgreementAnalysisController.getAnalysis);
exports.default = router;
