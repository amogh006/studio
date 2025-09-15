"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileUp, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface PptUploaderProps {
  onFileUpload: (file: File) => void;
  isUploading: boolean;
}

export default function PptUploader({ onFileUpload, isUploading }: PptUploaderProps) {

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileUpload(acceptedFiles[0]);
    }
  }, [onFileUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.ms-powerpoint': ['.ppt'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
    },
    maxFiles: 1,
  });
  
  return (
    <div className="flex items-center justify-center">
        <Card className="w-full max-w-lg text-center">
            <CardHeader>
                <CardTitle>Upload Your Presentation</CardTitle>
                <CardDescription>Drag and drop a .ppt or .pptx file, or click to select a file.</CardDescription>
            </CardHeader>
            <CardContent>
                {isUploading ? (
                    <div className="space-y-4">
                        <Loader2 className="h-12 w-12 mx-auto animate-spin text-primary" style={{ color: 'hsl(var(--primary))' }} />
                        <p>Generating slides with AI...</p>
                        <p className="text-sm text-muted-foreground">This may take a moment.</p>
                    </div>
                ) : (
                    <div
                        {...getRootProps()}
                        className={`p-12 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                            isDragActive ? "border-primary bg-accent" : "border-border hover:border-primary/50 hover:bg-accent/50"
                        }`}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground">
                            <FileUp className="h-12 w-12" />
                            {isDragActive ? (
                                <p>Drop the file here...</p>
                            ) : (
                                <p>Drag 'n' drop a file here, or click to select a file</p>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    </div>
  );
}
