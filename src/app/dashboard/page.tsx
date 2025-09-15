"use client";

import { useState, useEffect } from "react";
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import PptUploader from "@/components/ppt-uploader";
import SlidePreview from "@/components/slide-preview";
import PresentationView from "@/components/presentation-view";
import { Sparkles, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const [slides, setSlides] = useState<ImagePlaceholder[] | null>(null);
  const [isPresenting, setIsPresenting] = useState(false);

  const handleUploadSuccess = () => {
    // In a real app, you'd process the uploaded file.
    // Here, we'll just use the placeholder data.
    setSlides(PlaceHolderImages);
  };

  const handleStartPresenting = () => {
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

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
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
            <PptUploader onUploadSuccess={handleUploadSuccess} />
          ) : (
            <SlidePreview slides={slides} onStartPresenting={handleStartPresenting} onReset={handleReset} />
          )}
        </div>
        {isPresenting && slides && (
          <PresentationView slides={slides} onClose={handleClosePresentation} />
        )}
      </main>
    </>
  );
}
