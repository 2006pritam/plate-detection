export interface DetectionResult {
  detected: boolean;
  plateNumber?: string;
  region?: string;
  vehicleColor?: string;
  vehicleType?: string;
  confidence?: number; // 0-1 scale
}

export interface ScannedPlate extends DetectionResult {
  id: string;
  timestamp: number;
  thumbnail?: string; // Base64 image string for the log
}

export enum AppState {
  IDLE = 'IDLE',
  SCANNING = 'SCANNING',
  ERROR = 'ERROR',
}
