const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const inquirer = require('inquirer');

class FileOperations {
  constructor(config, zaiClient) {
    this.config = config;
    this.zaiClient = zaiClient;
  }

  async handleFileOperation(operation, filePath, options = {}) {
    const { content, prompt } = options;

    switch (operation.toLowerCase()) {
      case 'read':
        return await this.readFile(filePath);
      case 'write':
        return await this.writeFile(filePath, content || prompt);
      case 'edit':
        return await this.editFile(filePath, content || prompt);
      case 'create':
        return await this.createFile(filePath, content || prompt);
      case 'delete':
        return await this.deleteFile(filePath);
      default:
        throw new Error(`Unknown operation: ${operation}`);
    }
  }

  async readFile(filePath) {
    try {
      const absolutePath = path.resolve(filePath);
      const content = await fs.readFile(absolutePath, 'utf8');
      
      console.log(chalk.cyan(`\n📄 Content of ${filePath}:`));
      console.log('─'.repeat(50));
      console.log(content);
      console.log('─'.repeat(50));
      
      return { success: true, content, path: absolutePath };
    } catch (error) {
      console.error(chalk.red(`Error reading file ${filePath}:`), error.message);
      throw error;
    }
  }

  async writeFile(filePath, content) {
    try {
      const absolutePath = path.resolve(filePath);
      
      // If content is a prompt, generate content using AI
      let fileContent = content;
      if (this.isPrompt(content)) {
        console.log(chalk.blue('Generating content with AI...'));
        fileContent = await this.zaiClient.generateCode(content, this.getFileLanguage(filePath));
      }

      await fs.ensureDir(path.dirname(absolutePath));
      await fs.writeFile(absolutePath, fileContent, 'utf8');
      
      console.log(chalk.green(`✓ File written successfully: ${absolutePath}`));
      return { success: true, path: absolutePath };
    } catch (error) {
      console.error(chalk.red(`Error writing file ${filePath}:`), error.message);
      throw error;
    }
  }

  async editFile(filePath, newContent) {
    try {
      const absolutePath = path.resolve(filePath);
      
      if (!(await fs.pathExists(absolutePath))) {
        throw new Error(`File not found: ${filePath}`);
      }

      const currentContent = await fs.readFile(absolutePath, 'utf8');
      
      // If newContent is a prompt, generate edit using AI
      let editedContent = newContent;
      if (this.isPrompt(newContent)) {
        console.log(chalk.blue('Generating edit with AI...'));
        const aiPrompt = `Edit the following file:\n\n${currentContent}\n\nTask: ${newContent}`;
        editedContent = await this.zaiClient.generateCode(aiPrompt, this.getFileLanguage(filePath));
      }

      await fs.writeFile(absolutePath, editedContent, 'utf8');
      
      console.log(chalk.green(`✓ File edited successfully: ${absolutePath}`));
      return { success: true, path: absolutePath };
    } catch (error) {
      console.error(chalk.red(`Error editing file ${filePath}:`), error.message);
      throw error;
    }
  }

  async createFile(filePath, content) {
    try {
      const absolutePath = path.resolve(filePath);
      
      if (await fs.pathExists(absolutePath)) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'overwrite',
            message: chalk.yellow(`File ${filePath} already exists. Overwrite?`),
            default: false
          }
        ]);

        if (!answers.overwrite) {
          console.log(chalk.yellow('File creation cancelled.'));
          return { success: false, path: absolutePath };
        }
      }

      // If content is a prompt, generate content using AI
      let fileContent = content;
      if (this.isPrompt(content)) {
        console.log(chalk.blue('Generating content with AI...'));
        fileContent = await this.zaiClient.generateCode(content, this.getFileLanguage(filePath));
      }

      await fs.ensureDir(path.dirname(absolutePath));
      await fs.writeFile(absolutePath, fileContent, 'utf8');
      
      console.log(chalk.green(`✓ File created successfully: ${absolutePath}`));
      return { success: true, path: absolutePath };
    } catch (error) {
      console.error(chalk.red(`Error creating file ${filePath}:`), error.message);
      throw error;
    }
  }

  async deleteFile(filePath) {
    try {
      const absolutePath = path.resolve(filePath);
      
      if (!(await fs.pathExists(absolutePath))) {
        throw new Error(`File not found: ${filePath}`);
      }

      const answers = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'delete',
          message: chalk.red(`Are you sure you want to delete ${filePath}?`),
          default: false
        }
      ]);

      if (!answers.delete) {
        console.log(chalk.yellow('File deletion cancelled.'));
        return { success: false, path: absolutePath };
      }

      await fs.remove(absolutePath);
      console.log(chalk.green(`✓ File deleted successfully: ${absolutePath}`));
      return { success: true, path: absolutePath };
    } catch (error) {
      console.error(chalk.red(`Error deleting file ${filePath}:`), error.message);
      throw error;
    }
  }

  isPrompt(content) {
    // Heuristic to determine if content is a prompt rather than actual file content
    return typeof content === 'string' && 
           (content.includes('?') || 
            content.length > 50 || 
            content.toLowerCase().includes('create') ||
            content.toLowerCase().includes('write') ||
            content.toLowerCase().includes('generate'));
  }

  getFileLanguage(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const languageMap = {
      '.js': 'javascript',
      '.ts': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.go': 'go',
      '.rs': 'rust',
      '.php': 'php',
      '.rb': 'ruby',
      '.sh': 'bash',
      '.html': 'html',
      '.css': 'css',
      '.json': 'json',
      '.xml': 'xml',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.md': 'markdown',
      '.sql': 'sql'
    };

    return languageMap[ext] || 'text';
  }

  async analyzeCode(filePath, analysisType = 'general') {
    try {
      const absolutePath = path.resolve(filePath);
      const content = await fs.readFile(absolutePath, 'utf8');
      
      console.log(chalk.blue(`Analyzing ${filePath} for ${analysisType} issues...`));
      
      const analysis = await this.zaiClient.analyzeCode(content, analysisType);
      
      console.log(chalk.cyan(`\n🔍 Code Analysis (${analysisType}):`));
      console.log('─'.repeat(50));
      console.log(analysis);
      console.log('─'.repeat(50));
      
      return { success: true, analysis, path: absolutePath };
    } catch (error) {
      console.error(chalk.red(`Error analyzing code in ${filePath}:`), error.message);
      throw error;
    }
  }
}

module.exports = FileOperations;
