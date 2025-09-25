import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

// Get config path from environment or use relative path
const CONFIG_PATH = process.env.GLM_CONFIG_PATH || path.join(process.cwd(), 'GLM-CLI', '.ai', 'config.json');

// Helper function to ensure config file exists
async function ensureConfigFile() {
  try {
    await fs.access(CONFIG_PATH);
  } catch {
    const configDir = path.dirname(CONFIG_PATH);
    await fs.mkdir(configDir, { recursive: true });
    const defaultConfig = {
      activeProvider: "",
      providers: []
    };
    await fs.writeFile(CONFIG_PATH, JSON.stringify(defaultConfig, null, 2), 'utf-8');
  }
}

export async function GET(request: NextRequest) {
  try {
    await ensureConfigFile();
    // Read current config
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    // Find active provider
    const activeProvider = config.providers?.find((p: any) => p.id === config.activeProvider);
    
    return NextResponse.json({ 
      activeProvider: config.activeProvider,
      provider: activeProvider 
    });
  } catch (error) {
    console.error('Error getting active provider:', error);
    return NextResponse.json({ error: 'Failed to get active provider' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await ensureConfigFile();
    const { providerId } = await request.json();
    
    if (!providerId) {
      return NextResponse.json({ error: 'Provider ID is required' }, { status: 400 });
    }
    
    // Read current config
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    // Check if provider exists
    const providerExists = config.providers?.some((p: any) => p.id === providerId);
    if (!providerExists) {
      return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
    }
    
    // Set active provider
    config.activeProvider = providerId;
    
    // Write back to file
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    
    return NextResponse.json({ success: true, activeProvider: providerId });
  } catch (error) {
    console.error('Error setting active provider:', error);
    return NextResponse.json({ error: 'Failed to set active provider' }, { status: 500 });
  }
}