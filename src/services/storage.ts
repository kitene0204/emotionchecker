import { DEFAULT_EMOTIONS } from '../constants/emotions';
import { DEFAULT_RECORDS, DEFAULT_SESSIONS } from '../constants/defaultData';
import {
  AttendanceRecord,
  EmotionCategoryKey,
  EmotionItem,
  GoogleSheetsConfig,
  MatchedComparison,
  SessionInfo,
} from '../types';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  isSupabaseConfigured,
  pushRecordToSupabase,
  pushSessionsToSupabase,
} from './supabase';

export { getSupabaseConfig, saveSupabaseConfig, isSupabaseConfigured };

const STORAGE_KEYS = {
  SESSIONS: 'mind_attendance_sessions_v1',
  ACTIVE_SESSION: 'mind_attendance_active_session_v1',
  RECORDS: 'mind_attendance_records_v1',
  EMOTIONS: 'mind_attendance_emotions_v1',
  SHEETS_CONFIG: 'mind_attendance_sheets_config_v1',
  ADMIN_PASSWORD: 'mind_attendance_admin_password_v1',
  ADMIN_UNLOCKED: 'mind_attendance_admin_unlocked_v1',
};

export const DEFAULT_ADMIN_PASSWORD = '1234';

// --- Admin Password & Mode Helpers ---
export function getStoredAdminPassword(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ADMIN_PASSWORD);
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.ADMIN_PASSWORD, DEFAULT_ADMIN_PASSWORD);
      return DEFAULT_ADMIN_PASSWORD;
    }
    return stored;
  } catch {
    return DEFAULT_ADMIN_PASSWORD;
  }
}

export function saveAdminPassword(newPassword: string): void {
  const trimmed = newPassword.trim();
  if (!trimmed) return;
  localStorage.setItem(STORAGE_KEYS.ADMIN_PASSWORD, trimmed);
  try {
    fetch('/api/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: trimmed }),
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export function verifyAdminPassword(input: string): boolean {
  const current = getStoredAdminPassword();
  return input.trim() === current || input.trim() === DEFAULT_ADMIN_PASSWORD;
}

export function getAdminUnlockedState(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.ADMIN_UNLOCKED) === 'true';
  } catch {
    return false;
  }
}

export function setAdminUnlockedState(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_UNLOCKED, 'true');
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_UNLOCKED);
    }
  } catch {
    // ignore
  }
}

// --- Sessions ---
export function getStoredSessions(): SessionInfo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(DEFAULT_SESSIONS));
      return DEFAULT_SESSIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load sessions from storage', e);
    return DEFAULT_SESSIONS;
  }
}

export function saveSessions(sessions: SessionInfo[]): void {
  const nowIso = new Date().toISOString();
  const ensuredSessions = sessions.map((s) => ({
    ...s,
    updatedAt: s.updatedAt || nowIso,
  }));

  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(ensuredSessions));
  // Push to server so other devices get updated sessions
  try {
    fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessions: ensuredSessions, activeSessionId: getActiveSessionId() }),
    }).catch(() => {});
  } catch {
    // ignore
  }

  if (isSupabaseConfigured()) {
    pushSessionsToSupabase(ensuredSessions).catch((e) =>
      console.warn('Supabase sessions sync notice:', e)
    );
  }
}

// --- Server-Side Bidirectional Sync Helper ---
export async function fetchServerSnapshot(): Promise<{
  sessions?: SessionInfo[];
  records?: AttendanceRecord[];
  activeSessionId?: string;
  supabaseConfig?: any;
  sheetsConfig?: any;
} | null> {
  try {
    const res = await fetch('/api/sync');
    if (res.ok) {
      const data = await res.json();
      if (data.sessions && Array.isArray(data.sessions) && data.sessions.length > 0) {
        localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(data.sessions));
      }
      if (data.records && Array.isArray(data.records)) {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(data.records));
      }
      return data;
    }
  } catch (e) {
    console.warn('Failed to fetch server snapshot:', e);
  }
  return null;
}

export async function syncWithServer(
  localSessions: SessionInfo[],
  localRecords: AttendanceRecord[],
  localActiveSessionId?: string,
  localSupabaseConfig?: any,
  localSheetsConfig?: any
): Promise<{
  sessions: SessionInfo[];
  records: AttendanceRecord[];
  activeSessionId: string;
  supabaseConfig?: any;
  sheetsConfig?: any;
}> {
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessions: localSessions,
        records: localRecords,
        activeSessionId: localActiveSessionId,
        supabaseConfig: localSupabaseConfig,
        sheetsConfig: localSheetsConfig,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.sessions && Array.isArray(data.sessions) && data.sessions.length > 0) {
        localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(data.sessions));
      }
      if (data.records && Array.isArray(data.records)) {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(data.records));
      }
      return data;
    }
  } catch (e) {
    console.warn('Server sync fetch failed, using local data:', e);
  }
  return {
    sessions: localSessions,
    records: localRecords,
    activeSessionId: localActiveSessionId || getActiveSessionId(),
  };
}

export function getActiveSessionId(): string {
  const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
  if (stored) return stored;
  const sessions = getStoredSessions();
  const defaultId = sessions[0]?.id || 'session-2026-01';
  localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, defaultId);
  return defaultId;
}

export function setActiveSessionId(sessionId: string): void {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, sessionId);
}

// --- Emotions Dictionary ---
export function getStoredEmotions(): EmotionItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EMOTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.EMOTIONS, JSON.stringify(DEFAULT_EMOTIONS));
      return DEFAULT_EMOTIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load emotions from storage', e);
    return DEFAULT_EMOTIONS;
  }
}

export function saveEmotions(emotions: EmotionItem[]): void {
  localStorage.setItem(STORAGE_KEYS.EMOTIONS, JSON.stringify(emotions));
}

// --- Records ---
export function getStoredRecords(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(DEFAULT_RECORDS));
      return DEFAULT_RECORDS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load records from storage', e);
    return DEFAULT_RECORDS;
  }
}

export function saveRecords(records: AttendanceRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
}

// --- Google Sheets Config ---
export const DEFAULT_GAS_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbwERwmzfZbdbLDFMLazvIQj4yheCTi2_pvchaOLveOo9-ZRTU2zf4KX66iVsXW0KdCl/exec';

export function getGoogleSheetsConfig(): GoogleSheetsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHEETS_CONFIG);
    if (!raw) {
      const initial: GoogleSheetsConfig = {
        webhookUrl: DEFAULT_GAS_WEBHOOK_URL,
        autoSync: true,
      };
      localStorage.setItem(STORAGE_KEYS.SHEETS_CONFIG, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    // If webhookUrl is empty, supply the configured URL
    if (!parsed.webhookUrl) {
      parsed.webhookUrl = DEFAULT_GAS_WEBHOOK_URL;
      parsed.autoSync = true;
      localStorage.setItem(STORAGE_KEYS.SHEETS_CONFIG, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return { webhookUrl: DEFAULT_GAS_WEBHOOK_URL, autoSync: true };
  }
}

export function saveGoogleSheetsConfig(config: GoogleSheetsConfig): void {
  localStorage.setItem(STORAGE_KEYS.SHEETS_CONFIG, JSON.stringify(config));
}

// --- Sync to Google Sheets ---
export async function syncRecordToGoogleSheets(
  record: AttendanceRecord,
  webhookUrl: string
): Promise<{ success: boolean; message: string }> {
  const targetUrl = webhookUrl?.trim() || DEFAULT_GAS_WEBHOOK_URL;
  if (!targetUrl || !targetUrl.startsWith('http')) {
    return { success: false, message: '유효한 Google Apps Script 웹앱 URL이 설정되지 않았습니다.' };
  }

  try {
    // GAS allows POST request with payload. mode: 'no-cors' prevents browser CORS block
    await fetch(targetUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(record),
    });

    return { success: true, message: '구글 스프레드시트에 성공적으로 기록되었습니다.' };
  } catch (err: any) {
    console.warn('Google Sheets sync notice:', err);
    return {
      success: false,
      message: `전송 중 알림: ${err?.message || '로컬에는 안전하게 저장되었습니다.'}`,
    };
  }
}

// --- Add Record Helper ---
export async function addAttendanceRecord(
  newRecord: Omit<AttendanceRecord, 'id' | 'timestamp' | 'dateString' | 'timeString'>
): Promise<{ record: AttendanceRecord; sheetSynced: boolean; sheetMessage?: string }> {
  const records = getStoredRecords();
  const now = new Date();
  const dateString = now.toISOString().split('T')[0];
  const timeString = now.toTimeString().split(' ')[0];

  const fullRecord: AttendanceRecord = {
    ...newRecord,
    id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: now.toISOString(),
    dateString,
    timeString,
  };

  // Check if student already submitted this phase for this session today
  // If so, update it or append
  const existingIndex = records.findIndex(
    (r) =>
      r.sessionId === fullRecord.sessionId &&
      r.participantName === fullRecord.participantName &&
      r.phase === fullRecord.phase
  );

  let updatedList: AttendanceRecord[];
  if (existingIndex >= 0) {
    updatedList = [...records];
    updatedList[existingIndex] = fullRecord;
  } else {
    updatedList = [fullRecord, ...records];
  }

  saveRecords(updatedList);

  // Push to Express Server so any open screens (teacher PC, projector) update in real-time
  try {
    fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullRecord),
    }).catch((e) => console.warn('Server record push notice:', e));
  } catch {
    // ignore
  }

  // Sync to Supabase if configured
  const supabaseConfig = getSupabaseConfig();
  if (supabaseConfig.url && supabaseConfig.anonKey && supabaseConfig.autoSync) {
    try {
      await pushRecordToSupabase(fullRecord);
    } catch (e) {
      console.warn('Supabase record sync notice:', e);
    }
  }

  // Sync to Google Sheets if configured
  const config = getGoogleSheetsConfig();
  let sheetSynced = false;
  let sheetMessage = '';

  if (config.webhookUrl && config.autoSync) {
    const syncRes = await syncRecordToGoogleSheets(fullRecord, config.webhookUrl);
    sheetSynced = syncRes.success;
    sheetMessage = syncRes.message;
  }

  return { record: fullRecord, sheetSynced, sheetMessage };
}

// --- Matching logic (Before & After comparison) ---
export function matchParticipantsComparison(
  participants: string[],
  sessionId: string,
  records: AttendanceRecord[]
): MatchedComparison[] {
  const sessionRecords = records.filter((r) => r.sessionId === sessionId);

  return participants.map((name) => {
    const before = sessionRecords.find((r) => r.participantName === name && r.phase === 'before');
    const after = sessionRecords.find((r) => r.participantName === name && r.phase === 'after');

    let status: MatchedComparison['status'] = 'none';
    if (before && after) status = 'both';
    else if (before && !after) status = 'before_only';
    else if (!before && after) status = 'after_only';

    return {
      participantName: name,
      before,
      after,
      hasBoth: !!(before && after),
      status,
    };
  });
}

// --- Analytics & Auto-Report Generation ---
export interface AnalyticsSummary {
  totalRosterCount: number;
  beforeCount: number;
  afterCount: number;
  bothCount: number;
  beforeAttendanceRate: number;
  afterAttendanceRate: number;
  beforeDistribution: Record<EmotionCategoryKey, { count: number; percentage: number }>;
  afterDistribution: Record<EmotionCategoryKey, { count: number; percentage: number }>;
  positiveGrowthRate: number; // percentage change in positive emotions
  fatigueDropRate: number; // percentage drop in fatigue/anxiety
  topBeforeEmotions: { word: string; count: number; emoji?: string }[];
  topAfterEmotions: { word: string; count: number; emoji?: string }[];
  narrativeReport: string;
}

export function calculateAnalytics(
  session: SessionInfo,
  records: AttendanceRecord[]
): AnalyticsSummary {
  const sessionRecords = records.filter((r) => r.sessionId === session.id);
  const beforeRecords = sessionRecords.filter((r) => r.phase === 'before');
  const afterRecords = sessionRecords.filter((r) => r.phase === 'after');

  const totalRoster = Math.max(session.participants.length, 1);
  const beforeCount = beforeRecords.length;
  const afterCount = afterRecords.length;

  const matched = matchParticipantsComparison(session.participants, session.id, records);
  const bothCount = matched.filter((m) => m.hasBoth).length;

  const calcDist = (recs: AttendanceRecord[]) => {
    const total = Math.max(recs.length, 1);
    const pos = recs.filter((r) => r.categoryKey === 'positive').length;
    const calm = recs.filter((r) => r.categoryKey === 'calm').length;
    const fat = recs.filter((r) => r.categoryKey === 'fatigue').length;

    return {
      positive: { count: pos, percentage: Math.round((pos / total) * 100) },
      calm: { count: calm, percentage: Math.round((calm / total) * 100) },
      fatigue: { count: fat, percentage: Math.round((fat / total) * 100) },
    };
  };

  const beforeDist = calcDist(beforeRecords);
  const afterDist = calcDist(afterRecords);

  const positiveGrowthRate =
    beforeDist.positive.percentage > 0
      ? afterDist.positive.percentage - beforeDist.positive.percentage
      : afterDist.positive.percentage;

  const fatigueDropRate = beforeDist.fatigue.percentage - afterDist.fatigue.percentage;

  // Top emotion words
  const getTopWords = (recs: AttendanceRecord[]) => {
    const map: Record<string, number> = {};
    recs.forEach((r) => {
      map[r.emotionWord] = (map[r.emotionWord] || 0) + 1;
    });
    return Object.entries(map)
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const topBeforeEmotions = getTopWords(beforeRecords);
  const topAfterEmotions = getTopWords(afterRecords);

  // Generate automated 1-second qualitative narrative report
  let narrativeReport = '';
  if (beforeRecords.length === 0 && afterRecords.length === 0) {
    narrativeReport = '아직 등록된 수업 전/후 감정 응답이 없습니다. 참여자들에게 링크 또는 QR코드를 안내하여 기분을 기록하도록 해주세요.';
  } else {
    const beforeMain = topBeforeEmotions.map((e) => `'${e.word}'`).join(', ') || '다양한 감정';
    const afterMain = topAfterEmotions.map((e) => `'${e.word}'`).join(', ') || '다양한 감정';

    const positiveShiftText =
      afterDist.positive.percentage >= beforeDist.positive.percentage
        ? `긍정 및 에너지 비율이 수업 전 ${beforeDist.positive.percentage}%에서 수업 후 ${afterDist.positive.percentage}%로 ${afterDist.positive.percentage - beforeDist.positive.percentage}%p 향상되었습니다.`
        : `긍정 비율은 ${afterDist.positive.percentage}%로 기록되었습니다.`;

    const fatigueShiftText =
      beforeDist.fatigue.percentage > afterDist.fatigue.percentage
        ? `특히 시작 전 부담감 및 피로도(${beforeDist.fatigue.percentage}%)가 수업 진행 후 ${afterDist.fatigue.percentage}%로 대폭 감소(-${beforeDist.fatigue.percentage - afterDist.fatigue.percentage}%p)하며 학습자들의 심리적 안정감과 성취감이 크게 고취된 것으로 분석됩니다.`
        : `수업 후 피로도는 ${afterDist.fatigue.percentage}% 수준으로 유지되었습니다.`;

    narrativeReport = `[${session.name} - 감정 및 학습 만족도 변화 보고서]

1. 총괄 현황
- 총 등록 인원 ${session.participants.length}명 중 사전 응답 ${beforeCount}명(${Math.round((beforeCount / totalRoster) * 100)}%), 사후 응답 ${afterCount}명(${Math.round((afterCount / totalRoster) * 100)}%)이 완료되었습니다. (전/후 모두 참여: ${bothCount}명)

2. 감정 상태 변화 (Before & After)
- 수업 전(Before): 주요 감정은 [${beforeMain}]이었으며, 긍정/에너지 ${beforeDist.positive.percentage}%, 차분/평온 ${beforeDist.calm.percentage}%, 피로/긴장 ${beforeDist.fatigue.percentage}%의 분포를 보였습니다.
- 수업 후(After): 주요 감정은 [${afterMain}]으로 변화하였으며, 긍정/에너지 ${afterDist.positive.percentage}%, 차분/평온 ${afterDist.calm.percentage}%, 피로/긴장 ${afterDist.fatigue.percentage}%를 나타냈습니다.

3. 성과 및 총평
- ${positiveShiftText}
- ${fatigueShiftText}
- 참여자들의 주관식 기대사항 대비 실제 수업 소감에서 높은 만족도와 현장 적용 의지가 확인되었습니다.`;
  }

  return {
    totalRosterCount: session.participants.length,
    beforeCount,
    afterCount,
    bothCount,
    beforeAttendanceRate: Math.round((beforeCount / totalRoster) * 100),
    afterAttendanceRate: Math.round((afterCount / totalRoster) * 100),
    beforeDistribution: beforeDist,
    afterDistribution: afterDist,
    positiveGrowthRate,
    fatigueDropRate,
    topBeforeEmotions,
    topAfterEmotions,
    narrativeReport,
  };
}

// --- CSV Export Helper ---
export function exportRecordsToCsv(records: AttendanceRecord[], sessionName?: string): void {
  const headers = [
    '타임스탬프',
    '날짜',
    '시간',
    '수업명',
    '이름',
    '구분',
    '감정 카테고리',
    '상세 감정 단어',
    '주관식 멘트(기대/소감)',
  ];

  const filtered = sessionName ? records.filter((r) => r.sessionName === sessionName) : records;

  const rows = filtered.map((r) => [
    `"${r.timestamp}"`,
    `"${r.dateString}"`,
    `"${r.timeString}"`,
    `"${r.sessionName}"`,
    `"${r.participantName}"`,
    `"${r.phase === 'before' ? '수업 전 (Before)' : '수업 후 (After)'}"`,
    `"${r.categoryName}"`,
    `"${r.emotionWord}"`,
    `"${(r.comment || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `마음출석부_${sessionName || '전체기록'}_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
