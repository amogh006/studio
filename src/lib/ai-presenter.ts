
class AudioChunkManager {
    private chunks: Map<string, { parts: Map<number, string>, totalParts: number }>;
    private completedChunks: { id: string, data: string, isFinal: boolean }[];
    private currentAudio: HTMLAudioElement | null;
    private isPlaying: boolean;
    private onPlaybackComplete: () => void;

    constructor(onPlaybackComplete: () => void) {
        this.chunks = new Map();
        this.completedChunks = [];
        this.currentAudio = null;
        this.isPlaying = false;
        this.onPlaybackComplete = onPlaybackComplete;
    }

    addChunk(chunkId: string, audioData: string, part: number | null, totalParts: number | null, isFinal: boolean) {
        if (part && totalParts) {
            const baseId = chunkId.split('-')[0];
            if (!this.chunks.has(baseId)) {
                this.chunks.set(baseId, { parts: new Map(), totalParts });
            }
            
            this.chunks.get(baseId)!.parts.set(part, audioData);
            
            if (this.chunks.get(baseId)!.parts.size === totalParts) {
                const completeAudio = this.reconstructChunk(baseId);
                this.completedChunks.push({ id: baseId, data: completeAudio, isFinal });
                this.chunks.delete(baseId);
                this.playNext();
            }
        } else {
            this.completedChunks.push({ id: chunkId, data: audioData, isFinal });
            this.playNext();
        }
    }

    private reconstructChunk(baseId: string): string {
        const chunk = this.chunks.get(baseId);
        if (!chunk) return '';
        let completeData = '';
        for (let i = 1; i <= chunk.totalParts; i++) {
            completeData += chunk.parts.get(i) || '';
        }
        return completeData;
    }

    private async playNext() {
        if (this.isPlaying || this.completedChunks.length === 0) return;
        
        this.isPlaying = true;
        const chunk = this.completedChunks.shift();
        if (chunk) {
            await this.playAudio(chunk.data);
            this.isPlaying = false;
            
            const isLastChunkAndPlaybackFinished = chunk.isFinal && this.completedChunks.length === 0;

            if (this.completedChunks.length > 0) {
                 this.playNext();
            } else if (isLastChunkAndPlaybackFinished) {
                 this.onPlaybackComplete();
            }
        } else {
            this.isPlaying = false;
        }
    }

    private playAudio(audioDataB64: string): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                const audio = new Audio();
                // Correctly decode base64 and create Blob
                const byteCharacters = atob(audioDataB64);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const audioBlob = new Blob([byteArray], { type: 'audio/mpeg' });
                
                audio.src = URL.createObjectURL(audioBlob);
                audio.onended = () => {
                    this.currentAudio = null;
                    resolve();
                };
                audio.onerror = (e) => {
                    console.error("Audio playback error:", e);
                    this.currentAudio = null;
                    reject(new Error("Audio playback failed"));
                };
                
                this.currentAudio = audio;
                audio.play().catch(e => {
                     console.error("Audio play() failed:", e);
                     reject(e);
                });
            } catch (error) {
                console.error("Error setting up audio:", error);
                reject(error);
            }
        });
    }

    stop() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.onended = null;
            this.currentAudio = null;
        }
        this.completedChunks = [];
        this.chunks.clear();
        this.isPlaying = false;
    }
}


interface PresentationControllerCallbacks {
    onStatusChange: (status: string) => void;
    onError: (error: any) => void;
    onSlideChange: (slideNumber: number) => void;
    onComplete: () => void;
}

export class PresentationController {
    private ws: WebSocket | null = null;
    private audioManager: AudioChunkManager;
    private state: string = 'idle'; // idle, presenting, interrupted, paused
    private currentSlide: number = 0;
    private totalSlides: number = 0;
    private presentationData: any = null;
    private callbacks: PresentationControllerCallbacks;
    private uri: string;
    private reconnectAttempts: number = 0;
    private maxReconnectAttempts: number = 5;

    constructor(uri: string, callbacks: PresentationControllerCallbacks) {
        this.uri = uri;
        this.callbacks = callbacks;
        this.audioManager = new AudioChunkManager(() => {
            // This callback is now triggered only after the final audio chunk of a slide has played
            if (this.state === 'presenting') {
                this.send({ type: 'slide_done', slide_number: this.currentSlide });
            }
        });
        this.connect();
    }

    private connect() {
        this.callbacks.onStatusChange('connecting');
        try {
            this.ws = new WebSocket(this.uri);
            
            this.ws.onopen = () => {
                this.reconnectAttempts = 0;
                if(this.presentationData) {
                    this.loadPresentation(this.presentationData);
                } else {
                    this.callbacks.onStatusChange('ready');
                }
            };
            
            this.ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                this.handleMessage(data);
            };
            
            this.ws.onclose = () => {
                this.attemptReconnect();
            };
            
            this.ws.onerror = (error) => {
                this.callbacks.onError(error);
            };
            
        } catch (error) {
            this.callbacks.onError(error);
        }
    }

    private attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => this.connect(), 2000 * this.reconnectAttempts);
        } else {
            this.callbacks.onError('Failed to reconnect to WebSocket server.');
            this.callbacks.onStatusChange('error');
        }
    }

    private send(message: any) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }
    
    loadPresentation(presentationData: any) {
        this.presentationData = presentationData;
        this.totalSlides = presentationData.slides?.length || 0;
        this.send({ type: 'load_presentation', data: presentationData });
        this.callbacks.onStatusChange('ready');
    }

    startPresentation() {
        if (this.state !== 'presenting' && this.totalSlides > 0) {
            this.startSlide(1);
        }
    }

    private startSlide(slideNumber: number) {
        if (this.state === 'presenting') {
            this.audioManager.stop();
        }
        
        this.currentSlide = slideNumber;
        this.state = 'presenting';
        this.callbacks.onStatusChange('presenting');
        this.callbacks.onSlideChange(this.currentSlide);
        
        this.send({
            type: 'slide_start',
            slide_number: slideNumber
        });
    }

    stopPresentation() {
        this.audioManager.stop();
        this.state = 'idle';
        this.callbacks.onStatusChange('ready');
        this.send({ type: 'stop' });
    }

    disconnect() {
        if (this.ws) {
            this.ws.onclose = null; // Prevent reconnect attempts on manual disconnect
            this.ws.close();
        }
        this.audioManager.stop();
        this.state = 'idle';
    }

    private handleMessage(data: any) {
        switch (data.type) {
            case 'audio_chunk':
                this.handleAudioChunk(data);
                break;
            case 'slide_done':
                this.handleSlideDone();
                break;
            case 'error':
                 this.callbacks.onError(data.message || 'Received error from server');
                 this.callbacks.onStatusChange('error');
                 break;
        }
    }

    private handleAudioChunk(data: any) {
        this.audioManager.addChunk(
            data.chunk_id,
            data.audio_data,
            data.part,
            data.total_parts,
            data.is_final
        );
    }
    
    private handleSlideDone() {
        if (this.currentSlide < this.totalSlides) {
            this.startSlide(this.currentSlide + 1);
        } else {
            this.state = 'idle';
            this.callbacks.onComplete();
            this.callbacks.onStatusChange('ready');
        }
    }
}
