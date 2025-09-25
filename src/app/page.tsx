'use client';

import { useState } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ChatInterface } from '@/components/chat-interface';
import { BrowserPreview } from '@/components/browser-preview';

export default function Home() {
  const [isChatVisible, setIsChatVisible] = useState(true);
  const [isBrowserVisible, setIsBrowserVisible] = useState(true);

  return (
    <div className="h-screen bg-background">
      {/* Main Content */}
      <ResizablePanelGroup direction="horizontal" className="flex-1 h-full">
        {/* Chat Panel */}
        {isChatVisible && (
          <>
            <ResizablePanel defaultSize={40} minSize={20} maxSize={70}>
              <ChatInterface />
            </ResizablePanel>
            <ResizableHandle withHandle />
          </>
        )}

        {/* Browser Preview Panel */}
        {isBrowserVisible && (
          <ResizablePanel defaultSize={60} minSize={30} maxSize={80}>
            <BrowserPreview />
          </ResizablePanel>
        )}
      </ResizablePanelGroup>
    </div>
  );
}