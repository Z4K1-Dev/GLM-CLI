'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Settings, 
  Save, 
  X,
  Check,
  Globe,
  Key,
  Server,
  Thermometer
} from 'lucide-react';

interface Provider {
  id: string;
  name: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

interface SettingsWindowProps {
  onClose: () => void;
}

export function SettingsWindow({ onClose }: SettingsWindowProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [activeProvider, setActiveProvider] = useState<string>('');
  const [isAddingProvider, setIsAddingProvider] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [newProvider, setNewProvider] = useState<Partial<Provider>>({
    name: '',
    apiKey: '',
    baseUrl: '',
    model: '',
    maxTokens: 4000,
    temperature: 0.7
  });

  // Load providers on mount
  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    try {
      const response = await fetch('/api/providers');
      const data = await response.json();
      setProviders(data.providers || []);
      setActiveProvider(data.activeProvider || '');
    } catch (error) {
      console.error('Error loading providers:', error);
    }
  };

  const handleAddProvider = async () => {
    try {
      const response = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProvider)
      });

      if (response.ok) {
        await loadProviders();
        setIsAddingProvider(false);
        setNewProvider({
          name: '',
          apiKey: '',
          baseUrl: '',
          model: '',
          maxTokens: 4000,
          temperature: 0.7
        });
      }
    } catch (error) {
      console.error('Error adding provider:', error);
    }
  };

  const handleUpdateProvider = async () => {
    if (!editingProvider) return;

    try {
      const response = await fetch('/api/providers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingProvider)
      });

      if (response.ok) {
        await loadProviders();
        setEditingProvider(null);
      }
    } catch (error) {
      console.error('Error updating provider:', error);
    }
  };

  const handleDeleteProvider = async (id: string) => {
    try {
      const response = await fetch(`/api/providers?id=${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await loadProviders();
      }
    } catch (error) {
      console.error('Error deleting provider:', error);
    }
  };

  const handleSetActiveProvider = async (providerId: string) => {
    try {
      const response = await fetch('/api/providers/active', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId })
      });

      if (response.ok) {
        setActiveProvider(providerId);
      }
    } catch (error) {
      console.error('Error setting active provider:', error);
    }
  };

  const ProviderForm = ({ provider, onSave, onCancel }: { 
    provider: Partial<Provider>, 
    onSave: () => void, 
    onCancel: () => void 
  }) => {
    // Create a local copy of the provider to avoid direct state mutation
    const [localProvider, setLocalProvider] = useState<Partial<Provider>>(provider);

    return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Provider Name</Label>
        <Input
          id="name"
          value={localProvider.name || ''}
          onChange={(e) => setLocalProvider(prev => ({ ...prev, name: e.target.value }))}
          placeholder="e.g., GLM-4.5-Air"
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="apiKey">API Key</Label>
        <Input
          id="apiKey"
          type="text"
          value={localProvider.apiKey || ''}
          onChange={(e) => {
            // Izinkan hingga 65 karakter
            const value = e.target.value.slice(0, 65);
            setLocalProvider(prev => ({ ...prev, apiKey: value }));
          }}
          placeholder="Enter your API key"
          maxLength={65}
        />
        <p className="text-xs text-muted-foreground">Maximum 65 characters</p>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="baseUrl">Base URL</Label>
        <Input
          id="baseUrl"
          value={localProvider.baseUrl || ''}
          onChange={(e) => setLocalProvider(prev => ({ ...prev, baseUrl: e.target.value }))}
          placeholder="https://api.example.com/v1"
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="model">Model</Label>
        <Input
          id="model"
          value={localProvider.model || ''}
          onChange={(e) => setLocalProvider(prev => ({ ...prev, model: e.target.value }))}
          placeholder="e.g., gpt-4, claude-3"
        />
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="maxTokens">Max Tokens</Label>
          <Input
            id="maxTokens"
            type="number"
            value={localProvider.maxTokens || 4000}
            onChange={(e) => setLocalProvider(prev => ({ ...prev, maxTokens: parseInt(e.target.value) || 4000 }))}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="temperature">Temperature</Label>
          <Input
            id="temperature"
            type="number"
            step="0.1"
            min="0"
            max="2"
            value={localProvider.temperature || 0.7}
            onChange={(e) => setLocalProvider(prev => ({ ...prev, temperature: parseFloat(e.target.value) || 0.7 }))}
          />
        </div>
      </div>
      
      <div className="flex justify-end space-x-2 pt-4">
        <Button variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancel
        </Button>
        <Button onClick={() => {
          // Update the original provider object with local changes
          Object.assign(provider, localProvider);
          onSave();
        }}>
          <Save className="w-4 h-4 mr-2" />
          Save
        </Button>
      </div>
    </div>
  );
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Settings className="w-5 h-5" />
          <h2 className="text-lg font-semibold">AI Provider Settings</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4">
        <div className="space-y-6">
          {/* Active Provider Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Active Provider</CardTitle>
              <CardDescription>
                Select which AI provider to use for conversations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={activeProvider} onValueChange={handleSetActiveProvider}>
                <SelectTrigger>
                  <SelectValue placeholder="Select active provider" />
                </SelectTrigger>
                <SelectContent>
                  {providers.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      {provider.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Providers List */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">AI Providers</CardTitle>
                  <CardDescription>
                    Manage your AI provider configurations
                  </CardDescription>
                </div>
                <Dialog open={isAddingProvider} onOpenChange={setIsAddingProvider}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Provider
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Add New Provider</DialogTitle>
                      <DialogDescription>
                        Configure a new AI provider for your conversations
                      </DialogDescription>
                    </DialogHeader>
                    <ProviderForm
                      provider={newProvider}
                      onSave={handleAddProvider}
                      onCancel={() => setIsAddingProvider(false)}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="max-h-96">
                <div className="space-y-3">
                  {providers.map((provider) => (
                    <div key={provider.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-medium">{provider.name}</h3>
                            {provider.id === activeProvider && (
                              <Badge variant="default" className="text-xs">
                                Active
                              </Badge>
                            )}
                          </div>
                          
                          <div className="space-y-1 text-sm text-muted-foreground">
                            <div className="flex items-center space-x-2">
                              <Key className="w-3 h-3" />
                              <span className="font-mono text-xs">
                                {provider.apiKey.substring(0, 20)}...
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Server className="w-3 h-3" />
                              <span className="truncate">{provider.baseUrl}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Globe className="w-3 h-3" />
                              <span>{provider.model}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Thermometer className="w-3 h-3" />
                              <span>Max: {provider.maxTokens}, Temp: {provider.temperature}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-1 ml-4">
                          <Dialog
                            open={editingProvider?.id === provider.id}
                            onOpenChange={(open) => {
                              if (!open) setEditingProvider(null);
                            }}
                          >
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingProvider(provider)}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Edit Provider</DialogTitle>
                                <DialogDescription>
                                  Update provider configuration
                                </DialogDescription>
                              </DialogHeader>
                              {editingProvider && (
                                <ProviderForm
                                  provider={editingProvider}
                                  onSave={handleUpdateProvider}
                                  onCancel={() => setEditingProvider(null)}
                                />
                              )}
                            </DialogContent>
                          </Dialog>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProvider(provider.id)}
                            disabled={providers.length === 1}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {providers.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No providers configured</p>
                      <p className="text-sm">Add your first AI provider to get started</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}