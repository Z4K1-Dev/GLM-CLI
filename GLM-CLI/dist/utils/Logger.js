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
exports.Logger = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
class Logger {
    constructor(serviceName, logLevel = 'info', logFile) {
        this.serviceName = serviceName;
        this.logLevel = logLevel;
        this.logFile = logFile;
    }
    shouldLog(level) {
        const levels = ['debug', 'info', 'warn', 'error'];
        const currentLevelIndex = levels.indexOf(this.logLevel);
        const messageLevelIndex = levels.indexOf(level);
        return messageLevelIndex >= currentLevelIndex;
    }
    formatMessage(level, message, data) {
        const timestamp = new Date().toISOString();
        const prefix = `[${timestamp}] [${level.toUpperCase()}] [${this.serviceName}]`;
        if (data) {
            return `${prefix} ${message}\n${JSON.stringify(data, null, 2)}`;
        }
        return `${prefix} ${message}`;
    }
    async writeToFile(formattedMessage) {
        if (!this.logFile)
            return;
        try {
            const logDir = path.dirname(this.logFile);
            await fs.mkdir(logDir, { recursive: true });
            await fs.appendFile(this.logFile, formattedMessage + '\n');
        }
        catch (error) {
            // Don't use logger here to avoid infinite recursion
            console.error('Failed to write to log file:', error);
        }
    }
    debug(message, data) {
        if (!this.shouldLog('debug'))
            return;
        const formattedMessage = this.formatMessage('debug', message, data);
        console.log(formattedMessage);
        this.writeToFile(formattedMessage);
    }
    info(message, data) {
        if (!this.shouldLog('info'))
            return;
        const formattedMessage = this.formatMessage('info', message, data);
        console.log(formattedMessage);
        this.writeToFile(formattedMessage);
    }
    warn(message, data) {
        if (!this.shouldLog('warn'))
            return;
        const formattedMessage = this.formatMessage('warn', message, data);
        console.warn(formattedMessage);
        this.writeToFile(formattedMessage);
    }
    error(message, error) {
        if (!this.shouldLog('error'))
            return;
        let formattedMessage;
        if (error) {
            formattedMessage = this.formatMessage('error', message, {
                message: error.message,
                stack: error.stack,
                ...error
            });
        }
        else {
            formattedMessage = this.formatMessage('error', message);
        }
        console.error(formattedMessage);
        this.writeToFile(formattedMessage);
    }
    setLevel(level) {
        this.logLevel = level;
        this.info(`Log level changed to ${level}`);
    }
    setLogFile(logFile) {
        this.logFile = logFile;
        this.info(`Log file set to ${logFile}`);
    }
    // Static methods for global logger
    static createGlobalLogger(serviceName, level = 'info', logFile) {
        return new Logger(serviceName, level, logFile);
    }
    // Utility method for HTTP request logging
    logRequest(method, url, statusCode, duration) {
        const message = `${method} ${url} - ${statusCode} (${duration}ms)`;
        if (statusCode >= 500) {
            this.error(message);
        }
        else if (statusCode >= 400) {
            this.warn(message);
        }
        else {
            this.debug(message);
        }
    }
    // Utility method for performance logging
    logPerformance(operation, duration) {
        const message = `Performance: ${operation} took ${duration}ms`;
        if (duration > 5000) {
            this.warn(message);
        }
        else if (duration > 1000) {
            this.info(message);
        }
        else {
            this.debug(message);
        }
    }
    // Utility method for memory usage logging
    logMemoryUsage(context) {
        const usage = process.memoryUsage();
        const message = context ? `Memory usage (${context})` : 'Memory usage';
        this.debug(message, {
            rss: `${Math.round(usage.rss / 1024 / 1024)}MB`,
            heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)}MB`,
            heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`,
            external: `${Math.round(usage.external / 1024 / 1024)}MB`
        });
    }
}
exports.Logger = Logger;
