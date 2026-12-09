"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderFactory = void 0;
const gemini_provider_1 = require("./gemini.provider");
const openai_compatible_provider_1 = require("./openai-compatible.provider");
class ProviderFactory {
    static geminiProvider = new gemini_provider_1.GeminiProvider();
    static openAICompatibleProvider = new openai_compatible_provider_1.OpenAICompatibleProvider();
    static getProvider(providerName) {
        const normalized = (providerName || '').toLowerCase().trim();
        if (normalized === 'google' || normalized === 'gemini') {
            return this.geminiProvider;
        }
        if (normalized === 'openrouter' ||
            normalized === 'openai' ||
            normalized === 'groq' ||
            normalized === 'mistral' ||
            normalized === 'together' ||
            normalized === 'deepinfra' ||
            normalized === 'custom' ||
            normalized === 'ollama') {
            return this.openAICompatibleProvider;
        }
        // Default fallback to OpenAI-compatible interface for standard chat completion endpoints
        return this.openAICompatibleProvider;
    }
}
exports.ProviderFactory = ProviderFactory;
