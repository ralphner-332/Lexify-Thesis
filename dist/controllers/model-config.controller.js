"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModelConfigController = void 0;
const model_config_service_1 = require("../services/model-config.service");
class ModelConfigController {
    static async getAll(req, res) {
        try {
            const configs = await model_config_service_1.ModelConfigService.getAllModelConfigs();
            res.json({ success: true, data: configs });
        }
        catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
    static async getBySlot(req, res) {
        try {
            const { slot } = req.params;
            const config = await model_config_service_1.ModelConfigService.getModelConfigBySlot(slot);
            if (!config) {
                res.status(404).json({ success: false, message: `Model slot ${slot} not found.` });
                return;
            }
            res.json({ success: true, data: config });
        }
        catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
    static async update(req, res) {
        try {
            const { slot } = req.params;
            const adminUserId = req.user?.id;
            const updated = await model_config_service_1.ModelConfigService.updateModelConfig(slot, req.body, adminUserId);
            res.json({ success: true, message: 'Model configuration updated.', data: updated });
        }
        catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    }
    static async setResearchLock(req, res) {
        try {
            const { isLocked } = req.body;
            const adminUserId = req.user?.id;
            const updated = await model_config_service_1.ModelConfigService.setGlobalResearchLock(Boolean(isLocked), adminUserId);
            res.json({
                success: true,
                message: isLocked ? 'Research models locked for data collection.' : 'Research models unlocked.',
                data: updated,
            });
        }
        catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    }
    static async getSettings(req, res) {
        try {
            const settings = await model_config_service_1.ModelConfigService.getSystemSettings();
            res.json({ success: true, data: settings });
        }
        catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
    static async updateSettings(req, res) {
        try {
            const adminUserId = req.user?.id;
            const updated = await model_config_service_1.ModelConfigService.updateSystemSettings(req.body, adminUserId);
            res.json({ success: true, message: 'System settings updated.', data: updated });
        }
        catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    }
    static async publishTestSet(req, res) {
        try {
            const { testSet } = req.body;
            const adminUserId = req.user?.id;
            const updated = await model_config_service_1.ModelConfigService.publishTestSet(testSet, adminUserId);
            res.json({ success: true, message: `Test set ${testSet} published successfully.`, data: updated });
        }
        catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    }
    static async archiveTestSet(req, res) {
        try {
            const { testSet } = req.body;
            const adminUserId = req.user?.id;
            const updated = await model_config_service_1.ModelConfigService.archiveTestSet(testSet, adminUserId);
            res.json({ success: true, message: `Test set ${testSet} archived successfully.`, data: updated });
        }
        catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    }
    static async draftTestSet(req, res) {
        try {
            const { testSet } = req.body;
            const adminUserId = req.user?.id;
            const updated = await model_config_service_1.ModelConfigService.draftTestSet(testSet, adminUserId);
            res.json({ success: true, message: `Test set ${testSet} marked as draft.`, data: updated });
        }
        catch (error) {
            res.status(400).json({ success: false, message: error.message });
        }
    }
}
exports.ModelConfigController = ModelConfigController;
