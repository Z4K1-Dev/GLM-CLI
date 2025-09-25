'use client';

import { SettingsWindow } from '@/components/settings-window';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Bot,
  ChevronDown,
  History,
  Loader2,
  Plus,
  Send,
  Settings,
  Square,
  Trash2,
  User
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Session {
  id: string;
  name: string;
  model: string;
  createdAt: Date | string;
}

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [showSessions, setShowSessions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Helper function to ensure date is a Date object
  const ensureDate = (date: Date | string): Date => {
    return typeof date === 'string' ? new Date(date) : date;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleScroll = () => {
      if (scrollAreaRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
        const isAtBottom = scrollHeight - scrollTop <= clientHeight + 50;
        setShowScrollButton(!isAtBottom);
      }
    };

    const scrollElement = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (scrollElement) {
      scrollElement.addEventListener('scroll', handleScroll);
      return () => scrollElement.removeEventListener('scroll', handleScroll);
    }
  }, [messages]);

  useEffect(() => {
    // Load sessions from API on component mount
    const loadSessions = async () => {
      try {
        const response = await fetch('/api/sessions');
        if (response.ok) {
          const data = await response.json();
          // Convert createdAt strings to Date objects
          const processedSessions = data.sessions.map((session: any) => ({
            ...session,
            createdAt: ensureDate(session.createdAt)
          }));
          setSessions(processedSessions);
        }
      } catch (error) {
        console.error('Error loading sessions:', error);
      }
    };

    loadSessions();
  }, []);

  const createNewSession = async () => {
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `Session ${sessions.length + 1}`,
          model: 'gpt-4'
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create session');
      }

      const newSession = await response.json();
      
      // Convert createdAt string to Date object if it's a string
      const processedSession = {
        ...newSession,
        createdAt: ensureDate(newSession.createdAt)
      };
      
      setSessions(prev => [processedSession, ...prev]);
      setCurrentSession(processedSession);
      setMessages([]);
      setShowSessions(false);
    } catch (error) {
      console.error('Error creating session:', error);
      // Fallback to local session creation
      const newSession: Session = {
        id: Date.now().toString(),
        name: `Session ${sessions.length + 1}`,
        model: 'gpt-4',
        createdAt: new Date()
      };
      
      setSessions(prev => [newSession, ...prev]);
      setCurrentSession(newSession);
      setMessages([]);
      setShowSessions(false);
    }
  };

  const loadSession = (session: Session) => {
    setCurrentSession(session);
    setMessages([]);
    setShowSessions(false);
  };

  const deleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const response = await fetch(`/api/sessions?sessionId=${sessionId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete session');
      }

      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (currentSession?.id === sessionId) {
        setCurrentSession(null);
        setMessages([]);
      }
    } catch (error) {
      console.error('Error deleting session:', error);
      // Fallback to local deletion
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (currentSession?.id === sessionId) {
        setCurrentSession(null);
        setMessages([]);
      }
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading || !currentSession) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Call actual API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          sessionId: currentSession.id,
          model: currentSession.model
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get response');
      }

      const data = await response.json();
      
      const assistantMessage: Message = {
        id: data.id,
        role: 'assistant',
        content: data.content,
        timestamp: ensureDate(data.timestamp)
      };
      
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${error.message || 'Sorry, I encountered an error. Please try again.'}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const stopGeneration = () => {
    setIsLoading(false);
  };

  return (
    <div className="h-full flex flex-col bg-card">
      {showSettings ? (
        <SettingsWindow onClose={() => setShowSettings(false)} />
      ) : (
        <>
          {/* Chat Header */}
          <CardHeader className="pb-3 h-16">
        <div className="flex items-center justify-between h-full">
          <div className="flex items-center space-x-2">
            <CardTitle className="text-lg">Chat</CardTitle>
            {currentSession && (
              <Badge variant="secondary" className="text-xs">
                {currentSession.model}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSessions(!showSessions)}
            >
              <History className="w-4 h-4 mr-2" />
              Sessions
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={createNewSession}
            >
              <Plus className="w-4 h-4 mr-2" />
              New
            </Button>
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(true)}
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Sessions Dropdown */}
        {showSessions && (
          <Card className="absolute top-16 left-4 right-4 z-10 shadow-lg">
            <CardContent className="p-2">
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-2">No sessions yet</p>
                ) : (
                  sessions.map(session => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between p-2 hover:bg-accent rounded cursor-pointer group"
                      onClick={() => loadSession(session)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium">{session.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {session.model}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {ensureDate(session.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                        onClick={(e) => deleteSession(session.id, e)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </CardHeader>

      <Separator />

      {/* Messages Area */}
      <CardContent className="flex-1 p-0 overflow-hidden relative">
        <ScrollArea className="h-full w-full" ref={scrollAreaRef}>
          <div className="p-4 space-y-4 min-h-full">
            {!currentSession ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center space-y-4">
                  <Bot className="w-12 h-12 mx-auto text-muted-foreground" />
                  <div>
                    <h3 className="text-lg font-medium">No Active Session</h3>
                    <p className="text-sm text-muted-foreground">
                      Create a new session to start chatting
                    </p>
                  </div>
                  <Button onClick={createNewSession}>
                    <Plus className="w-4 h-4 mr-2" />
                    Start New Session
                  </Button>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center space-y-4">
                  <Bot className="w-12 h-12 mx-auto text-muted-foreground" />
                  <div>
                    <h3 className="text-lg font-medium">Welcome to GLM Chat</h3>
                    <p className="text-sm text-muted-foreground">
                      Start a conversation with the AI assistant
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              messages.map(message => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Bot className="w-4 h-4 text-primary" />
                      </div>
                    </div>
                  )}
                  
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                  
                  {message.role === 'user' && (
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                        <User className="w-4 h-4 text-primary-foreground" />
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
            
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        
        {/* Scroll to bottom button */}
        {showScrollButton && (
          <Button
            variant="outline"
            size="sm"
            className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-background/80 backdrop-blur-sm border-border/50 shadow-md rounded-full p-2 h-10 w-10 hover:bg-background"
            onClick={scrollToBottom}
          >
            <ChevronDown className="w-5 h-5" />
          </Button>
        )}
      </CardContent>

      {/* Input Area */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            disabled={!currentSession || isLoading}
            className="flex-1"
          />
          {isLoading ? (
            <Button
              variant="outline"
              size="sm"
              onClick={stopGeneration}
            >
              <Square className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              onClick={sendMessage}
              disabled={!input.trim() || !currentSession}
              size="sm"
            >
              <Send className="w-4 h-4" />
            </Button>
          )}
        </div>
        
        {currentSession && (
          <p className="text-xs text-muted-foreground mt-2">
            Session: {currentSession.name} • Model: {currentSession.model}
          </p>
        )}
      </div>
    </>
  )}
    </div>
  );
}