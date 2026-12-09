"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const statistics_controller_1 = require("../controllers/statistics.controller");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const router = (0, express_1.Router)();
// Multi-Model Analytics (Meta Llama 3.1 8B vs Mistral 7B vs Gemma 2 9B)
router.get('/', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), statistics_controller_1.StatisticsController.getMultiModel);
router.get('/multi-model', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), statistics_controller_1.StatisticsController.getMultiModel);
// Backward-compatible route
router.get('/progression', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), statistics_controller_1.StatisticsController.getProgression);
exports.default = router;
