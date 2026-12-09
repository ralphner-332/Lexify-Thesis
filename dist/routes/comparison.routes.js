"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const comparison_controller_1 = require("../controllers/comparison.controller");
const model_comparison_controller_1 = require("../controllers/model-comparison.controller");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const router = (0, express_1.Router)();
// Multi-Level Model Comparison Endpoints
router.get('/filters', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_comparison_controller_1.ModelComparisonController.getFilters);
router.get('/question-level', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_comparison_controller_1.ModelComparisonController.getQuestionLevel);
router.get('/summative', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_comparison_controller_1.ModelComparisonController.getSummative);
router.get('/export-csv', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_comparison_controller_1.ModelComparisonController.exportCsv);
// Existing AI vs. Expert comparison matrix endpoint
router.get('/', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), comparison_controller_1.ComparisonController.getComparisons);
exports.default = router;
