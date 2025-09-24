#!/usr/bin/env node

const GLMCore = require('./src/glm-core');
const ConfigManager = require('./lib/config-manager');

// Main entry point for the GLM CLI
async function main() {
  const configManager = new ConfigManager();
  const glmCore = new GLMCore(configManager);

  // If no arguments provided, start interactive mode
  if (process.argv.length === 2) {
    try {
      await glmCore.startInteractiveMode();
    } catch (error) {
      console.error('Failed to start GLM CLI:', error.message);
      process.exit(1);
    }
  } else {
    // Let the bin/glm.js handle command line arguments
    require('./bin/glm.js');
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

if (require.main === module) {
  main();
}

module.exports = { GLMCore, ConfigManager };
