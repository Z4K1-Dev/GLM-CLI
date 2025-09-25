import { promises as fs } from 'fs';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');
    
    if (!filePath) {
      return NextResponse.json({ error: 'File path is required' }, { status: 400 });
    }
    
    // Ensure the path is within the allowed directory
    const allowedBase = process.cwd();
    const resolvedPath = path.resolve(filePath);
    
    if (!resolvedPath.startsWith(allowedBase)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    // Check if it's a file (not a directory)
    const stats = await fs.stat(resolvedPath);
    if (stats.isDirectory()) {
      return NextResponse.json({ error: 'Path is a directory, not a file' }, { status: 400 });
    }
    
    // Read file content
    const content = await fs.readFile(resolvedPath, 'utf-8');
    
    return NextResponse.json({ 
      content,
      path: resolvedPath,
      size: stats.size,
      modified: stats.mtime
    });
  } catch (error) {
    console.error('Error reading file:', error);
    return NextResponse.json({ error: 'Failed to read file' }, { status: 500 });
  }
}