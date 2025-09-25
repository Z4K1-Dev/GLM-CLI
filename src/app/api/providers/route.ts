import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

// Get config path from environment or use relative path
const CONFIG_PATH = process.env.GLM_CONFIG_PATH || path.join(process.cwd(), 'GLM-CLI', '.ai', 'config.json');

// Helper function to generate unique ID
function generateId(): string {
  return 'provider-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

// Helper function to ensure config directory exists
async function ensureConfigDirectory() {
  const configDir = path.dirname(CONFIG_PATH);
  try {
    await fs.access(configDir);
  } catch {
    await fs.mkdir(configDir, { recursive: true });
  }
}

// Helper function to ensure config file exists
async function ensureConfigFile() {
  try {
    await fs.access(CONFIG_PATH);
  } catch {
    await ensureConfigDirectory();
    const defaultConfig = {
      activeProvider: "",
      providers: []
    };
    await fs.writeFile(CONFIG_PATH, JSON.stringify(defaultConfig, null, 2), 'utf-8');
  }
}

export async function GET() {
  try {
    await ensureConfigFile();
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    return NextResponse.json({
      providers: config.providers || [],
      activeProvider: config.activeProvider
    });
  } catch (error) {
    console.error('Error reading providers:', error);
    return NextResponse.json({ error: 'Failed to read providers' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureConfigFile();
    const providerData = await request.json();
    
    // Validate required fields
    if (!providerData.name || !providerData.apiKey || !providerData.baseUrl || !providerData.model) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    // Read current config
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    // Create new provider
    const newProvider = {
      id: generateId(),
      name: providerData.name,
      apiKey: providerData.apiKey,
      baseUrl: providerData.baseUrl,
      model: providerData.model,
      maxTokens: providerData.maxTokens || 4000,
      temperature: providerData.temperature || 0.7
    };
    
    // Add to providers array
    if (!config.providers) {
      config.providers = [];
    }
    config.providers.push(newProvider);
    
    // If this is the first provider, set it as active
    if (!config.activeProvider) {
      config.activeProvider = newProvider.id;
    }
    
    // Write back to file
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    
    return NextResponse.json({ success: true, provider: newProvider });
  } catch (error) {
    console.error('Error creating provider:', error);
    return NextResponse.json({ error: 'Failed to create provider' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await ensureConfigFile();
    const { id, ...providerData } = await request.json();
    
    if (!id) {
      return NextResponse.json({ error: 'Provider ID is required' }, { status: 400 });
    }
    
    // Read current config
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    // Find and update provider
    const providerIndex = config.providers.findIndex((p: any) => p.id === id);
    if (providerIndex === -1) {
      return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
    }
    
    // Update provider data
    config.providers[providerIndex] = {
      ...config.providers[providerIndex],
      ...providerData
    };
    
    // Write back to file
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    
    return NextResponse.json({ success: true, provider: config.providers[providerIndex] });
  } catch (error) {
    console.error('Error updating provider:', error);
    return NextResponse.json({ error: 'Failed to update provider' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await ensureConfigFile();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Provider ID is required' }, { status: 400 });
    }
    
    // Read current config
    const configContent = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(configContent);
    
    // Find and remove provider
    const providerIndex = config.providers.findIndex((p: any) => p.id === id);
    if (providerIndex === -1) {
      return NextResponse.json({ error: 'Provider not found' }, { status: 404 });
    }
    
    // Remove provider
    config.providers.splice(providerIndex, 1);
    
    // If deleted provider was active, set first provider as active or null
    if (config.activeProvider === id) {
      config.activeProvider = config.providers.length > 0 ? config.providers[0].id : null;
    }
    
    // Write back to file
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    
    return NextResponse.json({ success: true, activeProvider: config.activeProvider });
  } catch (error) {
    console.error('Error deleting provider:', error);
    return NextResponse.json({ error: 'Failed to delete provider' }, { status: 500 });
  }
}