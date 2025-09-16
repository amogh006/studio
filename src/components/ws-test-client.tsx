"use client";

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function WebSocketTestClient() {
  const [status, setStatus] = useState('Disconnected');
  const [messages, setMessages] = useState<string[]>([]);
  const ws = useRef<WebSocket | null>(null);

  const wsUri = 'ws://j5xuxjhkdpp9wg-8000.proxy.runpod.net/ws/presentation';

  const logMessage = (message: string) => {
    setMessages(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const connect = useCallback(() => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      logMessage('Already connected.');
      return;
    }

    logMessage(`Attempting to connect to ${wsUri}...`);
    setStatus('Connecting...');
    
    try {
      ws.current = new WebSocket(wsUri);

      ws.current.onopen = () => {
        setStatus('Connected');
        logMessage('Connection established.');
        // Send a test message
        ws.current?.send(JSON.stringify({ type: 'hello' }));
      };

      ws.current.onmessage = (event) => {
        logMessage(`Received: ${event.data}`);
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket Error:', error);
        logMessage('Connection error. Check the browser console for details.');
        setStatus('Error');
      };

      ws.current.onclose = (event) => {
        setStatus(`Disconnected (Code: ${event.code})`);
        logMessage(`Connection closed. Reason: ${event.reason || 'No reason given'}`);
        ws.current = null;
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      logMessage(`Connection failed: ${errorMessage}`);
      setStatus('Error');
    }
  }, []);

  const disconnect = useCallback(() => {
    if (ws.current) {
      logMessage('Disconnecting...');
      ws.current.close();
    } else {
        logMessage('Not connected.');
    }
  }, []);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>WebSocket Test Client</CardTitle>
        <CardDescription>
          Use this tool to test the WebSocket connection to the AI Presenter server.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between p-3 bg-muted rounded-md">
            <div className='space-y-1'>
                <Label>Connection Status</Label>
                <p className={`font-mono text-sm font-semibold ${
                    status === 'Connected' ? 'text-green-600' : 
                    status === 'Connecting...' ? 'text-yellow-600' : 
                    'text-red-600'
                }`}>
                    {status}
                </p>
            </div>
            <div className="flex gap-2">
                <Button onClick={connect} disabled={status === 'Connected' || status === 'Connecting...'}>Connect</Button>
                <Button onClick={disconnect} variant="destructive" disabled={status !== 'Connected'}>Disconnect</Button>
            </div>
        </div>

        <div className="space-y-2">
            <Label htmlFor="ws-log">Connection Log</Label>
            <div
            id="ws-log"
            className="h-64 w-full rounded-md border bg-background p-3 text-sm font-mono overflow-y-auto"
            >
            {messages.length === 0 ? (
                <p className="text-muted-foreground">No messages yet...</p>
            ) : (
                messages.map((msg, index) => <div key={index}>{msg}</div>)
            )}
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
