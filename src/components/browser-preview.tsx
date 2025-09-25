'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  File,
  Folder,
  Globe,
  Home,
  RotateCcw
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileItem[];
  content?: string;
}

export function BrowserPreview() {
  const [currentUrl, setCurrentUrl] = useState('http://localhost:3000');
  const [inputUrl, setInputUrl] = useState('http://localhost:3000');
  const [isLoading, setIsLoading] = useState(false);
  const [showFileManager, setShowFileManager] = useState(false);
  const [currentPath, setCurrentPath] = useState('');
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [fileSystem, setFileSystem] = useState<FileItem[]>([]);
  const [isFileSystemLoading, setIsFileSystemLoading] = useState(false);
  const [isFileContentLoading, setIsFileContentLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Function to load directory contents from API
  const loadDirectory = async (path: string) => {
    try {
      setIsFileSystemLoading(true);
      const response = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
      if (!response.ok) {
        throw new Error('Failed to load directory');
      }
      const data = await response.json();
      
      // Convert API response to FileItem format
      const fileItems: FileItem[] = data.items.map((item: any) => ({
        name: item.name,
        path: item.path,
        type: item.type,
        children: item.type === 'folder' ? [] : undefined
      }));
      
      setFileSystem(fileItems);
    } catch (error) {
      console.error('Error loading directory:', error);
    } finally {
      setIsFileSystemLoading(false);
    }
  };

  // Function to load file content from API
  const loadFileContent = async (filePath: string) => {
    try {
      const response = await fetch(`/api/file-content?path=${encodeURIComponent(filePath)}`);
      if (!response.ok) {
        throw new Error('Failed to load file');
      }
      const data = await response.json();
      return data.content;
    } catch (error) {
      console.error('Error loading file content:', error);
      return 'Failed to load file content';
    }
  };

  // Get working directory when component mounts
  useEffect(() => {
    const getWorkingDirectory = async () => {
      try {
        const response = await fetch('/api/config');
        const data = await response.json();
        if (data.workingDirectory) {
          setCurrentPath(data.workingDirectory);
        } else {
          // Fallback to current directory if API doesn't provide working directory
          setCurrentPath('.');
        }
      } catch (error) {
        console.error('Error getting working directory:', error);
        // Fallback to current directory
        setCurrentPath('.');
      }
    };

    getWorkingDirectory();
  }, []);

  // Load initial directory when currentPath changes
  useEffect(() => {
    if (currentPath) {
      loadDirectory(currentPath);
    }
  }, [currentPath]);

  const navigateTo = (url: string) => {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    setCurrentUrl(url);
    setInputUrl(url);
    setIsLoading(true);
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo(inputUrl);
  };

  const refreshPage = () => {
    setIsLoading(true);
    if (iframeRef.current) {
      iframeRef.current.src = currentUrl;
    }
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  const downloadPage = () => {
    const link = document.createElement('a');
    link.href = currentUrl;
    link.download = `page_${new URL(currentUrl).hostname}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleView = () => {
    setShowFileManager(!showFileManager);
    setSelectedFile(null);
  };

  const handleFileClick = async (file: FileItem) => {
    if (file.type === 'folder') {
      // Navigate into folder
      setCurrentPath(file.path);
      setSelectedFile(null);
    } else {
      setSelectedFile(file);
      setIsFileContentLoading(true);
      // Load actual file content
      const content = await loadFileContent(file.path);
      setSelectedFile(prev => prev ? { ...prev, content } : null);
      setIsFileContentLoading(false);
    }
  };

  const navigateUp = () => {
    const pathParts = currentPath.split('/');
    if (pathParts.length > 2) {
      pathParts.pop();
      const newPath = pathParts.join('/');
      setCurrentPath(newPath);
    }
  };

  const renderFileTree = (items: FileItem[], level = 0) => {
    return items.map(item => {
      const isSelected = selectedFile?.path === item.path;

      if (item.type === 'folder') {
        return (
          <div key={item.path}>
            <div
              className={`flex items-center space-x-1 px-2 py-1 hover:bg-accent cursor-pointer rounded text-sm ${
                isSelected ? 'bg-accent' : ''
              }`}
              style={{ paddingLeft: `${level * 12 + 8}px` }}
              onClick={() => handleFileClick(item)}
            >
              <Folder className="w-4 h-4 text-blue-500" />
              <ChevronRight className="w-3 h-3" />
              <span className="select-none">{item.name}</span>
            </div>
          </div>
        );
      } else {
        return (
          <div
            key={item.path}
            className={`flex items-center space-x-1 px-2 py-1 hover:bg-accent cursor-pointer rounded text-sm ${
              isSelected ? 'bg-accent' : ''
            }`}
            style={{ paddingLeft: `${level * 12 + 8}px` }}
            onClick={() => handleFileClick(item)}
          >
            <File className="w-4 h-4 text-gray-500" />
            <span>{item.name}</span>
          </div>
        );
      }
    });
  };

  return (
    <div className="h-full flex flex-col bg-card">
      {/* Top Navigation Bar */}
      <div className="p-2 border-b">
        <div className="flex items-center justify-between">
          {/* Left: Refresh */}
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={refreshPage}
              disabled={isLoading}
              className="h-8 w-8 p-0"
            >
              <RotateCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {/* Center: Address Bar */}
          <div className="flex-1 mx-4">
            <form onSubmit={handleUrlSubmit}>
              <div className="relative">
                <Input
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="Enter URL..."
                  className="pr-10"
                />
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                >
                  <Globe className="w-3 h-3" />
                </Button>
              </div>
            </form>
          </div>

          {/* Right: Download and Toggle */}
          <div className="flex items-center space-x-1">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={downloadPage}
              className="h-8 px-2 flex items-center space-x-1"
              title="Download"
            >
              <Download className="w-4 h-4" />
              <span className="text-sm">Download</span>
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleView}
              className="h-8 w-8 p-0"
              title={showFileManager ? "Switch to Browser" : "Switch to File Manager"}
            >
              {showFileManager ? (
                <Globe className="w-4 h-4" />
              ) : (
                <Folder className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-0">
        <div className="h-full relative">
          {showFileManager ? (
            // File Manager View - VS Code Style
            <div className="h-full flex">
              {/* Left Panel - File Tree */}
              <div className="w-64 border-r bg-muted/30 flex flex-col">
                {/* Path Navigation */}
                <div className="p-2 border-b bg-background">
                  <div className="flex items-center space-x-1 text-sm">
                    <Button variant="ghost" size="sm" onClick={navigateUp} className="h-6 w-6 p-0">
                      <ArrowLeft className="w-3 h-3" />
                    </Button>
                    <Home className="w-4 h-4 text-blue-500" />
                    {currentPath.split('/').slice(1).map((part, index, array) => (
                      <div key={index} className="flex items-center">
                        <span className="text-muted-foreground">/</span>
                        <span className={`font-medium ${index === array.length - 1 ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {part}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* File Tree */}
                <ScrollArea className="flex-1">
                  <div className="p-2">
                    {isFileSystemLoading ? (
                      <div className="flex items-center justify-center py-4">
                        <div className="flex items-center space-x-2">
                          <RotateCcw className="w-4 h-4 animate-spin" />
                          <span className="text-sm">Loading...</span>
                        </div>
                      </div>
                    ) : (
                      renderFileTree(fileSystem)
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Right Panel - File Content */}
              <div className="flex-1 flex flex-col">
                {selectedFile ? (
                  <>
                    {/* File Header */}
                    <div className="p-2 border-b bg-background">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <File className="w-4 h-4 text-gray-500" />
                          <span className="font-medium text-sm">{selectedFile.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {selectedFile.path}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* File Content */}
                    <ScrollArea className="flex-1">
                      <div className="p-4">
                        {isFileContentLoading ? (
                          <div className="flex items-center justify-center py-8">
                            <div className="flex items-center space-x-2">
                              <RotateCcw className="w-4 h-4 animate-spin" />
                              <span className="text-sm">Loading file content...</span>
                            </div>
                          </div>
                        ) : (
                          <pre className="text-sm bg-muted p-4 rounded overflow-x-auto">
                            <code>{selectedFile.content || 'No content available'}</code>
                          </pre>
                        )}
                      </div>
                    </ScrollArea>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center space-y-4">
                      <File className="w-16 h-16 mx-auto text-muted-foreground" />
                      <div>
                        <h3 className="text-lg font-medium">File Manager</h3>
                        <p className="text-sm text-muted-foreground">
                          Select a file from the tree to view its contents
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            // Web View
            <>
              {isLoading && (
                <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10">
                  <div className="flex items-center space-x-2">
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Loading...</span>
                  </div>
                </div>
              )}

              <iframe
                ref={iframeRef}
                src={currentUrl}
                className="w-full h-full border-0"
                onLoad={handleIframeLoad}
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-top-navigation"
                title="Web Preview"
              />

              {/* Security Notice */}
              <div className="absolute top-2 right-2">
                <div className="flex items-center space-x-1 bg-background/90 rounded px-2 py-1 text-xs">
                  <Globe className="w-3 h-3 text-green-500" />
                  <span>Sandboxed</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}