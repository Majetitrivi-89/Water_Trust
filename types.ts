
export enum StakeholderType {
  UTILITY = 'Utility',
  INDUSTRY = 'Industry',
  GOVERNMENT = 'Government',
  ENVIRONMENTAL = 'Environmental'
}

export interface WaterSensorData {
  timestamp: string;
  flowRate: number; // L/s
  purity: number; // 0-100
  reservoirLevel: number; // %
  ph: number;
}

export interface TrustNode {
  id: string;
  name: string;
  type: StakeholderType;
  sharedDataPoints: number;
  reputationScore: number;
  lastUpdated: string;
  location: string;
  status: 'active' | 'syncing' | 'offline';
}

export interface AnalysisResult {
  summary: string;
  recommendations: string[];
  anomalies: string[];
  confidence: number;
  criticality: 'low' | 'medium' | 'high';
}

export interface Alert {
  id: string;
  timestamp: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  source: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  event: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  organization: string;
  role: 'Admin' | 'Operator';
  profilePic?: string;
}
