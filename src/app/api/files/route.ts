import { promises as fs } from 'fs';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dirPath = searchParams.get('path') || process.cwd();
    
    // Ensure the path is within the allowed directory
    const allowedBase = process.cwd();
    const resolvedPath = path.resolve(dirPath);
    
    if (!resolvedPath.startsWith(allowedBase)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    // Read directory contents
    const items = await fs.readdir(resolvedPath);
    const fileItems: any[] = [];
    
    for (const item of items) {
      const itemPath = path.join(resolvedPath, item);
      const stats = await fs.stat(itemPath);
      
      fileItems.push({
        name: item,
        path: itemPath,
        type: stats.isDirectory() ? 'folder' : 'file',
        size: stats.size,
        modified: stats.mtime
      });
    }
    
    // Sort: folders first, then files, both alphabetically
    fileItems.sort((a, b) => {
      if (a.type === b.type) {
        return a.name.localeCompare(b.name);
      }
      return a.type === 'folder' ? -1 : 1;
    });
    
    return NextResponse.json({ items: fileItems });
  } catch (error) {
    console.error('Error reading directory:', error);
    return NextResponse.json({ error: 'Failed to read directory' }, { status: 500 });
  }
}