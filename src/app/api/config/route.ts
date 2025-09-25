import { promises as fs } from 'fs';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

const CONFIG_PATH = path.join(process.cwd(), 'GLM-CLI/.ai/config.json');

export async function GET() {
  try {
    // Read config file
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    // Add working directory to the response
    const response = {
      ...config,
      workingDirectory: process.cwd()
    };
    
    return NextResponse.json(response);
  } catch (error) {
    console.error('Error reading config:', error);
    return NextResponse.json({ error: 'Failed to read config' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const config = await request.json();
    
    // Validate required fields
    if (!config.apiKey || !config.baseUrl || !config.model) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    // Write config file
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    
    return NextResponse.json({ success: true, config });
  } catch (error) {
    console.error('Error writing config:', error);
    return NextResponse.json({ error: 'Failed to write config' }, { status: 500 });
  }
}