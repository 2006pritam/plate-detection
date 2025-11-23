import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, RefreshCw, AlertCircle } from 'lucide-react';

interface CameraFeedProps {
  onFrameCapture: (base64Image: string) => void;
  isScanning: boolean;
  intervalMs?: number;
}

export const CameraFeed: React.FC<CameraFeedProps> = ({ 
  onFrameCapture, 
  isScanning,
  intervalMs = 2500 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalIdRef = useRef<number | null>(null);

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: 'environment', // Prefer back camera on mobile
            width: { ideal: 1280 },
            height: { ideal: 720 }
          } 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setError(null);
      } catch (err) {
        console.error("Error accessing camera:", err);
        setError("Unable to access camera. Please ensure permissions are granted.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const captureFrame = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          // Compress quality slightly for faster upload/processing
          const base64 = canvas.toDataURL('image/jpeg', 0.8);
          onFrameCapture(base64);
        }
      }
    }
  }, [onFrameCapture]);

  // Handle Scanning Interval
  useEffect(() => {
    if (isScanning && !intervalIdRef.current) {
      // Immediate first capture
      captureFrame();
      // Start interval
      intervalIdRef.current = window.setInterval(captureFrame, intervalMs);
    } else if (!isScanning && intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }

    return () => {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, [isScanning, intervalMs, captureFrame]);

  return (
    <div className="relative w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-800">
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-red-500 p-4 text-center">
          <AlertCircle className="w-12 h-12 mb-2" />
          <p>{error}</p>
        </div>
      ) : (
        <>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Overlay UI */}
          <div className="absolute inset-0 pointer-events-none">
            {/* Viewfinder Corners */}
            <div className="absolute top-4 left-4 w-16 h-16 border-t-4 border-l-4 border-cyan-500/50 rounded-tl-lg" />
            <div className="absolute top-4 right-4 w-16 h-16 border-t-4 border-r-4 border-cyan-500/50 rounded-tr-lg" />
            <div className="absolute bottom-4 left-4 w-16 h-16 border-b-4 border-l-4 border-cyan-500/50 rounded-bl-lg" />
            <div className="absolute bottom-4 right-4 w-16 h-16 border-b-4 border-r-4 border-cyan-500/50 rounded-br-lg" />

            {/* Central Target/Crosshair */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-32 border-2 border-dashed border-cyan-400/30 rounded-lg flex items-center justify-center">
              {isScanning && (
                <div className="w-full h-0.5 bg-red-500/50 absolute animate-pulse" />
              )}
            </div>

            {/* Status Indicator */}
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-slate-900/80 px-3 py-1 rounded-full backdrop-blur-md border border-slate-700">
              {isScanning ? (
                <>
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-xs font-mono font-bold text-red-400">LIVE ANALYSIS</span>
                </>
              ) : (
                <>
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                  <span className="text-xs font-mono font-bold text-slate-400">STANDBY</span>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};