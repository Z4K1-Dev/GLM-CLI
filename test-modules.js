try {
  const { program } = require('commander');
  console.log('✓ commander module loaded');
} catch (e) {
  console.log('✗ commander module failed:', e.message);
}

try {
  const chalk = require('chalk');
  console.log('✓ chalk module loaded');
} catch (e) {
  console.log('✗ chalk module failed:', e.message);
}

try {
  const figlet = require('figlet');
  console.log('✓ figlet module loaded');
} catch (e) {
  console.log('✗ figlet module failed:', e.message);
}

try {
  const GLMCore = require('./src/glm-core');
  console.log('✓ glm-core module loaded');
} catch (e) {
  console.log('✗ glm-core module failed:', e.message);
}

try {
  const ConfigManager = require('./lib/config-manager');
  console.log('✓ config-manager module loaded');
} catch (e) {
  console.log('✗ config-manager module failed:', e.message);
}
