#!/usr/bin/env node

const { program } = require('commander');
let chalk;
try {
  chalk = require('chalk');
} catch (e) {
  // Fallback if chalk is not available
  chalk = {
    cyan: (text) => text,
    yellow: (text) => text,
    green: (text) => text,
    red: (text) => text,
    blue: (text) => text
  };
}

const figlet = require('figlet');
const GLMCore = require('../src/glm-core');
const ConfigManager = require('../lib/config-manager');

// Display banner
console.log(chalk.cyan(figlet.textSync('GLM CLI', { horizontalLayout: 'full' })));
console.log(chalk.yellow('Advanced AI-powered coding assistant with root access\n'));

const configManager = new ConfigManager();
const glmCore = new GLMCore(configManager);

program
  .name('glm')
  .description('GLM CLI - Advanced AI-powered coding assistant')
  .version('1.0.0');

// Configure command
program
  .command('config')
  .description('Configure GLM CLI settings')
  .option('--api-key <key>', 'Set Z.ai API key')
  .option('--base-url <url>', 'Set Z.ai API base URL')
  .option('--model <model>', 'Set default model')
  .action(async (options) => {
    try {
      if (options.apiKey) {
        await configManager.setApiKey(options.apiKey);
        console.log(chalk.green('✓ API key configured successfully'));
      }
      if (options.baseUrl) {
        await configManager.setBaseUrl(options.baseUrl);
        console.log(chalk.green('✓ Base URL configured successfully'));
      }
      if (options.model) {
        await configManager.setModel(options.model);
        console.log(chalk.green('✓ Model configured successfully'));
      }
      
      if (!options.apiKey && !options.baseUrl && !options.model) {
        console.log(chalk.blue('Current configuration:'));
        console.log(JSON.stringify(await configManager.getConfig(), null, 2));
      }
    } catch (error) {
      console.error(chalk.red('Configuration error:'), error.message);
    }
  });

// Interactive mode
program
  .command('chat')
  .alias('c')
  .description('Start interactive chat mode')
  .action(async () => {
    try {
      await glmCore.startInteractiveMode();
    } catch (error) {
      console.error(chalk.red('Error starting chat mode:'), error.message);
    }
  });

// Execute command with AI assistance
program
  .command('exec')
  .alias('e')
  .description('Execute command with AI assistance')
  .argument('<command>', 'Command to execute')
  .option('--explain', 'Explain the command before execution')
  .option('--safe', 'Run in safe mode (ask for confirmation)')
  .action(async (command, options) => {
    try {
      await glmCore.executeCommand(command, options);
    } catch (error) {
      console.error(chalk.red('Command execution error:'), error.message);
    }
  });

// File operations
program
  .command('file')
  .alias('f')
  .description('File operations with AI assistance')
  .argument('<operation>', 'Operation: read, write, edit, create, delete')
  .argument('<path>', 'File path')
  .option('--content <content>', 'Content for write/edit operations')
  .option('--prompt <prompt>', 'AI prompt for file generation/modification')
  .action(async (operation, path, options) => {
    try {
      await glmCore.handleFileOperation(operation, path, options);
    } catch (error) {
      console.error(chalk.red('File operation error:'), error.message);
    }
  });

// Code analysis
program
  .command('analyze')
  .alias('a')
  .description('Analyze code or project')
  .argument('<path>', 'File or directory path')
  .option('--type <type>', 'Analysis type: security, performance, style, bugs')
  .action(async (path, options) => {
    try {
      await glmCore.analyzeCode(path, options);
    } catch (error) {
      console.error(chalk.red('Analysis error:'), error.message);
    }
  });

// Generate code
program
  .command('generate')
  .alias('g')
  .description('Generate code from prompt')
  .argument('<prompt>', 'Code generation prompt')
  .option('--language <lang>', 'Target programming language')
  .option('--output <file>', 'Output file path')
  .action(async (prompt, options) => {
    try {
      await glmCore.generateCode(prompt, options);
    } catch (error) {
      console.error(chalk.red('Code generation error:'), error.message);
    }
  });

// Root shell mode
program
  .command('root')
  .description('Start root shell mode with AI assistance')
  .action(async () => {
    try {
      await glmCore.startRootShell();
    } catch (error) {
      console.error(chalk.red('Root shell error:'), error.message);
    }
  });

// System administration
program
  .command('admin')
  .description('System administration tasks')
  .argument('<task>', 'Task: update, install, remove, configure, monitor')
  .argument('[target]', 'Target package/service')
  .action(async (task, target) => {
    try {
      await glmCore.handleAdminTask(task, target);
    } catch (error) {
      console.error(chalk.red('Admin task error:'), error.message);
    }
  });

program.parse();
