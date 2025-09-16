"use client";

import * as React from 'react';
import { useEffect, useState, useRef, useCallback } from 'react';
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { X, Mic, MicOff, Loader2 } from "lucide-react";
import { PresentationController } from '@/lib/ai-presenter';

interface AIPresenterProps {
  slides: ImagePlaceholder[];
  onClose: () => void;
}

export default function AIPresenter({ slides, onClose }: AIPresenterProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);

  const [presentationState, setPresentationState] = useState('idle'); // idle, connecting, loading, presenting, done
  const [statusMessage, setStatusMessage] = useState('Connecting to AI Presenter...');
  const controllerRef = useRef<PresentationController | null>(null);

  useEffect(() => {
    // Initialize PresentationController
    if (!controllerRef.current) {
        const wsUri = 'wss://j5xuxjhkdpp9wg-8000.proxy.runpod.net/ws';
        const controller = new PresentationController(wsUri, {
            onStateChange: setPresentationState,
            onStatusUpdate: setStatusMessage,
            onSlideChange: (slideNumber) => {
                api?.scrollTo(slideNumber - 1);
            },
            onError: (error) => {
                console.error("Presentation Error:", error);
                setStatusMessage('An error occurred. Please try again.');
                setPresentationState('idle');
            }
        });
        controllerRef.current = controller;
        controller.connect();
    }

    // Cleanup on unmount
    return () => {
      controllerRef.current?.stop();
    };
  }, [api]);

  useEffect(() => {
    if (!api) return;
 
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);
 
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);

  const handleStartPresentation = () => {
    if (controllerRef.current) {
      const presentationData = {
        slides: slides.map((slide, index) => ({
          slide_number: index + 1,
          notes: slide.description, // Assuming description can be used as notes
        }))
      };
      controllerRef.current.loadPresentation(presentationData);
    }
  };

  const handleStopPresentation = () => {
    controllerRef.current?.stop();
  };

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const renderStatus = () => {
    return (
        <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center text-white gap-4">
            {presentationState === 'connecting' || presentationState === 'loading' ? (
                <Loader2 className="h-12 w-12 animate-spin" />
            ) : (
                <Mic className="h-12 w-12" />
            )}
            <p className="text-xl font-medium">{statusMessage}</p>
            {presentationState === 'ready' && (
                <Button onClick={handleStartPresentation}>Start Presentation</Button>
            )}
        </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      {presentationState !== 'presenting' && renderStatus()}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-4">
         <div className="text-white bg-black/50 px-3 py-1.5 rounded-md text-sm">
           Slide {current} of {count}
         </div>
         {presentationState === 'presenting' ? (
             <Button variant="destructive" size="icon" onClick={handleStopPresentation} aria-label="Stop presentation">
                <MicOff className="h-5 w-5" />
             </Button>
         ) : (
            <Button variant="secondary" size="icon" onClick={onClose} aria-label="Close presentation">
                <X className="h-5 w-5" />
            </Button>
         )}
      </div>

      <Carousel setApi={setApi} className="w-full h-full flex items-center justify-center">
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
