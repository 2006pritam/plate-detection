import React, { useState, useCallback, useRef } from 'react';
import { CameraFeed } from './components/CameraFeed';
import { PlateList } from './components/PlateList';
import { ScannedPlate, DetectionResult } from './types';
import { analyzeFrame } from './services/geminiService';
import { Zap, Activity, Shield, Car, Play, Square, Loader2 } from 'lucide-react';

export default function App() {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedPlates, setScannedPlates] = useState<ScannedPlate[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Use a ref to prevent multiple overlapping requests if Gemini is slow
  const isBusyRef = useRef(false);

  const handleFrameCapture = useCallback(async (base64Image: string) => {
    if (isBusyRef.current || !isScanning) return;

    isBusyRef.current = true;
    setIsProcessing(true);

    try {
      const result: DetectionResult = await analyzeFrame(base64Image);

      if (result.detected && result.plateNumber) {
        // Prevent duplicate entries for the same plate within last 5 seconds
        setScannedPlates(prev => {
            const lastSeen = prev.find(p => p.plateNumber === result.plateNumber);
            const now = Date.now();
            
            // If seen in last 10 seconds, just update timestamp (or ignore to keep list clean)
            if (lastSeen && (now - lastSeen.timestamp < 10000)) {
                return prev; 
            }

            const newPlate: ScannedPlate = {
                ...result,
                id: crypto.randomUUID(),
                timestamp: now,
                thumbnail: base64Image
            };
            return [newPlate, ...prev];
        });
      }
    } catch (error) {
      console.error("Frame analysis failed:", error);
    } finally {
      setIsProcessing(false);
      // Add a small cooldown even if successful to prevent API spamming
      setTimeout(() => {
        isBusyRef.current = false;
      }, 500); 
    }
  }, [isScanning]);

  const toggleScanning = () => {
    setIsScanning(!isScanning);
    isBusyRef.current = false; // Reset busy state
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/20">
                <Shield className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">PlateWatch<span className="text-cyan-400">AI</span></h1>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">System Online</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="hidden md:flex items-center gap-6 text-xs font-mono text-slate-400 mr-4">
                <div className="flex flex-col items-end">
                    <span className="text-slate-500">SESSION ID</span>
                    <span className="text-cyan-400">#8X29-L7</span>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-slate-500">MODEL</span>
                    <span className="text-green-400">GEMINI-2.5-FLASH</span>
                </div>
             </div>

            <button
              onClick={toggleScanning}
              className={`
                flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold transition-all duration-300 font-mono text-sm border
                ${isScanning 
                  ? 'bg-red-500/10 text-red-400 border-red-500/50 hover:bg-red-500/20' 
                  : 'bg-cyan-500 text-slate-950 border-cyan-400 hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
                }
              `}
            >
              {isScanning ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  STOP SCAN
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  START SCAN
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 lg:h-[calc(100vh-4rem)] flex flex-col lg:flex-row gap-6">
        
        {/* Left Column: Camera View */}
        <div className="flex-1 flex flex-col gap-4 min-h-[50vh]">
          {/* Main Feed */}
          <div className="flex-1 rounded-2xl border border-slate-800 bg-slate-900/50 p-1.5 shadow-2xl relative overflow-hidden group">
            <CameraFeed 
              onFrameCapture={handleFrameCapture} 
              isScanning={isScanning}
              intervalMs={2000} // Scan every 2 seconds
            />
            
            {/* Processing Indicator Overlay */}
            {isProcessing && (
              <div className="absolute top-6 right-6 flex items-center gap-2 bg-black/60 backdrop-blur text-cyan-400 px-3 py-1.5 rounded-full border border-cyan-500/30 text-xs font-mono">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                PROCESSING
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4 h-24">
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex flex-col justify-center">
              <span className="text-xs font-mono text-slate-500 uppercase mb-1">Total Detected</span>
              <div className="flex items-end gap-2">
                <span className="text-2xl font-bold text-white">{scannedPlates.length}</span>
                <Car className="w-4 h-4 text-cyan-500 mb-1.5" />
              </div>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex flex-col justify-center">
              <span className="text-xs font-mono text-slate-500 uppercase mb-1">Scanning Speed</span>
              <div className="flex items-end gap-2">
                <span className="text-2xl font-bold text-white">~2.0</span>
                <span className="text-xs font-mono text-slate-500 mb-1.5">SEC/FRAME</span>
                <Zap className="w-4 h-4 text-yellow-500 mb-1.5 ml-auto" />
              </div>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex flex-col justify-center">
              <span className="text-xs font-mono text-slate-500 uppercase mb-1">Status</span>
              <div className="flex items-end gap-2">
                <span className={`text-sm font-bold ${isScanning ? 'text-green-400' : 'text-slate-400'}`}>
                  {isScanning ? 'ACTIVE MONITORING' : 'STANDBY MODE'}
                </span>
                <Activity className={`w-4 h-4 mb-1.5 ml-auto ${isScanning ? 'text-green-500 animate-pulse' : 'text-slate-600'}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Logs */}
        <div className="lg:w-96 flex flex-col bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-lg h-[400px] lg:h-auto">
          <div className="p-4 border-b border-slate-800 bg-slate-900/30 flex justify-between items-center">
            <h2 className="font-bold text-sm text-slate-300 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-500" />
              DETECTION LOG
            </h2>
            <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-2 py-1 rounded border border-slate-800">
              REALTIME
            </span>
          </div>
          
          <div className="flex-1 overflow-hidden p-4 bg-slate-950/50 relative">
             <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
             <PlateList plates={scannedPlates} />
          </div>
          
          {/* Footer of log */}
          <div className="p-3 bg-slate-900 border-t border-slate-800 text-[10px] font-mono text-center text-slate-500">
             PLATEWATCH AI v1.0.0
          </div>
        </div>
      </main>
    </div>
  );
}
