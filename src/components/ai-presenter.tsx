
"use client";

import * as React from 'react';
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { X, Play, Square, Loader2, AlertTriangle, Mic } from "lucide-react";
import { PresentationController } from '@/lib/ai-presenter';

interface AIPresenterProps {
  slides: ImagePlaceholder[];
  onClose: () => void;
}

const WEBSOCKET_URI = 'wss://j5xuxjhkdpp9wg-8000.proxy.runpod.net/ws';

export default function AIPresenter({ slides, onClose }: AIPresenterProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [count, setCount] = React.useState(0);

  const [controller, setController] = React.useState<PresentationController | null>(null);
  const [status, setStatus] = React.useState('idle'); // idle, connecting, ready, presenting, error
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    }

    const newController = new PresentationController(WEBSOCKET_URI, {
      onStatusChange: setStatus,
      onError: (err) => {
        console.error("WebSocket Error:", err);
        const errorMessage = (err instanceof Error) ? err.message : (typeof err === 'string' ? err : 'An unknown error occurred.');
        setError(errorMessage);
        setStatus('error');
      },
      onSlideChange: (slideNumber) => {
        api?.scrollTo(slideNumber - 1);
      },
      onComplete: () => {
        setStatus('ready');
      }
    });

    setController(newController);

    return () => {
      newController.disconnect();
    };
  }, []);

  React.useEffect(() => {
    if (controller && slides.length > 0 && status === 'connecting') {
      const presentationData = { slides: slides.map(s => ({ id: s.id, description: s.description })) };
      controller.loadPresentation(presentationData);
    }
  }, [controller, slides, status]);
  
  React.useEffect(() => {
    if (!api) return;
 
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);
 
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);
  
  const handleStartPresentation = () => {
    if (controller) {
      controller.startPresentation();
    }
  };

  const handleStopPresentation = () => {
    if (controller) {
      controller.stopPresentation();
    }
  };
  
  const handleKeyDown = React.useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [api, onClose]);

  React.useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
  
  const getStatusIndicator = () => {
    switch(status) {
      case 'connecting':
        return <><Loader2 className="h-4 w-4 animate-spin" /> Connecting to AI Presenter...</>;
      case 'ready':
        return <><Mic className="h-4 w-4" /> Ready to Present</>;
      case 'presenting':
        return <><Loader2 className="h-4 w-4 animate-spin" /> Presenting...</>;
      case 'error':
        return <><AlertTriangle className="h-4 w-4 text-destructive" /> Error: {error || 'Connection failed'}</>;
      default:
        return 'SlidesAI Presenter';
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-4">
        <div className="text-white bg-black/50 px-3 py-1.5 rounded-md text-sm flex items-center gap-2">
           {getStatusIndicator()}
        </div>
        <div className="flex items-center gap-2">
            {status === 'ready' && (
                <Button variant="secondary" size="sm" onClick={handleStartPresentation}>
                    <Play className="mr-2 h-4 w-4"/>
                    Start Presenting
                </Button>
            )}
            {status === 'presenting' && (
                <Button variant="destructive" size="sm" onClick={handleStopPresentation}>
                    <Square className="mr-2 h-4 w-4"/>
                    Stop
                </Button>
            )}
            <div className="text-white bg-black/50 px-3 py-1.5 rounded-md text-sm">
                Slide {current} of {count}
            </div>
            <Button variant="secondary" size="icon" onClick={onClose} aria-label="Close presentation">
                <X className="h-5 w-5" />
            </Button>
        </div>
      </div>

      <Carousel setApi={setApi} className="w-full h-full flex items-center justify-center" opts={{draggable: false}}>
        <CarouselContent className="w-full h-full">
          {slides.map((slide) => (
            <CarouselItem key={slide.id} className="flex items-center justify-center">
              <div className="relative w-[95vw] h-[95vh]">
                 <Image
                    src={slide.imageUrl}
                    alt={slide.description}
                    width={1280}
                    height={720}
                    className="object-contain"
                    data-ai-hint={slide.imageHint}
                    priority
                  />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  );
}
