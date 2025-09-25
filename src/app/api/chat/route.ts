import { promises as fs } from 'fs';
import { AIManager } from 'glm-cli/ai/AIManager';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const { message, sessionId, model } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Get active provider configuration
    const providerResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:4000'}/api/providers/active`);
    const providerData = await providerResponse.json();

    if (!providerData.provider) {
      return NextResponse.json(
        { error: 'No active provider configured. Please configure an AI provider in settings.' },
        { status: 400 }
      );
    }

    const provider = providerData.provider;

    // Check if API key is configured
    if (!provider.apiKey || provider.apiKey.trim() === '') {
      return NextResponse.json(
        { error: 'API key not configured. Please add your API key in settings.' },
        { status: 400 }
      );
    }

    // Check if we're in sandbox mode or if API key is a test key
    const isSandboxMode = provider.apiKey.includes('test') || provider.apiKey.includes('sandbox');
    
    if (isSandboxMode) {
      // Sandbox mode - return simulated response
      const simulatedResponses = [
        `Saya menerima pesan Anda: "${message}". Ini adalah respons simulasi di mode sandbox. Dalam mode produksi, pesan ini akan diproses oleh GLM-4.5-Air.`,
        `Terima kasih atas pesan Anda: "${message}". Saat ini aplikasi berjalan dalam mode sandbox. Untuk menggunakan GLM-4.5-Air yang sebenarnya, pastikan Anda memiliki koneksi internet dan API key yang valid.`,
        `Pesan Anda: "${message}". Mode sandbox aktif - ini adalah respons demo. Fitur chat telah terintegrasi dengan GLM-CLI dan siap digunakan di lingkungan produksi.`
      ];
      
      const randomResponse = simulatedResponses[Math.floor(Math.random() * simulatedResponses.length)];
      
      return NextResponse.json({
        id: Date.now().toString(),
        role: 'assistant',
        content: randomResponse,
        timestamp: new Date().toISOString(),
        model: provider.model || 'glm-4.5-air',
        usage: {
          prompt_tokens: Math.floor(message.length / 4),
          completion_tokens: Math.floor(randomResponse.length / 4),
          total_tokens: Math.floor((message.length + randomResponse.length) / 4)
        }
      });
    }

    // Create a new AI Manager instance for this request
    const aiManager = new AIManager();
    
    // Initialize AI Manager with provider configuration
    await aiManager.initialize(
      provider.model || 'glm-4.5-air',
      provider.apiKey,
      provider.baseUrl
    );

    // Create context object for AI Manager
    const context = {
      systemPrompt: "You are GLM, a helpful AI assistant. You are knowledgeable, friendly, and professional.",
      conversation: sessionId ? await getConversationHistory(sessionId) : []
    };

    // Generate AI response
    const response = await aiManager.generateResponse(message, context, {
      maxTokens: provider.maxTokens || 4000,
      temperature: provider.temperature || 0.7
    });

    // Save conversation if sessionId is provided
    if (sessionId) {
      await saveConversation(sessionId, message, response.content);
    }

    return NextResponse.json({
      id: Date.now().toString(),
      role: 'assistant',
      content: response.content,
      timestamp: new Date().toISOString(),
      model: response.model,
      usage: response.usage
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to get conversation history
async function getConversationHistory(sessionId: string): Promise<any[]> {
  try {
    const historyPath = path.join(process.cwd(), 'sessions', `${sessionId}.json`);
    
    // Check if file exists without using access
    try {
      await fs.access(historyPath);
    } catch (accessError) {
      // File doesn't exist, return empty array
      return [];
    }
    
    const historyContent = await fs.readFile(historyPath, 'utf-8');
    const history = JSON.parse(historyContent);
    
    return history.conversation || [];
  } catch (error) {
    // Only log errors that aren't "file not found" errors
    if ((error as any).code !== 'ENOENT') {
      console.error('Failed to get conversation history:', error);
    }
    return [];
  }
}

// Helper function to save conversation
async function saveConversation(sessionId: string, userMessage: string, aiResponse: string): Promise<void> {
  try {
    const sessionsDir = path.join(process.cwd(), 'sessions');
    await fs.mkdir(sessionsDir, { recursive: true });
    
    const historyPath = path.join(sessionsDir, `${sessionId}.json`);
    
    let history = { conversation: [] as any[] };
    
    try {
      await fs.access(historyPath);
      const historyContent = await fs.readFile(historyPath, 'utf-8');
      history = JSON.parse(historyContent);
    } catch (error) {
      // File doesn't exist, will create new one
    }
    
    history.conversation.push(
      { role: 'user', content: userMessage, timestamp: new Date().toISOString() },
      { role: 'assistant', content: aiResponse, timestamp: new Date().toISOString() }
    );
    
    await fs.writeFile(historyPath, JSON.stringify(history, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to save conversation:', error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json({ error: 'Session ID is required' }, { status: 400 });
    }

    // Get conversation history
    const conversation = await getConversationHistory(sessionId);

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}