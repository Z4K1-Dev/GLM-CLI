"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIManager = void 0;
const events_1 = require("events");
const Logger_1 = require("../utils/Logger");
class AIManager extends events_1.EventEmitter {
    constructor() {
        super();
        this.logger = new Logger_1.Logger('AIManager');
        this.currentModel = 'gpt-4';
        this.models = new Map();
        this.apiKeys = new Map();
        this.initializeModels();
    }
    initializeModels() {
        // OpenAI Models
        this.models.set('gpt-4', {
            name: 'GPT-4',
            provider: 'openai',
            maxTokens: 8192,
            supportsStreaming: true,
            costPer1kTokens: 0.06
        });
        this.models.set('gpt-3.5-turbo', {
            name: 'GPT-3.5 Turbo',
            provider: 'openai',
            maxTokens: 4096,
            supportsStreaming: true,
            costPer1kTokens: 0.002
        });
        // GLM Models
        this.models.set('glm-4.5-air', {
            name: 'GLM-4.5-Air',
            provider: 'zai',
            maxTokens: 8192,
            supportsStreaming: true,
            costPer1kTokens: 0.05
        });
        // Anthropic Models
        this.models.set('claude-3', {
            name: 'Claude 3',
            provider: 'anthropic',
            maxTokens: 100000,
            supportsStreaming: true,
            costPer1kTokens: 0.015
        });
        this.models.set('claude-2', {
            name: 'Claude 2',
            provider: 'anthropic',
            maxTokens: 100000,
            supportsStreaming: true,
            costPer1kTokens: 0.01
        });
    }
    async initialize(model, apiKey, baseUrl) {
        try {
            this.currentModel = model;
            this.apiKeys.set(this.getModelProvider(model), apiKey);
            if (baseUrl) {
                this.baseUrl = baseUrl;
            }
            // Validate API key
            const isConnected = await this.checkConnection();
            if (!isConnected) {
                throw new Error('Failed to connect to AI service');
            }
            this.logger.info(`AI Manager initialized with model: ${model}`);
            this.emit('initialized', { model, provider: this.getModelProvider(model) });
        }
        catch (error) {
            this.logger.error('Failed to initialize AI Manager:', error);
            throw error;
        }
    }
    async generateResponse(prompt, context, options) {
        try {
            this.logger.debug('Generating AI response', { prompt: prompt.substring(0, 100), model: this.currentModel });
            const model = this.models.get(this.currentModel);
            if (!model) {
                throw new Error(`Unknown model: ${this.currentModel}`);
            }
            let response;
            switch (model.provider) {
                case 'openai':
                    response = await this.callOpenAI(prompt, context, options);
                    break;
                case 'anthropic':
                    response = await this.callAnthropic(prompt, context, options);
                    break;
                case 'zai':
                    response = await this.callZAI(prompt, context, options);
                    break;
                default:
                    throw new Error(`Unsupported provider: ${model.provider}`);
            }
            this.logger.info('AI response generated', {
                model: response.model,
                tokens: response.usage.totalTokens,
                cost: this.calculateCost(response.usage.totalTokens, model)
            });
            this.emit('response', response);
            return response;
        }
        catch (error) {
            this.logger.error('Failed to generate AI response:', error);
            throw error;
        }
    }
    async callOpenAI(prompt, context, options) {
        const apiKey = this.apiKeys.get('openai');
        if (!apiKey) {
            throw new Error('OpenAI API key not found');
        }
        const { OpenAI } = await Promise.resolve().then(() => __importStar(require('openai')));
        const openai = new OpenAI({
            apiKey: apiKey,
            baseURL: this.baseUrl
        });
        const messages = this.buildMessages(prompt, context);
        const completion = await openai.chat.completions.create({
            model: this.currentModel,
            messages: messages,
            max_tokens: options?.maxTokens || 4000,
            temperature: options?.temperature || 0.7,
            stream: options?.stream || false
        });
        return {
            content: completion.choices[0]?.message?.content || '',
            usage: {
                promptTokens: completion.usage?.prompt_tokens || 0,
                completionTokens: completion.usage?.completion_tokens || 0,
                totalTokens: completion.usage?.total_tokens || 0
            },
            model: this.currentModel,
            timestamp: new Date()
        };
    }
    async callAnthropic(prompt, context, options) {
        const apiKey = this.apiKeys.get('anthropic');
        if (!apiKey) {
            throw new Error('Anthropic API key not found');
        }
        const { Anthropic } = await Promise.resolve().then(() => __importStar(require('@anthropic-ai/sdk')));
        const anthropic = new Anthropic({
            apiKey: apiKey
        });
        const systemPrompt = this.buildSystemPrompt(context);
        const message = await anthropic.messages.create({
            model: this.currentModel,
            max_tokens: options?.maxTokens || 4000,
            temperature: options?.temperature || 0.7,
            system: systemPrompt,
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ]
        });
        return {
            content: message.content[0]?.text || '',
            usage: {
                promptTokens: message.usage?.input_tokens || 0,
                completionTokens: message.usage?.output_tokens || 0,
                totalTokens: (message.usage?.input_tokens || 0) + (message.usage?.output_tokens || 0)
            },
            model: this.currentModel,
            timestamp: new Date()
        };
    }
    async callZAI(prompt, context, options) {
        const apiKey = this.apiKeys.get('zai');
        if (!apiKey) {
            throw new Error('Z.AI API key not found');
        }
        const { OpenAI } = await Promise.resolve().then(() => __importStar(require('openai')));
        const zai = new OpenAI({
            apiKey: apiKey,
            baseURL: this.baseUrl
        });
        const messages = this.buildMessages(prompt, context);
        const completion = await zai.chat.completions.create({
            model: this.currentModel,
            messages: messages,
            max_tokens: options?.maxTokens || 4000,
            temperature: options?.temperature || 0.7,
            stream: options?.stream || false
        });
        return {
            content: completion.choices[0]?.message?.content || '',
            usage: {
                promptTokens: completion.usage?.prompt_tokens || 0,
                completionTokens: completion.usage?.completion_tokens || 0,
                totalTokens: completion.usage?.total_tokens || 0
            },
            model: this.currentModel,
            timestamp: new Date()
        };
    }
    buildMessages(prompt, context) {
        const messages = [];
        // Add system message if context provides it
        if (context?.systemPrompt) {
            messages.push({
                role: 'system',
                content: context.systemPrompt
            });
        }
        // Add conversation history
        if (context?.conversation && Array.isArray(context.conversation)) {
            context.conversation.forEach((msg) => {
                messages.push({
                    role: msg.role,
                    content: msg.content
                });
            });
        }
        // Add current prompt
        messages.push({
            role: 'user',
            content: prompt
        });
        return messages;
    }
    buildSystemPrompt(context) {
        if (context?.systemPrompt) {
            return context.systemPrompt;
        }
        // Default system prompt
        return `You are GLM, a helpful AI assistant. You are knowledgeable, friendly, and professional. 
You provide accurate and useful information while maintaining a conversational tone.
You have access to various tools and can help with a wide range of tasks including:
- Programming and technical assistance
- Analysis and problem-solving
- Creative writing and content generation
- Research and information gathering
- System administration and Linux commands

Always be helpful, accurate, and considerate in your responses.`;
    }
    async switchModel(modelName) {
        try {
            const model = this.models.get(modelName);
            if (!model) {
                throw new Error(`Unknown model: ${modelName}`);
            }
            const provider = model.provider;
            const apiKey = this.apiKeys.get(provider);
            if (!apiKey) {
                throw new Error(`API key not found for provider: ${provider}`);
            }
            // Test connection with new model
            this.currentModel = modelName;
            const isConnected = await this.checkConnection();
            if (!isConnected) {
                throw new Error(`Failed to connect with model: ${modelName}`);
            }
            this.logger.info(`Switched to model: ${modelName}`);
            this.emit('modelChanged', { model: modelName, provider });
        }
        catch (error) {
            this.logger.error('Failed to switch model:', error);
            throw error;
        }
    }
    async getCurrentModel() {
        return this.currentModel;
    }
    async getAvailableModels() {
        return Array.from(this.models.values());
    }
    async checkConnection() {
        try {
            const model = this.models.get(this.currentModel);
            if (!model) {
                return false;
            }
            const apiKey = this.apiKeys.get(model.provider);
            if (!apiKey) {
                return false;
            }
            // For OpenAI provider, check if we can create the client
            if (model.provider === 'openai') {
                const { OpenAI } = await Promise.resolve().then(() => __importStar(require('openai')));
                const openai = new OpenAI({
                    apiKey: apiKey,
                    baseURL: this.baseUrl
                });
                // Try to create a simple chat completion as a connection test
                await openai.chat.completions.create({
                    model: this.currentModel,
                    messages: [{ role: 'user', content: 'test' }],
                    max_tokens: 5
                });
                return true;
            }
            // For Anthropic provider
            if (model.provider === 'anthropic') {
                const { Anthropic } = await Promise.resolve().then(() => __importStar(require('@anthropic-ai/sdk')));
                const anthropic = new Anthropic({
                    apiKey: apiKey
                });
                // Try to create a simple message as a connection test
                await anthropic.messages.create({
                    model: this.currentModel,
                    max_tokens: 10,
                    messages: [{ role: 'user', content: 'test' }]
                });
                return true;
            }
            // For Z.AI provider
            if (model.provider === 'zai') {
                const { OpenAI } = await Promise.resolve().then(() => __importStar(require('openai')));
                const zai = new OpenAI({
                    apiKey: apiKey,
                    baseURL: this.baseUrl
                });
                // Try to create a simple chat completion as a connection test
                await zai.chat.completions.create({
                    model: this.currentModel,
                    messages: [{ role: 'user', content: 'test' }],
                    max_tokens: 5
                });
                return true;
            }
            return false;
        }
        catch (error) {
            this.logger.warn('Connection check failed:', error);
            return false;
        }
    }
    calculateCost(tokens, model) {
        return (tokens / 1000) * model.costPer1kTokens;
    }
    getModelProvider(modelName) {
        const model = this.models.get(modelName);
        return model?.provider || 'openai';
    }
    // Streaming support
    async generateResponseStream(prompt, context, options) {
        const model = this.models.get(this.currentModel);
        if (!model?.supportsStreaming) {
            throw new Error(`Model ${this.currentModel} does not support streaming`);
        }
        if (model.provider === 'openai') {
            return this.openAIStream(prompt, context, options);
        }
        else {
            throw new Error(`Streaming not implemented for provider: ${model.provider}`);
        }
    }
    async *openAIStream(prompt, context, options) {
        const apiKey = this.apiKeys.get('openai');
        if (!apiKey) {
            throw new Error('OpenAI API key not found');
        }
        const { OpenAI } = await Promise.resolve().then(() => __importStar(require('openai')));
        const openai = new OpenAI({
            apiKey: apiKey,
            baseURL: this.baseUrl
        });
        const messages = this.buildMessages(prompt, context);
        const stream = await openai.chat.completions.create({
            model: this.currentModel,
            messages: messages,
            max_tokens: options?.maxTokens || 4000,
            temperature: options?.temperature || 0.7,
            stream: true
        });
        for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
                yield content;
            }
        }
    }
    // Cost tracking
    async getUsageStats() {
        // This would typically track usage in a database
        // For now, return placeholder data
        return {
            totalTokens: 0,
            totalCost: 0,
            modelUsage: {}
        };
    }
    // Model capabilities
    async getModelCapabilities(modelName) {
        const model = this.models.get(modelName);
        if (!model) {
            throw new Error(`Unknown model: ${modelName}`);
        }
        return {
            maxTokens: model.maxTokens,
            supportsStreaming: model.supportsStreaming,
            supportsVision: ['gpt-4', 'glm-4.5-air', 'claude-3'].includes(modelName),
            supportsFunctions: model.provider === 'openai'
        };
    }
}
exports.AIManager = AIManager;
