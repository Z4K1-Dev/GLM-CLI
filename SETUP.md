# GLM Web Interface - Setup Guide

## Prerequisites

- Node.js 16+ and npm installed
- GLM-CLI installed: `npm install -g @z-ai/glm-cli`
- Your GLM API key

## Installation

1. **Clone or download this project**
   ```bash
   git clone <repository-url>
   cd project-name
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup GLM configuration**
   
   ### Option 1: Use default location (recommended)
   Create a folder structure like this:
   ```
   project-root/
   ├── GLM-CLI/
   │   └── .ai/
   │       └── config.json
   ├── src/
   ├── package.json
   └── ...
   ```
   
   Create the config file with your provider settings:
   ```json
   {
     "activeProvider": "glm-45-air-default",
     "providers": [
       {
         "id": "glm-45-air-default",
         "name": "GLM-4.5-Air",
         "apiKey": "YOUR_API_KEY_HERE",
         "baseUrl": "https://api.z.ai/api/coding/paas/v4",
         "model": "GLM-4.5-Air",
         "maxTokens": 4000,
         "temperature": 0.7
       }
     ]
   }
   ```

   ### Option 2: Use custom location
   1. Copy `.env.example` to `.env`
   2. Set your custom path:
   ```
   GLM_CONFIG_PATH=/your/custom/path/to/GLM-CLI/.ai/config.json
   ```

4. **Run the application**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## Usage

1. **Create a new session**: Click the "New" button
2. **Configure providers**: Click the settings icon (⚙️) to manage AI providers
3. **Start chatting**: Type your message and press Enter

## Features

- **Multiple AI Providers**: Support for GLM-4.5-Air and other OpenAI-compatible APIs
- **Session Management**: Create and manage multiple conversation sessions
- **Real-time Chat**: Instant responses from AI
- **Settings Interface**: Easy provider configuration
- **Responsive Design**: Works on desktop and mobile

## Troubleshooting

### Config file not found
If you see errors about config file not being found:
1. Make sure the `GLM-CLI/.ai/` directory exists
2. Create the `config.json` file with the structure shown above
3. Check file permissions

### API connection issues
If the chat fails to connect:
1. Verify your API key is correct
2. Check your internet connection
3. Ensure the base URL is correct: `https://api.z.ai/api/coding/paas/v4`

### Path issues on different systems
The app now uses dynamic path resolution:
- Default: `./GLM-CLI/.ai/config.json` (relative to project root)
- Custom: Set `GLM_CONFIG_PATH` environment variable

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `GLM_CONFIG_PATH` | Path to GLM config file | `./GLM-CLI/.ai/config.json` |
| `NODE_ENV` | Environment mode | `development` |

## File Structure

```
project-root/
├── GLM-CLI/              # GLM configuration folder
│   └── .ai/
│       └── config.json   # Provider settings
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/     # Chat API
│   │   │   └── providers/ # Provider management API
│   │   └── page.tsx      # Main page
│   └── components/
│       ├── chat-interface.tsx
│       └── settings-window.tsx
├── .env.example          # Environment variables template
├── package.json
└── ... (other files)
```

## Support

For issues and questions:
1. Check the troubleshooting section above
2. Verify your GLM-CLI installation: `glm --version`
3. Test your API key: `glm "test message"`