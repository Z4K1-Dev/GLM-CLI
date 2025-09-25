import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    // TODO: Check actual GLM backend status
    // For now, return simulated status
    const status = {
      api: {
        connected: true,
        model: 'gpt-4',
        lastCheck: new Date().toISOString()
      },
      database: {
        connected: true,
        type: 'sqlite',
        size: '2.4 MB'
      },
      sessions: {
        count: 2,
        active: 1
      },
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        platform: process.platform,
        nodeVersion: process.version
      },
      features: {
        streaming: false,
        costTracking: false,
        webInterface: true,
        toolsIntegration: true
      }
    };

    return NextResponse.json(status);
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}