import { NextRequest, NextResponse } from 'next/server';

// In-memory storage for demo purposes
// In production, this would use a database
const sessionsStorage = new Map();

export async function GET() {
  try {
    // TODO: Fetch sessions from actual GLM backend
    // For now, return demo sessions
    const demoSessions = [
      {
        id: '1',
        name: 'Getting Started',
        model: 'gpt-4',
        createdAt: new Date().toISOString(),
        messageCount: 5
      },
      {
        id: '2',
        name: 'Code Review',
        model: 'claude-3',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        messageCount: 12
      },
      {
        id: '3',
        name: 'Project Planning',
        model: 'glm-4.5',
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        messageCount: 8
      },
      {
        id: '4',
        name: 'Research Assistance',
        model: 'glm-4.5-air',
        createdAt: new Date(Date.now() - 10800000).toISOString(),
        messageCount: 15
      }
    ];

    return NextResponse.json({ sessions: demoSessions });
  } catch (error) {
    console.error('Get sessions error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, model } = await request.json();

    if (!name) {
      return NextResponse.json(
        { error: 'Session name is required' },
        { status: 400 }
      );
    }

    // TODO: Create session in actual GLM backend
    // For now, create demo session
    const newSession = {
      id: Date.now().toString(),
      name,
      model: model || 'gpt-4',
      createdAt: new Date().toISOString(),
      messageCount: 0
    };

    // Store in memory (demo only)
    sessionsStorage.set(newSession.id, newSession);

    return NextResponse.json(newSession, { status: 201 });
  } catch (error) {
    console.error('Create session error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    // TODO: Delete session from actual GLM backend
    // For now, remove from memory storage
    sessionsStorage.delete(sessionId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete session error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}