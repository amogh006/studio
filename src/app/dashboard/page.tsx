"use client";

import { useState, useEffect } from "react";
import type { ImagePlaceholder } from "@/lib/placeholder-images";
import PptUploader from "@/components/ppt-uploader";
import SlidePreview from "@/components/slide-preview";
import PresentationView from "@/components/presentation-view";
import { Sparkles, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { generateSlides } from "@/ai/flows/generate-slides-flow";
import { useToast } from "@/hooks/use-toast";

export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [slides, setSlides] = useState<ImagePlaceholder[] | null>(null);
  const [isPresenting, setIsPresenting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleFileUpload = async (file: File) => {
    setIsGenerating(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUri = event.target?.result as string;
        if (dataUri) {
          const result = await generateSlides({ presentationDataUri: dataUri });
          const generatedSlides = result.slides.map((slide, index) => ({
            ...slide,
            imageUrl: `https://picsum.photos/seed/gen${index}/${1280}/${720}`,
          }));
          setSlides(generatedSlides);
        }
      };
      reader.onerror = (error) => {
        console.error("Error reading file:", error);
        toast({
            variant: "destructive",
            title: "File Read Error",
            description: "Could not read the uploaded file. Please try again.",
        });
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error generating slides:", error);
      toast({
        variant: "destructive",
        title: "AI Generation Failed",
        description: "Could not generate slides from the presentation. Please try again.",
      });
    } finally {
      setIsGenerating(false);
    }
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
            <PptUploader onFileUpload={handleFileUpload} isUploading={isGenerating} />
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
