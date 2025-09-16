"use client";

import { useState, useRef, useEffect } from "react";
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import PptUploader from "@/components/ppt-uploader";
import SlidePreview from "@/components/slide-preview";
import PresentationView from "@/components/presentation-view";
import { Sparkles, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

function WebSocketTestClient() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  
  const uri = "wss://38.80.152.249:32960/ws/presentation";

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prevLogs => [...prevLogs, `${timestamp}: ${message}`]);
  };

  const connect = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      addLog("Already connected.");
      return;
    }

    addLog(`Attempting to connect to ${uri}...`);
    try {
      ws.current = new WebSocket(uri);

      ws.current.onopen = () => {
        setIsConnected(true);
        addLog("Connection successful!");
      };

      ws.current.onmessage = (event) => {
        addLog(`Received message: ${event.data}`);
      };

      ws.current.onerror = (event) => {
        console.error("WebSocket error:", event);
        addLog("An error occurred with the connection.");
      };

      ws.current.onclose = () => {
        setIsConnected(false);
        addLog("Connection closed.");
        ws.current = null;
      };
    } catch (error) {
       if (error instanceof Error) {
         addLog(`Connection failed: ${error.message}`);
       } else {
         addLog(`An unknown error occurred during connection.`);
       }
    }
  };

  const disconnect = () => {
    if (ws.current) {
      ws.current.close();
      addLog("Disconnecting...");
    } else {
      addLog("Not connected.");
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>WebSocket Test Client</CardTitle>
          <Badge variant={isConnected ? "default" : "destructive"}>
            {isConnected ? "Connected" : "Disconnected"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button onClick={connect} disabled={isConnected}>Connect</Button>
          <Button onClick={disconnect} disabled={!isConnected} variant="outline">Disconnect</Button>
        </div>
        <p className="text-sm text-muted-foreground">Endpoint: {uri}</p>
        <ScrollArea className="h-48 w-full rounded-md border p-4 font-mono text-sm">
          {logs.length > 0 ? logs.map((log, index) => <div key={index}>{log}</div>) : "No logs yet."}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}


export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [slides, setSlides] = useState<ImagePlaceholder[] | null>(null);
  const [isPresenting, setIsPresenting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleFileUpload = async (file: File) => {
    setIsGenerating(true);
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/convert', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to convert presentation');
      }

      const data = await response.json();
      
      if (data.status === 'success' && data.slides) {
        const formattedSlides: ImagePlaceholder[] = data.slides.map((slide: any) => ({
          id: `slide-${slide.slide_number}`,
          description: `Slide ${slide.slide_number}`,
          imageUrl: `data:${slide.content_type};base64,${slide.image_data}`,
          imageHint: 'presentation slide'
        }));
        setSlides(formattedSlides);
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      toast({
        variant: "destructive",
        title: "Conversion Failed",
        description: errorMessage,
      });
      setSlides(null);
    } finally {
      setIsGenerating(false);
    }
  };


  const handleStartPresenting = () => {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => {
        console.log(`Full-screen request failed: ${err.message}`);
      });
    }
    setIsPresenting(true);
  };

  const handleClosePresentation = () => {
    setIsPresenting(false);
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  };

  const handleReset = () => {
    setSlides(null);
  }

  if (isPresenting && slides) {
    return <PresentationView slides={slides} onClose={handleClosePresentation} />;
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-background/80 backdrop-blur-sm border-b">
        <div className="flex items-center gap-2">
           <Sparkles className="h-6 w-6 text-primary" style={{ color: 'hsl(var(--primary))' }} />
          <h1 className="text-xl font-semibold font-headline">SlidesAI</h1>
        </div>
        <Button variant="ghost" size="sm" onClick={() => router.push('/')}>
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </header>
      <main className="flex min-h-screen flex-col items-center justify-center p-4 pt-24">
         <Tabs defaultValue="uploader" className="w-full max-w-4xl">
           <TabsList className="grid w-full grid-cols-2">
             <TabsTrigger value="uploader">Presentation Uploader</TabsTrigger>
             <TabsTrigger value="ws-test">WebSocket Test</TabsTrigger>
           </TabsList>
           <TabsContent value="uploader">
             {!slides ? (
               <PptUploader onFileUpload={handleFileUpload} isUploading={isGenerating} />
             ) : (
               <SlidePreview slides={slides} onStartPresenting={handleStartPresenting} onReset={handleReset} />
             )}
           </TabsContent>
           <TabsContent value="ws-test">
             <div className="flex justify-center py-8">
               <WebSocketTestClient />
             </div>
           </TabsContent>
         </Tabs>
      </main>
    </>
  );
}
