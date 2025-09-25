"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GLMCore = void 0;
const events_1 = require("events");
const chalk_1 = __importDefault(require("chalk"));
const SessionManager_1 = require("../session/SessionManager");
const ContextManager_1 = require("../context/ContextManager");
const AIManager_1 = require("../ai/AIManager");
const ToolsManager_1 = require("../tools/ToolsManager");
const ConfigManager_1 = require("../config/ConfigManager");
const Logger_1 = require("../utils/Logger");
class GLMCore extends events_1.EventEmitter {
    constructor() {
        super();
        this.currentSession = null;
        this.logger = new Logger_1.Logger('GLMCore');
        this.config = new ConfigManager_1.ConfigManager();
        this.sessionManager = new SessionManager_1.SessionManager();
        this.contextManager = new ContextManager_1.ContextManager();
        this.aiManager = new AIManager_1.AIManager();
        this.toolsManager = new ToolsManager_1.ToolsManager();
    }
    async initialize() {
        try {
            this.logger.info('Initializing GLM Core...');
            // Initialize configuration
            await this.config.initialize();
            // Initialize AI manager
            const aiModel = this.config.get('ai.model');
            const aiApiKey = this.config.get('ai.apiKey');
            await this.aiManager.initialize(aiModel, aiApiKey);
            // Initialize session manager
            await this.sessionManager.initialize();
            // Initialize context manager
            await this.contextManager.initialize();
            // Initialize tools manager
            await this.toolsManager.initialize();
            this.logger.info('GLM Core initialized successfully');
            this.emit('initialized');
        }
        catch (error) {
            this.logger.error('Failed to initialize GLM Core:', error);
            throw error;
        }
    }
    async startNewSession(sessionName, model) {
        try {
            const name = sessionName || `session_${Date.now()}`;
            const aiModel = model || this.config.get('ai.defaultModel', 'gpt-4');
            this.logger.info(`Starting new session: ${name}`);
            // Create new session
            const session = await this.sessionManager.createSession(name, aiModel);
            this.currentSession = session.id;
            // Initialize context for session
            await this.contextManager.createContext(session.id);
            console.log(chalk_1.default.green(`✅ Session '${name}' started with model ${aiModel}`));
            // Start interactive mode
            await this.startInteractiveMode(session.id);
        }
        catch (error) {
            this.logger.error('Failed to start new session:', error);
            throw error;
        }
    }
    async continueLastSession() {
        try {
            const lastSession = await this.sessionManager.getLastSession();
            if (!lastSession) {
                console.log(chalk_1.default.yellow('⚠️  No previous sessions found'));
                return;
            }
            this.logger.info(`Continuing last session: ${lastSession.name}`);
            this.currentSession = lastSession.id;
            console.log(chalk_1.default.green(`✅ Continuing session: ${lastSession.name}`));
            // Load context
            const context = await this.contextManager.loadContext(lastSession.id);
            // Start interactive mode
            await this.startInteractiveMode(lastSession.id, context);
        }
        catch (error) {
            this.logger.error('Failed to continue last session:', error);
            throw error;
        }
    }
    async loadSession(sessionName) {
        try {
            const session = await this.sessionManager.getSession(sessionName);
            if (!session) {
                console.log(chalk_1.default.red(`❌ Session '${sessionName}' not found`));
                return;
            }
            this.logger.info(`Loading session: ${sessionName}`);
            this.currentSession = session.id;
            // Load context
            const context = await this.contextManager.loadContext(session.id);
            console.log(chalk_1.default.green(`✅ Session '${sessionName}' loaded`));
            // Start interactive mode
            await this.startInteractiveMode(session.id, context);
        }
        catch (error) {
            this.logger.error('Failed to load session:', error);
            throw error;
        }
    }
    async startInteractiveMode(sessionId, context) {
        console.log(chalk_1.default.blue('\n💬 Starting interactive mode...'));
        console.log(chalk_1.default.gray('Type "exit" to end session, "help" for commands\n'));
        const readline = require('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            prompt: chalk_1.default.cyan('glm> ')
        });
        rl.prompt();
        rl.on('line', async (input) => {
            const command = input.trim();
            if (command === 'exit') {
                await this.endSession(sessionId);
                rl.close();
                return;
            }
            if (command === 'help') {
                this.showHelp();
                rl.prompt();
                return;
            }
            if (command === 'clear') {
                console.clear();
                rl.prompt();
                return;
            }
            if (command.startsWith('/')) {
                await this.handleSlashCommand(command, sessionId);
                rl.prompt();
                return;
            }
            // Process as AI conversation
            try {
                await this.processUserInput(sessionId, command);
            }
            catch (error) {
                console.log(chalk_1.default.red('❌ Error:'), error instanceof Error ? error.message : String(error));
            }
            rl.prompt();
        });
        rl.on('close', () => {
            console.log(chalk_1.default.blue('\n👋 Session ended'));
            process.exit(0);
        });
    }
    async processUserInput(sessionId, input) {
        console.log(chalk_1.default.gray('🤔 Thinking...'));
        try {
            // Get current context
            const context = await this.contextManager.getContext(sessionId);
            // Add user message to context
            await this.contextManager.addMessage(sessionId, 'user', input);
            // Get AI response
            const response = await this.aiManager.generateResponse(input, context);
            const responseContent = response.content;
            // Add AI response to context
            await this.contextManager.addMessage(sessionId, 'assistant', responseContent);
            // Display response
            console.log(chalk_1.default.green('🤖:'), responseContent);
            // Compress context if needed
            await this.contextManager.compressContext(sessionId);
        }
        catch (error) {
            this.logger.error('Error processing user input:', error);
            throw error;
        }
    }
    async handleSlashCommand(command, sessionId) {
        const [cmd, ...args] = command.slice(1).split(' ');
        switch (cmd) {
            case 'save':
                await this.sessionManager.saveSession(sessionId);
                console.log(chalk_1.default.green('✅ Session saved'));
                break;
            case 'context':
                const contextSize = await this.contextManager.getContextSize(sessionId);
                console.log(chalk_1.default.blue(`📊 Context size: ${contextSize} tokens`));
                break;
            case 'model':
                if (args[0]) {
                    await this.aiManager.switchModel(args[0]);
                    console.log(chalk_1.default.green(`✅ Switched to model: ${args[0]}`));
                }
                else {
                    const currentModel = await this.aiManager.getCurrentModel();
                    console.log(chalk_1.default.blue(`🤖 Current model: ${currentModel}`));
                }
                break;
            case 'tools':
                if (args[0] === 'exec' && args[1]) {
                    const result = await this.toolsManager.executeCommand(args.slice(1).join(' '));
                    console.log(chalk_1.default.yellow('🔧 Tool result:'), result);
                }
                else {
                    console.log(chalk_1.default.blue('🔧 Available tools: exec, ls, cat, grep, find'));
                }
                break;
            case 'export':
                const format = args[0] || 'md';
                await this.sessionManager.exportSession(sessionId, format);
                console.log(chalk_1.default.green(`✅ Session exported as ${format.toUpperCase()}`));
                break;
            default:
                console.log(chalk_1.default.yellow('❓ Unknown command. Available: save, context, model, tools, export'));
        }
    }
    async endSession(sessionId) {
        try {
            await this.sessionManager.saveSession(sessionId);
            await this.contextManager.saveContext(sessionId);
            console.log(chalk_1.default.green('✅ Session ended and saved'));
        }
        catch (error) {
            this.logger.error('Error ending session:', error);
        }
    }
    showHelp() {
        console.log(chalk_1.default.blue('\n📚 Available Commands:'));
        console.log('  exit        - End the session');
        console.log('  help        - Show this help');
        console.log('  clear       - Clear screen');
        console.log('  /save       - Save current session');
        console.log('  /context    - Show context size');
        console.log('  /model      - Show or change AI model');
        console.log('  /tools exec  - Execute Linux command');
        console.log('  /export     - Export session');
    }
    async executeCommand(command) {
        try {
            console.log(chalk_1.default.gray(`🔧 Executing: ${command}`));
            const result = await this.toolsManager.executeCommand(command);
            console.log(chalk_1.default.yellow('Result:'));
            console.log(result);
        }
        catch (error) {
            console.log(chalk_1.default.red('❌ Command execution failed:'), error instanceof Error ? error.message : String(error));
        }
    }
    async getStatus() {
        const apiStatus = await this.aiManager.checkConnection();
        const dbStatus = await this.sessionManager.checkConnection();
        const sessionCount = await this.sessionManager.getSessionCount();
        const currentModel = await this.aiManager.getCurrentModel();
        const memoryUsage = process.memoryUsage().heapUsed / 1024 / 1024;
        return {
            api: apiStatus,
            database: dbStatus,
            sessionCount,
            currentModel,
            memoryUsage: Math.round(memoryUsage)
        };
    }
}
exports.GLMCore = GLMCore;
