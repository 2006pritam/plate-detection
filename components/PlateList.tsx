import React from 'react';
import { ScannedPlate } from '../types';
import { Clock, MapPin, Car, CheckCircle } from 'lucide-react';

interface PlateListProps {
  plates: ScannedPlate[];
}

export const PlateList: React.FC<PlateListProps> = ({ plates }) => {
  if (plates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500">
        <Car className="w-12 h-12 mb-3 opacity-20" />
        <p className="text-sm font-mono">No plates detected yet.</p>
        <p className="text-xs opacity-60">Start scanning to begin.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 h-full overflow-y-auto pr-2 pb-20">
      {plates.map((plate) => (
        <div 
          key={plate.id} 
          className="bg-slate-900/50 border border-slate-800 rounded-lg p-3 hover:border-cyan-500/30 transition-colors flex gap-3 animate-in fade-in slide-in-from-right-4 duration-300"
        >
          {/* Thumbnail */}
          {plate.thumbnail && (
            <div className="w-20 h-20 rounded bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700 relative">
              <img 
                src={plate.thumbnail} 
                alt="Plate Crop" 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            </div>
          )}

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-1">
              <div className="font-mono text-xl font-bold text-cyan-400 tracking-wider truncate">
                {plate.plateNumber}
              </div>
              <div className="flex items-center text-xs text-slate-500 font-mono">
                <Clock className="w-3 h-3 mr-1" />
                {new Date(plate.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
              <div className="flex items-center text-slate-300">
                <Car className="w-3 h-3 mr-1.5 text-slate-500" />
                <span className="truncate">{plate.vehicleColor} {plate.vehicleType}</span>
              </div>
              
              {plate.region && (
                <div className="flex items-center text-slate-300">
                  <MapPin className="w-3 h-3 mr-1.5 text-slate-500" />
                  <span className="truncate">{plate.region}</span>
                </div>
              )}

              {plate.confidence && (
                <div className="flex items-center text-slate-300 col-span-2 mt-1">
                  <CheckCircle className="w-3 h-3 mr-1.5 text-green-500" />
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 rounded-full" 
                      style={{ width: `${plate.confidence * 100}%` }} 
                    />
                  </div>
                  <span className="ml-2 font-mono text-green-500">{(plate.confidence * 100).toFixed(0)}%</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
