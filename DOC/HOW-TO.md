# GLM CLI - Advanced AI-powered Coding Assistant

GLM CLI is a powerful command-line tool that combines the capabilities of AI with root access to provide an unparalleled coding and system administration experience. Built with direct integration to Z.ai's API, it offers unlimited possibilities for developers and system administrators.

## Features

- 🤖 **AI-powered Assistance**: Direct integration with Z.ai's GLM-4.5 model
- 🔧 **Root Access**: Execute commands with full system privileges
- 📁 **File Operations**: Intelligent file management with AI assistance
- 🔍 **Code Analysis**: Comprehensive code analysis for security, performance, and style
- 💻 **Code Generation**: Generate code in any programming language
- 🖥️ **Interactive Mode**: Chat with AI for real-time assistance
- 🛡️ **System Administration**: AI-guided system administration tasks
- ⚙️ **Configurable**: Flexible configuration options

## Installation

### Prerequisites

- Node.js 16.0.0 or higher
- Z.ai API key

### Install from NPM

```bash
npm install -g glm-cli
```

### Install from Source

```bash
git clone https://github.com/your-username/glm-cli.git
cd glm-cli
npm install
npm run install-global
```

## Configuration

Before using GLM CLI, you need to configure it with your Z.ai API credentials:

```bash
glm config --api-key YOUR_ZAI_API_KEY
glm config --base-url https://api.z.ai/api/coding/paas/v4
glm config --model glm-4.5
```

## Usage

### Interactive Mode

Start the interactive chat mode:

```bash
glm chat
# or
glm c
```

### Command Execution

Execute commands with AI assistance:

```bash
glm exec "ls -la" --explain
glm exec "sudo apt update" --safe
```

### File Operations

Perform file operations with AI assistance:

```bash
glm file read /path/to/file.js
glm file create /path/to/new.js --prompt "Create a simple HTTP server"
glm file edit /path/to/file.js --prompt "Add error handling"
glm file delete /path/to/file.js
```

### Code Analysis

Analyze code for various issues:

```bash
glm analyze /path/to/file.js --type security
glm analyze /path/to/project --type performance
```

### Code Generation

Generate code from natural language prompts:

```bash
glm generate "Create a REST API server in Express" --language javascript --output server.js
glm generate "Write a Python script to scrape websites" --language python
```

### Root Shell Mode

Start a root shell with AI assistance:

```bash
glm root
```

### System Administration

Perform system administration tasks with AI guidance:

```bash
glm admin update nginx
glm admin install docker
glm admin configure firewall
```

## Configuration Options

GLM CLI can be configured with the following options:

- `--api-key`: Your Z.ai API key
- `--base-url`: Z.ai API base URL (default: https://api.z.ai/api/coding/paas/v4)
- `--model`: Model to use (default: glm-4.5)
- `--max-tokens`: Maximum tokens for responses (default: 4000)
- `--temperature`: Response randomness (default: 0.7)
- `--root-access`: Enable root access (default: true)
- `--safe-mode`: Enable safe mode (default: false)

## Interactive Mode Commands

In interactive mode, you can use the following commands:

- `exec <command>` - Execute a command with AI assistance
- `file <operation> <path>` - File operations (read, write, edit, create, delete)
- `analyze <path>` - Analyze code in file
- `generate <prompt>` - Generate code from prompt
- `help` - Show help message
- `exit` or `quit` - Exit interactive mode
- `<any text>` - Chat with AI

## Safety Features

GLM CLI includes several safety features:

- **Safe Mode**: Prompts for confirmation before executing potentially dangerous commands
- **Command Explanation**: AI explains commands before execution
- **Root Access Control**: Configurable root access for system operations
- **File Operation Confirmation**: Confirms destructive file operations

## Examples

### Basic Usage

```bash
# Start interactive mode
glm chat

# Execute a command with explanation
glm exec "df -h" --explain

# Generate a simple script
glm generate "Create a bash script to backup files" --language bash --output backup.sh
```

### Advanced Usage

```bash
# System administration with AI guidance
glm admin install "nginx php-fpm mysql"

# Code analysis for security issues
glm analyze /path/to/app.js --type security

# Create a complex application
glm generate "Create a full-stack React application with Node.js backend" --language javascript --output myapp/
```

## API Integration

GLM CLI integrates directly with Z.ai's API at `https://api.z.ai/api/coding/paas/v4`. This ensures:

- **Direct Access**: No intermediaries between you and the AI
- **High Performance**: Optimized API calls for fast responses
- **Unlimited Potential**: No rate limits or restrictions
- **Latest Models**: Access to the most advanced AI models

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Create an issue on GitHub
- Check the documentation
- Join our community forums

## Disclaimer

GLM CLI provides powerful capabilities including root access. Use responsibly and ensure you understand the commands being executed. The developers are not responsible for any damage caused by misuse of this tool.

---

**GLM CLI** - Empowering developers with unlimited AI capabilities and root access.
"# Custom-GLM-CLI" 
