"use client";

import * as React from 'react';
import { useEffect, useCallback } from 'react';
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

interface PresentationViewProps {
  slides: ImagePlaceholder[];
  onClose: () => void;
}

export default function PresentationView({ slides, onClose }: PresentationViewProps) {
  const [api, setApi] = React.useState<CarouselApi>()
  const [current, setCurrent] = React.useState(0)
  const [count, setCount] = React.useState(0)

  useEffect(() => {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    }
  }, []);

  React.useEffect(() => {
    if (!api) {
      return
    }
 
    setCount(api.scrollSnapList().length)
    setCurrent(api.selectedScrollSnap() + 1)
 
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1)
    })
  }, [api])

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') {
      api?.scrollNext();
    } else if (event.key === 'ArrowLeft') {
      api?.scrollPrev();
    } else if (event.key === 'Escape') {
      onClose();
    }
  }, [api, onClose]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      <div className="absolute top-4 right-4 z-20 flex items-center gap-4">
         <div className="text-white bg-black/50 px-3 py-1.5 rounded-md text-sm">
           Slide {current} of {count}
         </div>
         <Button variant="secondary" size="icon" onClick={onClose} aria-label="Close presentation">
            <X className="h-5 w-5" />
         </Button>
      </div>

      <Carousel setApi={setApi} className="w-full h-full flex items-center justify-center">
        <CarouselContent className="w-full h-full">
          {slides.map((slide) => (
            <CarouselItem key={slide.id} className="flex items-center justify-center">
              <div className="relative w-full h-full max-w-screen-2xl aspect-video max-h-[90vh]">
                 <Image
                    src={slide.imageUrl}
                    alt={slide.description}
                    fill
                    className="object-contain"
                    data-ai-hint={slide.imageHint}
                    sizes="(max-width: 768px) 100vw, 80vw"
                  />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="absolute left-4 z-10 text-white bg-black/30 hover:bg-black/50 border-none h-12 w-12">
            <ChevronLeft className="h-6 w-6"/>
        </CarouselPrevious>
        <CarouselNext className="absolute right-4 z-10 text-white bg-black/30 hover:bg-black/50 border-none h-12 w-12">
            <ChevronRight className="h-6 w-6"/>
        </CarouselNext>
      </Carousel>
    </div>
  );
}
