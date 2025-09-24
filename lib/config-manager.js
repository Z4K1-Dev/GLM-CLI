const fs = require('fs-extra');
const path = require('path');
const os = require('os');
const chalk = require('chalk');

class ConfigManager {
  constructor() {
    this.configDir = path.join(os.homedir(), '.glm-cli');
    this.configFile = path.join(this.configDir, 'config.json');
    this.defaultConfig = {
      apiKey: '',
      baseUrl: 'https://api.z.ai/api/coding/paas/v4',
      model: 'glm-4.5',
      maxTokens: 4000,
      temperature: 0.7,
      rootAccess: true,
      safeMode: false
    };
  }

  async ensureConfigDir() {
    await fs.ensureDir(this.configDir);
  }

  async loadConfig() {
    try {
      await this.ensureConfigDir();
      if (await fs.pathExists(this.configFile)) {
        const config = await fs.readJson(this.configFile);
        return { ...this.defaultConfig, ...config };
      }
      return this.defaultConfig;
    } catch (error) {
      console.error(chalk.red('Error loading config:'), error.message);
      return this.defaultConfig;
    }
  }

  async saveConfig(config) {
    try {
      await this.ensureConfigDir();
      await fs.writeJson(this.configFile, config, { spaces: 2 });
    } catch (error) {
      console.error(chalk.red('Error saving config:'), error.message);
      throw error;
    }
  }

  async getConfig() {
    return await this.loadConfig();
  }

  async setApiKey(apiKey) {
    const config = await this.loadConfig();
    config.apiKey = apiKey;
    await this.saveConfig(config);
  }

  async setBaseUrl(baseUrl) {
    const config = await this.loadConfig();
    config.baseUrl = baseUrl;
    await this.saveConfig(config);
  }

  async setModel(model) {
    const config = await this.loadConfig();
    config.model = model;
    await this.saveConfig(config);
  }

  async setRootAccess(enabled) {
    const config = await this.loadConfig();
    config.rootAccess = enabled;
    await this.saveConfig(config);
  }

  async setSafeMode(enabled) {
    const config = await this.loadConfig();
    config.safeMode = enabled;
    await this.saveConfig(config);
  }

  async validateConfig() {
    const config = await this.loadConfig();
    
    if (!config.apiKey) {
      throw new Error('API key is required. Please set it using: glm config --api-key YOUR_API_KEY');
    }
    
    if (!config.baseUrl) {
      throw new Error('Base URL is required. Please set it using: glm config --base-url https://api.z.ai/api/coding/paas/v4');
    }
    
    if (!config.model) {
      throw new Error('Model is required. Please set it using: glm config --model glm-4.5');
    }
    
    return config;
  }
}

module.exports = ConfigManager;
