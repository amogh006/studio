// @ts-nocheck

class AudioChunkManager {
    constructor() {
        this.chunks = new Map(); // chunk_id -> {parts: Map, totalParts: number}
        this.completedChunks = [];
        this.currentAudio = null;
    }
    
    addChunk(chunkId, audioData, part, totalParts, isFinal) {
        if (part && totalParts) {
            // Handle split chunks
            const baseId = chunkId.split('-')[0];
            if (!this.chunks.has(baseId)) {
                this.chunks.set(baseId, {parts: new Map(), totalParts});
            }
            
            this.chunks.get(baseId).parts.set(part, audioData);
            
            // Check if complete
            if (this.chunks.get(baseId).parts.size === totalParts) {
                const completeAudio = this.reconstructChunk(baseId);
                this.completedChunks.push({id: baseId, data: completeAudio, isFinal});
                this.chunks.delete(baseId);
                return completeAudio;
            }
        } else {
            // Single chunk
            this.completedChunks.push({id: chunkId, data: audioData, isFinal});
            return audioData;
        }
        return null;
    }
    
    reconstructChunk(baseId) {
        const chunk = this.chunks.get(baseId);
        let completeData = '';
        for (let i = 1; i <= chunk.totalParts; i++) {
            completeData += chunk.parts.get(i);
        }
        return completeData;
    }
    
    playNext() {
        if (this.completedChunks.length === 0) return Promise.resolve(null);
        
        const chunk = this.completedChunks.shift();
        return this.playAudio(chunk.data).then(() => chunk.isFinal);
    }
    
    playAudio(audioDataB64) {
        return new Promise((resolve, reject) => {
            const audio = new Audio();
            // Correctly decode base64 string
            const byteCharacters = atob(audioDataB64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const audioBlob = new Blob([byteArray], {type: 'audio/mpeg'});
            
            audio.src = URL.createObjectURL(audioBlob);
            audio.onended = () => {
                this.currentAudio = null;
                URL.revokeObjectURL(audio.src);
                resolve();
            };
            audio.onerror = (e) => {
                this.currentAudio = null;
                URL.revokeObjectURL(audio.src);
                reject(e);
            };
            
            this.currentAudio = audio;
            audio.play().catch(e => {
                console.error("Audio play failed:", e);
                reject(e);
            });
        });
    }
    
    stop() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio = null;
        }
        this.completedChunks = [];
        this.chunks.clear();
    }
}

export class PresentationController {
    constructor(wsUri, callbacks) {
        this.wsUri = wsUri;
        this.callbacks = callbacks;
        this.ws = null;
        this.audioManager = new AudioChunkManager();
        this.state = 'idle';
        this.currentSlide = 0;
        this.totalSlides = 0;
        this.presentationData = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    _setState(newState) {
        if (this.state === newState) return;
        this.state = newState;
        this.callbacks.onStateChange(newState);
    }

    connect() {
        this._setState('connecting');
        this.callbacks.onStatusUpdate('Connecting to AI Presenter...');

        try {
            this.ws = new WebSocket(this.wsUri);
            
            this.ws.onopen = () => {
                this.reconnectAttempts = 0;
                this._setState('ready');
                this.callbacks.onStatusUpdate('Ready to start presentation.');
            };
            
            this.ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                this.handleMessage(data);
            };
            
            this.ws.onclose = () => {
                this.attemptReconnect();
            };
            
            this.ws.onerror = (error) => {
                console.error("WebSocket Error:", error);
                this.callbacks.onError(error);
            };
            
        } catch (error) {
            console.error("WebSocket Connection Error:", error);
            this.callbacks.onError(error);
        }
    }

    attemptReconnect() {
        this.ws = null;
        if (this.state === 'idle') return;

        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = 2000 * this.reconnectAttempts;
            this._setState('connecting');
            this.callbacks.onStatusUpdate(`Connection lost. Reconnecting in ${delay/1000}s...`);
            setTimeout(() => this.connect(), delay);
        } else {
            this._setState('idle');
            this.callbacks.onError(new Error('Failed to reconnect to the server.'));
        }
    }

    send(message) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }

    loadPresentation(presentationData) {
        this.presentationData = presentationData;
        this.totalSlides = presentationData.slides?.length || 0;
        this._setState('loading');
        this.callbacks.onStatusUpdate('Loading presentation...');
        this.send({
            type: 'load_presentation',
            data: presentationData
        });
        
        // Assume load is successful and start slide 1
        this.startSlide(1);
    }
    
    startSlide(slideNumber) {
        if (this.state === 'presenting' && this.currentSlide === slideNumber) return;
        
        this.audioManager.stop();
        this.currentSlide = slideNumber;
        this.callbacks.onSlideChange(slideNumber);
        this._setState('presenting');
        this.callbacks.onStatusUpdate(`Presenting slide ${slideNumber}...`);

        this.send({
            type: 'slide_start',
            slide_number: slideNumber
        });
    }

    stop() {
        if (this.state === 'idle') return;
        this.audioManager.stop();
        this.send({type: 'stop'});
        this._setState('idle');
        this.callbacks.onStatusUpdate('Presentation stopped.');
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }
    
    handleMessage(data) {
        switch (data.type) {
            case 'audio_chunk':
                this.handleAudioChunk(data);
                break;
            case 'slide_done':
                this.handleSlideDone();
                break;
            case 'status':
                this.callbacks.onStatusUpdate(data.message);
                break;
        }
    }
    
    async handleAudioChunk(data) {
        this.audioManager.addChunk(
            data.chunk_id,
            data.audio_data,
            data.part,
            data.total_parts,
            data.is_final
        );

        if (this.state === 'presenting' && !this.audioManager.currentAudio) {
            const isFinal = await this.audioManager.playNext();
            if(isFinal) {
                this.handleSlideDone();
            }
        }
    }

    handleSlideDone() {
        if (this.currentSlide < this.totalSlides) {
            this.startSlide(this.currentSlide + 1);
        } else {
            this._setState('done');
            this.callbacks.onStatusUpdate('Presentation finished.');
        }
    }
}
