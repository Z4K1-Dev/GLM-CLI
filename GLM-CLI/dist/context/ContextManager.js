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
exports.ContextManager = void 0;
const events_1 = require("events");
const Logger_1 = require("../utils/Logger");
class ContextManager extends events_1.EventEmitter {
    constructor() {
        super();
        this.contexts = new Map();
        this.maxTokens = 4000;
        this.compressionThreshold = 3500;
        this.logger = new Logger_1.Logger('ContextManager');
    }
    async initialize() {
        try {
            this.logger.info('Initializing Context Manager...');
            // Load configuration
            this.maxTokens = parseInt(process.env.AI_MAX_TOKENS || '4000');
            this.compressionThreshold = Math.floor(this.maxTokens * 0.85);
            this.logger.info('Context Manager initialized successfully');
        }
        catch (error) {
            this.logger.error('Failed to initialize Context Manager:', error);
            throw error;
        }
    }
    async createContext(sessionId) {
        try {
            const contextData = {
                sessionId,
                messages: [],
                metadata: {
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    totalTokens: 0,
                    compressed: false
                }
            };
            this.contexts.set(sessionId, contextData);
            this.logger.info(`Created context for session: ${sessionId}`);
            this.emit('contextCreated', sessionId);
        }
        catch (error) {
            this.logger.error('Failed to create context:', error);
            throw error;
        }
    }
    async loadContext(sessionId) {
        try {
            let context = this.contexts.get(sessionId);
            if (!context) {
                // Try to load from persistent storage
                const loadedContext = await this.loadFromStorage(sessionId);
                if (loadedContext) {
                    this.contexts.set(sessionId, loadedContext);
                    context = loadedContext;
                    this.logger.info(`Loaded context from storage for session: ${sessionId}`);
                }
                else {
                    throw new Error(`Context not found for session: ${sessionId}`);
                }
            }
            return context;
        }
        catch (error) {
            this.logger.error('Failed to load context:', error);
            throw error;
        }
    }
    async getContext(sessionId) {
        try {
            const context = await this.loadContext(sessionId);
            return context.messages;
        }
        catch (error) {
            this.logger.error('Failed to get context:', error);
            throw error;
        }
    }
    async addMessage(sessionId, role, content) {
        try {
            const context = await this.loadContext(sessionId);
            const message = {
                role,
                content,
                timestamp: new Date(),
                tokens: this.estimateTokens(content)
            };
            context.messages.push(message);
            context.metadata.totalTokens += message.tokens || 0;
            context.metadata.updatedAt = new Date();
            this.logger.debug(`Added ${role} message to context: ${sessionId}`);
            this.emit('messageAdded', { sessionId, message });
        }
        catch (error) {
            this.logger.error('Failed to add message to context:', error);
            throw error;
        }
    }
    async getContextSize(sessionId) {
        try {
            const context = await this.loadContext(sessionId);
            return context.metadata.totalTokens;
        }
        catch (error) {
            this.logger.error('Failed to get context size:', error);
            throw error;
        }
    }
    async compressContext(sessionId) {
        try {
            const context = await this.loadContext(sessionId);
            if (context.metadata.totalTokens < this.compressionThreshold) {
                return; // No compression needed
            }
            this.logger.info(`Compressing context for session: ${sessionId} (${context.metadata.totalTokens} tokens)`);
            // Generate summary of recent conversation
            const summary = await this.generateSummary(context.messages);
            // Keep recent messages and older important ones
            const compressedMessages = await this.selectImportantMessages(context.messages, summary);
            // Update context
            context.messages = compressedMessages;
            context.summary = summary;
            context.metadata.compressed = true;
            context.metadata.updatedAt = new Date();
            // Recalculate token count
            context.metadata.totalTokens = context.messages.reduce((total, msg) => total + (msg.tokens || 0), 0);
            this.logger.info(`Context compressed: ${context.metadata.totalTokens} tokens remaining`);
            this.emit('contextCompressed', { sessionId, originalTokens: context.metadata.totalTokens, compressedTokens: context.metadata.totalTokens });
        }
        catch (error) {
            this.logger.error('Failed to compress context:', error);
            throw error;
        }
    }
    async saveContext(sessionId) {
        try {
            const context = this.contexts.get(sessionId);
            if (!context) {
                throw new Error(`Context not found for session: ${sessionId}`);
            }
            await this.saveToStorage(sessionId, context);
            this.logger.info(`Saved context for session: ${sessionId}`);
            this.emit('contextSaved', sessionId);
        }
        catch (error) {
            this.logger.error('Failed to save context:', error);
            throw error;
        }
    }
    async searchContext(sessionId, query, limit = 5) {
        try {
            // Fallback to simple keyword search
            const context = await this.loadContext(sessionId);
            const queryLower = query.toLowerCase();
            return context.messages
                .filter(msg => msg.content.toLowerCase().includes(queryLower))
                .slice(-limit)
                .reverse();
        }
        catch (error) {
            this.logger.error('Failed to search context:', error);
            throw error;
        }
    }
    async clearContext(sessionId) {
        try {
            const context = this.contexts.get(sessionId);
            if (context) {
                context.messages = [];
                context.summary = undefined;
                context.metadata.totalTokens = 0;
                context.metadata.compressed = false;
                context.metadata.updatedAt = new Date();
                this.logger.info(`Cleared context for session: ${sessionId}`);
                this.emit('contextCleared', sessionId);
            }
        }
        catch (error) {
            this.logger.error('Failed to clear context:', error);
            throw error;
        }
    }
    async generateSummary(messages) {
        // Simple summarization - in production, you'd use AI for this
        const recentMessages = messages.slice(-10); // Last 10 messages
        const userMessages = recentMessages.filter(m => m.role === 'user');
        const assistantMessages = recentMessages.filter(m => m.role === 'assistant');
        return `Conversation summary: ${userMessages.length} user messages, ${assistantMessages.length} assistant responses. ` +
            `Topics discussed: ${this.extractTopics(recentMessages).join(', ')}. ` +
            `Last discussed: ${recentMessages[recentMessages.length - 1]?.content.substring(0, 100)}...`;
    }
    extractTopics(messages) {
        // Simple topic extraction - in production, use NLP
        const allText = messages.map(m => m.content).join(' ').toLowerCase();
        const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
        const words = allText.split(/\s+/).filter(word => word.length > 3 && !commonWords.includes(word));
        // Count word frequency
        const wordCount = {};
        words.forEach(word => {
            wordCount[word] = (wordCount[word] || 0) + 1;
        });
        // Return top 5 most frequent words
        return Object.entries(wordCount)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([word]) => word);
    }
    async selectImportantMessages(messages, summary) {
        // Keep system messages
        const systemMessages = messages.filter(m => m.role === 'system');
        // Keep recent messages (last 5)
        const recentMessages = messages.slice(-5);
        // Select important older messages based on keywords and length
        const olderMessages = messages.slice(0, -5);
        const importantOlder = olderMessages
            .filter(msg => {
            const content = msg.content.toLowerCase();
            // Keep messages with important keywords
            const importantKeywords = ['important', 'note', 'remember', 'key', 'summary', 'conclusion'];
            return importantKeywords.some(keyword => content.includes(keyword)) ||
                msg.content.length > 200; // Keep longer messages
        })
            .slice(-10); // Keep at most 10 important older messages
        return [...systemMessages, ...importantOlder, ...recentMessages];
    }
    estimateTokens(text) {
        // Rough token estimation (4 chars ≈ 1 token)
        return Math.ceil(text.length / 4);
    }
    async loadFromStorage(sessionId) {
        try {
            const fs = await Promise.resolve().then(() => __importStar(require('fs')));
            const path = await Promise.resolve().then(() => __importStar(require('path')));
            const contextPath = path.join(process.cwd(), 'data', 'contexts', `${sessionId}.json`);
            if (fs.existsSync(contextPath)) {
                const data = fs.readFileSync(contextPath, 'utf8');
                const parsed = JSON.parse(data);
                // Convert timestamp strings back to Date objects
                parsed.messages.forEach((msg) => {
                    msg.timestamp = new Date(msg.timestamp);
                });
                parsed.metadata.createdAt = new Date(parsed.metadata.createdAt);
                parsed.metadata.updatedAt = new Date(parsed.metadata.updatedAt);
                return parsed;
            }
            return null;
        }
        catch (error) {
            this.logger.error('Failed to load context from storage:', error);
            return null;
        }
    }
    async saveToStorage(sessionId, context) {
        try {
            const fs = await Promise.resolve().then(() => __importStar(require('fs')));
            const path = await Promise.resolve().then(() => __importStar(require('path')));
            const dataDir = path.join(process.cwd(), 'data', 'contexts');
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }
            const contextPath = path.join(dataDir, `${sessionId}.json`);
            const data = JSON.stringify(context, null, 2);
            fs.writeFileSync(contextPath, data);
        }
        catch (error) {
            this.logger.error('Failed to save context to storage:', error);
            throw error;
        }
    }
}
exports.ContextManager = ContextManager;
