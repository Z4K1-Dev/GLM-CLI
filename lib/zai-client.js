const axios = require('axios');
const chalk = require('chalk');

class ZAIClient {
  constructor(config) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async chatCompletion(messages, options = {}) {
    try {
      const payload = {
        model: options.model || this.config.model,
        messages: messages,
        max_tokens: options.maxTokens || this.config.maxTokens,
        temperature: options.temperature || this.config.temperature,
        stream: options.stream || false
      };

      const response = await this.client.post('/chat/completions', payload);
      return response.data;
    } catch (error) {
      console.error(chalk.red('Z.ai API Error:'), error.response?.data || error.message);
      throw error;
    }
  }

  async generateCode(prompt, language = 'javascript', options = {}) {
    const messages = [
      {
        role: 'system',
        content: `You are an expert programmer. Generate clean, efficient, and well-documented ${language} code. Provide only the code without explanations unless specifically requested.`
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    const response = await this.chatCompletion(messages, options);
    return response.choices[0]?.message?.content || '';
  }

  async analyzeCode(code, analysisType = 'general') {
    const messages = [
      {
        role: 'system',
        content: `You are an expert code analyst. Analyze the provided code for ${analysisType} issues. Provide detailed feedback with specific suggestions for improvement.`
      },
      {
        role: 'user',
        content: `Please analyze this code:\n\n${code}`
      }
    ];

    const response = await this.chatCompletion(messages);
    return response.choices[0]?.message?.content || '';
  }

  async explainCommand(command) {
    const messages = [
      {
        role: 'system',
        content: 'You are a Linux command expert. Explain what the given command does, its options, and potential risks. Provide a clear, concise explanation.'
      },
      {
        role: 'user',
        content: `Explain this command: ${command}`
      }
    ];

    const response = await this.chatCompletion(messages);
    return response.choices[0]?.message?.content || '';
  }

  async suggestCommand(task) {
    const messages = [
      {
        role: 'system',
        content: 'You are a Linux command expert. Suggest the best command to accomplish the given task. Provide the command and a brief explanation.'
      },
      {
        role: 'user',
        content: `Suggest a command to: ${task}`
      }
    ];

    const response = await this.chatCompletion(messages);
    return response.choices[0]?.message?.content || '';
  }

  async systemAdministration(task, context = '') {
    const messages = [
      {
        role: 'system',
        content: 'You are a Linux system administration expert. Provide detailed instructions for system administration tasks. Include necessary commands, explanations, and safety precautions.'
      },
      {
        role: 'user',
        content: `System administration task: ${task}\n\nContext: ${context}`
      }
    ];

    const response = await this.chatCompletion(messages);
    return response.choices[0]?.message?.content || '';
  }
}

module.exports = ZAIClient;
