"use client";

import type { ImagePlaceholder } from "@/lib/placeholder-images";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Presentation, RefreshCcw } from "lucide-react";

interface SlidePreviewProps {
  slides: ImagePlaceholder[];
  onStartPresenting: () => void;
  onReset: () => void;
}

export default function SlidePreview({ slides, onStartPresenting, onReset }: SlidePreviewProps) {
  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight font-headline">Presentation Preview</h2>
          <p className="text-muted-foreground">Here are the slides from your presentation. Ready to go live?</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" onClick={onReset}>
                <RefreshCcw className="mr-2 h-4 w-4"/>
                Upload New
            </Button>
            <Button onClick={onStartPresenting}>
                <Presentation className="mr-2 h-4 w-4" />
                Present
            </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {slides.map((slide, index) => (
          <Card key={slide.id} className="overflow-hidden group">
            <CardContent className="p-0">
              <div className="relative aspect-video">
                <Image
                  src={slide.imageUrl}
                  alt={slide.description}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  data-ai-hint={slide.imageHint}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-0 left-0 p-4 text-white">
                  <p className="font-bold text-sm">Slide {index + 1}</p>
                  <p className="text-xs opacity-90 truncate">{slide.description}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
