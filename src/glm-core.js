const chalk = require('chalk');
const inquirer = require('inquirer');
const ora = require('ora');
const ZAIClient = require('../lib/zai-client');
const CommandExecutor = require('../lib/command-executor');
const FileOperations = require('../lib/file-operations');

class GLMCore {
  constructor(configManager) {
    this.configManager = configManager;
    this.config = null;
    this.zaiClient = null;
    this.commandExecutor = null;
    this.fileOperations = null;
  }

  async initialize() {
    try {
      this.config = await this.configManager.validateConfig();
      this.zaiClient = new ZAIClient(this.config);
      this.commandExecutor = new CommandExecutor(this.config, this.zaiClient);
      this.fileOperations = new FileOperations(this.config, this.zaiClient);
      
      console.log(chalk.green('✓ GLM CLI initialized successfully'));
    } catch (error) {
      console.error(chalk.red('Initialization failed:'), error.message);
      throw error;
    }
  }

  async startInteractiveMode() {
    await this.initialize();
    
    console.log(chalk.cyan('\n🤖 GLM CLI Interactive Mode'));
    console.log(chalk.yellow('Type "exit" or "quit" to exit\n'));

    while (true) {
      try {
        const { input } = await inquirer.prompt([
          {
            type: 'input',
            name: 'input',
            message: chalk.blue('GLM>'),
            prefix: ''
          }
        ]);

        const command = input.trim().toLowerCase();
        
        if (command === 'exit' || command === 'quit') {
          console.log(chalk.green('Goodbye! 👋'));
          break;
        }

        if (!command) {
          continue;
        }

        await this.processInteractiveCommand(command);
      } catch (error) {
        console.error(chalk.red('Error:'), error.message);
      }
    }
  }

  async processInteractiveCommand(command) {
    const spinner = ora('Processing...').start();
    
    try {
      // Simple command parsing
      if (command.startsWith('exec ')) {
        const cmd = command.substring(5);
        spinner.stop();
        await this.commandExecutor.executeCommand(cmd, { explain: true });
      } else if (command.startsWith('file ')) {
        const parts = command.substring(5).split(' ');
        const operation = parts[0];
        const path = parts[1];
        spinner.stop();
        await this.fileOperations.handleFileOperation(operation, path);
      } else if (command.startsWith('analyze ')) {
        const path = command.substring(8);
        spinner.stop();
        await this.fileOperations.analyzeCode(path);
      } else if (command.startsWith('generate ')) {
        const prompt = command.substring(9);
        spinner.stop();
        await this.generateCode(prompt);
      } else if (command === 'help') {
        spinner.stop();
        this.showInteractiveHelp();
      } else {
        // Treat as general chat
        const response = await this.zaiClient.chatCompletion([
          { role: 'user', content: command }
        ]);
        spinner.stop();
        console.log(chalk.cyan('🤖 AI Response:'));
        console.log(response.choices[0]?.message?.content || 'No response');
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('Error processing command:'), error.message);
    }
  }

  showInteractiveHelp() {
    console.log(chalk.cyan('\n📖 Interactive Mode Commands:'));
    console.log(chalk.yellow('  exec <command>     - Execute a command with AI assistance'));
    console.log(chalk.yellow('  file <op> <path>   - File operations (read, write, edit, create, delete)'));
    console.log(chalk.yellow('  analyze <path>     - Analyze code in file'));
    console.log(chalk.yellow('  generate <prompt>   - Generate code from prompt'));
    console.log(chalk.yellow('  help               - Show this help message'));
    console.log(chalk.yellow('  exit/quit          - Exit interactive mode'));
    console.log(chalk.yellow('  <any text>         - Chat with AI'));
    console.log();
  }

  async executeCommand(command, options = {}) {
    await this.initialize();
    await this.commandExecutor.executeCommand(command, options);
  }

  async handleFileOperation(operation, path, options = {}) {
    await this.initialize();
    await this.fileOperations.handleFileOperation(operation, path, options);
  }

  async analyzeCode(path, options = {}) {
    await this.initialize();
    const analysisType = options.type || 'general';
    await this.fileOperations.analyzeCode(path, analysisType);
  }

  async generateCode(prompt, options = {}) {
    await this.initialize();
    
    const spinner = ora('Generating code...').start();
    
    try {
      const language = options.language || 'javascript';
      const code = await this.zaiClient.generateCode(prompt, language);
      
      spinner.stop();
      
      console.log(chalk.cyan('\n💻 Generated Code:'));
      console.log('─'.repeat(50));
      console.log(code);
      console.log('─'.repeat(50));

      if (options.output) {
        await this.fileOperations.writeFile(options.output, code);
      }

      return { success: true, code };
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('Code generation failed:'), error.message);
      throw error;
    }
  }

  async startRootShell() {
    await this.initialize();
    await this.commandExecutor.startRootShell();
  }

  async handleAdminTask(task, target = '') {
    await this.initialize();
    await this.commandExecutor.handleSystemAdministration(task, target);
  }
}

module.exports = GLMCore;
