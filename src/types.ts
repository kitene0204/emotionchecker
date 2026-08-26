export type PhaseType = 'before' | 'after';

export type EmotionCategoryKey = 'positive' | 'calm' | 'fatigue';

export interface EmotionCategory {
  id: EmotionCategoryKey;
  name: string;
  code: string; // 'A', 'B', 'C'
  color: string;
  badgeBg: string;
  textColor: string;
  borderColor: string;
  iconName: string;
  description: string;
}

export interface EmotionItem {
  id: string;
  categoryId: EmotionCategoryKey;
  word: string;
  emoji?: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  sessionName: string;
  participantName: string;
  phase: PhaseType; // 'before' | 'after'
  categoryKey: EmotionCategoryKey;
  categoryName: string;
  emotionWord: string;
  comment: string; // expectation or reflection
  timestamp: string; // ISO string
  dateString: string; // YYYY-MM-DD
  timeString: string; // HH:mm:ss
}

export interface SessionInfo {
  id: string;
  name: string;
  date: string;
  participants: string[];
  description?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MatchedComparison {
  participantName: string;
  before?: AttendanceRecord;
  after?: AttendanceRecord;
  hasBoth: boolean;
  status: 'both' | 'before_only' | 'after_only' | 'none';
}

export interface GoogleSheetsConfig {
  webhookUrl: string;
  spreadsheetId?: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  autoSync: boolean;
  realtimeEnabled: boolean;
  lastSyncedAt?: string;
}
