const { spawn } = require('child_process');
const chalk = require('chalk');
const inquirer = require('inquirer');

class CommandExecutor {
  constructor(config, zaiClient) {
    this.config = config;
    this.zaiClient = zaiClient;
  }

  async executeCommand(command, options = {}) {
    const { explain = false, safe = false } = options;

    if (explain) {
      await this.explainCommand(command);
    }

    if (safe && !await this.confirmExecution(command)) {
      console.log(chalk.yellow('Command execution cancelled.'));
      return;
    }

    return new Promise((resolve, reject) => {
      console.log(chalk.blue(`Executing: ${command}`));
      
      // Use sudo if root access is enabled and command requires it
      const execCommand = this.config.rootAccess && this.needsRoot(command) 
        ? `sudo ${command}` 
        : command;

      const child = spawn(execCommand, [], {
        shell: true,
        stdio: 'inherit'
      });

      child.on('close', (code) => {
        if (code === 0) {
          console.log(chalk.green('✓ Command executed successfully'));
          resolve({ success: true, code });
        } else {
          console.error(chalk.red(`✗ Command failed with exit code ${code}`));
          reject(new Error(`Command failed with exit code ${code}`));
        }
      });

      child.on('error', (error) => {
        console.error(chalk.red('✗ Command execution error:'), error.message);
        reject(error);
      });
    });
  }

  async explainCommand(command) {
    try {
      console.log(chalk.blue('Getting AI explanation...'));
      const explanation = await this.zaiClient.explainCommand(command);
      console.log(chalk.cyan('\n📖 Command Explanation:'));
      console.log(explanation);
      console.log();
    } catch (error) {
      console.error(chalk.red('Failed to get command explanation:'), error.message);
    }
  }

  async confirmExecution(command) {
    const answers = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'execute',
        message: chalk.yellow(`Execute this command: ${command}`),
        default: false
      }
    ]);

    return answers.execute;
  }

  needsRoot(command) {
    const rootCommands = [
      'apt', 'apt-get', 'yum', 'dnf', 'pacman',
      'systemctl', 'service', 'useradd', 'userdel',
      'groupadd', 'groupdel', 'chmod', 'chown',
      'mount', 'umount', 'fdisk', 'mkfs',
      'iptables', 'ufw', 'firewall-cmd',
      'crontab', 'reboot', 'shutdown',
      'kill', 'pkill', 'nice', 'renice'
    ];

    return rootCommands.some(cmd => command.includes(cmd));
  }

  async startRootShell() {
    console.log(chalk.yellow('⚠️  Starting root shell mode - Use with caution!'));
    
    const answers = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: chalk.red('Are you sure you want to start a root shell? This can be dangerous.'),
        default: false
      }
    ]);

    if (!answers.confirm) {
      console.log(chalk.green('Root shell cancelled.'));
      return;
    }

    return new Promise((resolve, reject) => {
      const shell = spawn('sudo -i', [], {
        shell: true,
        stdio: 'inherit'
      });

      shell.on('close', (code) => {
        console.log(chalk.blue('Root shell exited.'));
        resolve({ success: true, code });
      });

      shell.on('error', (error) => {
        console.error(chalk.red('Root shell error:'), error.message);
        reject(error);
      });
    });
  }

  async handleSystemAdministration(task, target = '') {
    try {
      console.log(chalk.blue(`Getting AI assistance for: ${task}`));
      
      const context = target ? `Target: ${target}` : '';
      const instructions = await this.zaiClient.systemAdministration(task, context);
      
      console.log(chalk.cyan('\n🤖 AI System Administration Instructions:'));
      console.log(instructions);
      console.log();

      const answers = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'execute',
          message: chalk.yellow('Do you want to execute the suggested commands?'),
          default: false
        }
      ]);

      if (answers.execute) {
        // Extract commands from the AI response and execute them
        const commands = this.extractCommands(instructions);
        for (const cmd of commands) {
          await this.executeCommand(cmd, { safe: true });
        }
      }
    } catch (error) {
      console.error(chalk.red('System administration error:'), error.message);
    }
  }

  extractCommands(text) {
    // Simple command extraction - looks for code blocks or command-like patterns
    const commandRegex = /```(?:bash|sh|shell)?\s*\n?([\s\S]*?)\n?```|`([^`]+)`|^(\s*[a-zA-Z0-9_-]+\s+[^\n]+)$/gm;
    const commands = [];
    let match;

    while ((match = commandRegex.exec(text)) !== null) {
      const command = match[1] || match[2] || match[3];
      if (command && command.trim()) {
        commands.push(command.trim());
      }
    }

    return commands;
  }
}

module.exports = CommandExecutor;
