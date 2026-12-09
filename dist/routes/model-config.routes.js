"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const model_config_controller_1 = require("../controllers/model-config.controller");
const auth_1 = require("../middleware/auth");
const rbac_1 = require("../middleware/rbac");
const router = (0, express_1.Router)();
// Global System Settings (Student Display Model & Accuracy Level)
router.get('/settings/system', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN', 'STUDENT'), model_config_controller_1.ModelConfigController.getSettings);
router.put('/settings/system', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.updateSettings);
router.post('/settings/publish-test-set', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.publishTestSet);
router.post('/settings/archive-test-set', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.archiveTestSet);
router.post('/settings/draft-test-set', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.draftTestSet);
// Researcher Admin endpoints for Model A, B, C configuration
router.get('/', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.getAll);
router.get('/:slot', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.getBySlot);
router.put('/:slot', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.update);
router.post('/lock', auth_1.authenticateToken, (0, rbac_1.requireRole)('ADMIN'), model_config_controller_1.ModelConfigController.setResearchLock);
exports.default = router;
