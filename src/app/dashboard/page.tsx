"use client";

import { useState, useEffect } from "react";
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import PptUploader from "@/components/ppt-uploader";
import SlidePreview from "@/components/slide-preview";
import AIPresenter from "@/components/ai-presenter";
import { Sparkles, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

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
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
        // Fallback for when fullscreen fails but we still want to present
        setIsPresenting(true);
      });
    } else {
       setIsPresenting(true);
    }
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

  useEffect(() => {
    const handleFullscreenChange = () => {
      // If fullscreen is entered, show presenter. If exited, hide it.
      if (document.fullscreenElement) {
        setIsPresenting(true);
      } else {
        setIsPresenting(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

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
        <div className="w-full max-w-6xl">
          {!slides ? (
            <PptUploader onFileUpload={handleFileUpload} isUploading={isGenerating} />
          ) : (
            <SlidePreview slides={slides} onStartPresenting={handleStartPresenting} onReset={handleReset} />
          )}
        </div>
        {isPresenting && slides && (
          <AIPresenter slides={slides} onClose={handleClosePresentation} />
        )}
      </main>
    </>
  );
}
