import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { AttendanceRecord, SessionInfo, SupabaseConfig } from '../types';

const STORAGE_KEYS = {
  SUPABASE_CONFIG: 'mind_attendance_supabase_config_v1',
};

let cachedClient: SupabaseClient | null = null;
let currentClientUrl = '';
let currentClientKey = '';
let activeChannel: RealtimeChannel | null = null;

// --- Config Management ---
export function getSupabaseConfig(): SupabaseConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUPABASE_CONFIG);
    if (!raw) {
      const initial: SupabaseConfig = {
        url: '',
        anonKey: '',
        autoSync: true,
        realtimeEnabled: true,
      };
      localStorage.setItem(STORAGE_KEYS.SUPABASE_CONFIG, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return {
      url: '',
      anonKey: '',
      autoSync: true,
      realtimeEnabled: true,
    };
  }
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  localStorage.setItem(STORAGE_KEYS.SUPABASE_CONFIG, JSON.stringify(config));
  // Invalidate cached client if keys changed
  if (config.url !== currentClientUrl || config.anonKey !== currentClientKey) {
    if (activeChannel) {
      activeChannel.unsubscribe();
      activeChannel = null;
    }
    cachedClient = null;
  }
  // Push config to server so other devices get it automatically
  try {
    fetch('/api/config/supabase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export function isSupabaseConfigured(): boolean {
  const config = getSupabaseConfig();
  return Boolean(
    config.url &&
      config.url.trim().startsWith('http') &&
      config.anonKey &&
      config.anonKey.trim().length > 10
  );
}

// --- Client Getter ---
export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config.url || !config.anonKey || !config.url.trim().startsWith('http')) {
    return null;
  }

  const trimmedUrl = config.url.trim();
  const trimmedKey = config.anonKey.trim();

  if (!cachedClient || currentClientUrl !== trimmedUrl || currentClientKey !== trimmedKey) {
    try {
      cachedClient = createClient(trimmedUrl, trimmedKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
      currentClientUrl = trimmedUrl;
      currentClientKey = trimmedKey;
    } catch (err) {
      console.error('Failed to initialize Supabase client:', err);
      return null;
    }
  }

  return cachedClient;
}

// --- Data Transformers ---
export function recordToSupabaseRow(record: AttendanceRecord) {
  return {
    id: record.id,
    session_id: record.sessionId,
    session_name: record.sessionName || '',
    participant_name: record.participantName,
    phase: record.phase,
    category_key: record.categoryKey || '',
    category_name: record.categoryName || '',
    emotion_word: record.emotionWord || '',
    comment: record.comment || '',
    timestamp: record.timestamp || new Date().toISOString(),
    date_string: record.dateString || new Date().toISOString().split('T')[0],
    time_string: record.timeString || new Date().toTimeString().split(' ')[0],
    // Legacy / Alternative schema compatibility
    emotion_name: record.emotionWord || '',
    category: record.categoryKey || '',
    note: record.comment || '',
  };
}

export function supabaseRowToRecord(row: any): AttendanceRecord {
  const emotionWord = row.emotion_word || row.emotion_name || row.emotion_id || row.emotionWord || '';
  const categoryKey = (row.category_key || row.category || row.categoryKey || 'green') as any;
  const categoryName = row.category_name || row.categoryName || '';
  const comment = row.comment || row.note || '';

  return {
    id: row.id,
    sessionId: row.session_id || row.sessionId || 'session-2026-01',
    sessionName: row.session_name || row.sessionName || '',
    participantName: row.participant_name || row.participantName || '익명',
    phase: (row.phase || 'before') as 'before' | 'after',
    categoryKey,
    categoryName,
    emotionWord,
    comment,
    timestamp: row.timestamp || new Date().toISOString(),
    dateString:
      row.date_string ||
      row.dateString ||
      (row.timestamp ? new Date(row.timestamp).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
    timeString:
      row.time_string ||
      row.timeString ||
      (row.timestamp ? new Date(row.timestamp).toTimeString().split(' ')[0] : '00:00:00'),
  };
}

export function sessionToSupabaseRow(session: SessionInfo) {
  const nowIso = new Date().toISOString();
  return {
    id: session.id,
    name: session.name,
    date: session.date,
    participants: session.participants,
    description: session.description || '',
    created_at: session.createdAt || nowIso,
    updated_at: session.updatedAt || session.createdAt || nowIso,
  };
}

export function supabaseRowToSession(row: any): SessionInfo {
  let participants: string[] = [];
  if (Array.isArray(row.participants)) {
    participants = row.participants;
  } else if (typeof row.participants === 'string') {
    try {
      participants = JSON.parse(row.participants);
    } catch {
      participants = row.participants.split('\n').map((n: string) => n.trim()).filter(Boolean);
    }
  }

  const nowIso = new Date().toISOString();
  return {
    id: row.id,
    name: row.name || '무제 수업/연수',
    date: row.date || nowIso.split('T')[0],
    participants,
    description: row.description || '',
    createdAt: row.created_at || row.createdAt || nowIso,
    updatedAt: row.updated_at || row.updatedAt || row.created_at || nowIso,
  };
}

// --- Connection Test ---
export async function testSupabaseConnection(
  url?: string,
  anonKey?: string
): Promise<{ success: boolean; message: string; details?: any }> {
  const targetUrl = url || getSupabaseConfig().url;
  const targetKey = anonKey || getSupabaseConfig().anonKey;

  if (!targetUrl || !targetUrl.trim().startsWith('http')) {
    return { success: false, message: '유효한 Project URL (https://...supabase.co)을 입력해주세요.' };
  }
  if (!targetKey || targetKey.trim().length < 15) {
    return { success: false, message: '유효한 Supabase anon public key를 입력해주세요.' };
  }

  try {
    const tempClient = createClient(targetUrl.trim(), targetKey.trim(), {
      auth: { persistSession: false },
    });

    // Test 1: Check if attendance_records table is accessible
    const recCheck = await tempClient.from('attendance_records').select('id').limit(1);

    if (recCheck.error) {
      if (recCheck.error.code === '42P01' || recCheck.error.message.includes('relation') || recCheck.error.message.includes('does not exist')) {
        return {
          success: false,
          message: 'Supabase 연결에는 성공했으나 [attendance_records] 테이블이 아직 생성되지 않았습니다. 아래의 SQL 쿼리를 복사하여 Supabase SQL Editor에서 실행해주세요.',
        };
      }
      return {
        success: false,
        message: `Supabase 연결 오류: ${recCheck.error.message}`,
        details: recCheck.error,
      };
    }

    // Test 2: Check sessions table
    const sessionCheck = await tempClient.from('sessions').select('id').limit(1);
    if (sessionCheck.error) {
      if (sessionCheck.error.code === '42P01' || sessionCheck.error.message.includes('does not exist')) {
        return {
          success: false,
          message: '[sessions] 테이블이 생성되지 않았습니다. 아래 제공된 SQL을 Supabase에서 실행해주세요.',
        };
      }
    }

    return {
      success: true,
      message: '🎉 Supabase 실시간 클라우드 데이터베이스와 정상적으로 연결되었습니다! 모든 기기에서 실시간 동기화가 동작합니다.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: `연결 테스트 실패: ${err?.message || '네트워크 상태나 URL/Key를 확인해주세요.'}`,
    };
  }
}

// --- Fetch Remote Data ---
export async function fetchRemoteAttendanceRecords(): Promise<AttendanceRecord[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('attendance_records')
      .select('*')
      .order('timestamp', { ascending: false });

    if (error) {
      console.warn('Supabase fetch records error:', error);
      return null;
    }

    return (data || []).map(supabaseRowToRecord);
  } catch (err) {
    console.warn('Failed to fetch from Supabase:', err);
    return null;
  }
}

export async function fetchRemoteSessions(): Promise<SessionInfo[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('sessions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Supabase fetch sessions error:', error);
      return null;
    }

    return (data || []).map(supabaseRowToSession);
  } catch (err) {
    console.warn('Failed to fetch sessions from Supabase:', err);
    return null;
  }
}

// --- Push / Upsert Operations ---
export async function pushRecordToSupabase(
  record: AttendanceRecord
): Promise<{ success: boolean; message: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, message: 'Supabase가 설정되지 않았습니다.' };

  try {
    const row = recordToSupabaseRow(record);
    const { error } = await client.from('attendance_records').upsert(row, { onConflict: 'id' });

    if (error) {
      console.warn('Supabase upsert record warning, attempting adaptive fallback:', error.message);
      // Fallback 1: minimal row without optional columns
      const fallbackRow: any = {
        id: record.id,
        session_id: record.sessionId,
        participant_name: record.participantName,
        phase: record.phase,
        category_key: record.categoryKey || 'green',
        emotion_word: record.emotionWord,
        comment: record.comment || '',
        timestamp: record.timestamp,
      };
      const retry1 = await client.from('attendance_records').upsert(fallbackRow, { onConflict: 'id' });
      if (!retry1.error) {
        return { success: true, message: 'Supabase 실시간 클라우드에 안전하게 동기화되었습니다.' };
      }

      // Fallback 2: legacy schema columns
      const legacyRow: any = {
        id: record.id,
        session_id: record.sessionId,
        participant_name: record.participantName,
        phase: record.phase,
        emotion_name: record.emotionWord,
        category: record.categoryKey || 'green',
        note: record.comment || '',
        timestamp: record.timestamp,
      };
      const retry2 = await client.from('attendance_records').upsert(legacyRow, { onConflict: 'id' });
      if (retry2.error) {
        console.error('Supabase fallback upsert error:', retry2.error);
        return { success: false, message: `Supabase 저장 오류: ${retry2.error.message}` };
      }
    }

    return { success: true, message: 'Supabase 실시간 클라우드에 안전하게 동기화되었습니다.' };
  } catch (err: any) {
    console.error('Supabase push error:', err);
    return { success: false, message: `전송 실패: ${err?.message}` };
  }
}

export async function pushSessionsToSupabase(
  sessions: SessionInfo[]
): Promise<{ success: boolean; message: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, message: 'Supabase가 설정되지 않았습니다.' };

  try {
    const rows = sessions.map(sessionToSupabaseRow);
    const { error } = await client.from('sessions').upsert(rows, { onConflict: 'id' });

    if (error) {
      console.warn('Initial session upsert warning, attempting adaptive fallback:', error.message);
      const fallbackRows = sessions.map((s) => ({
        id: s.id,
        name: s.name,
        date: s.date,
        participants: s.participants,
      }));
      const retry = await client.from('sessions').upsert(fallbackRows, { onConflict: 'id' });
      if (retry.error) {
        console.error('Supabase upsert sessions error:', retry.error);
        return { success: false, message: `Supabase 세션 동기화 실패: ${retry.error.message}` };
      }
    }

    return { success: true, message: '연수/수업 명단이 Supabase에 동기화되었습니다.' };
  } catch (err: any) {
    return { success: false, message: `전송 실패: ${err?.message}` };
  }
}

export async function deleteRecordFromSupabase(id: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client.from('attendance_records').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function deleteSessionFromSupabase(id: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client.from('sessions').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

// --- Bulk Full Sync (Both Ways) ---
export async function syncAllWithSupabase(
  localSessions: SessionInfo[],
  localRecords: AttendanceRecord[]
): Promise<{
  sessions: SessionInfo[];
  records: AttendanceRecord[];
  updated: boolean;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { sessions: localSessions, records: localRecords, updated: false };
  }

  try {
    // 1. Fetch remote data
    const remoteSessions = await fetchRemoteSessions();
    const remoteRecords = await fetchRemoteAttendanceRecords();

    let mergedSessions = [...localSessions];
    let mergedRecords = [...localRecords];
    let updated = false;

    // Merge sessions: If remote has sessions, remote is cloud source of truth!
    if (remoteSessions && remoteSessions.length > 0) {
      const sessionMap = new Map<string, SessionInfo>();
      // Remote sessions take priority
      remoteSessions.forEach((s) => sessionMap.set(s.id, s));
      // Add local sessions that aren't on remote yet
      localSessions.forEach((s) => {
        if (!sessionMap.has(s.id)) {
          sessionMap.set(s.id, s);
          updated = true;
        }
      });
      mergedSessions = Array.from(sessionMap.values());
      updated = true;
    } else if (localSessions.length > 0) {
      // Remote is empty, push local sessions to remote
      await pushSessionsToSupabase(localSessions);
    }

    // Merge records: union by id, latest wins
    if (remoteRecords && remoteRecords.length > 0) {
      const recordMap = new Map<string, AttendanceRecord>();
      // Local first
      localRecords.forEach((r) => recordMap.set(r.id, r));
      // Remote overwrites or adds
      remoteRecords.forEach((r) => {
        if (!recordMap.has(r.id)) {
          recordMap.set(r.id, r);
          updated = true;
        } else {
          // Compare timestamps
          const existing = recordMap.get(r.id)!;
          if (new Date(r.timestamp).getTime() >= new Date(existing.timestamp).getTime()) {
            recordMap.set(r.id, r);
          }
        }
      });
      mergedRecords = Array.from(recordMap.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    }

    // Push local-only records to remote
    if (remoteRecords) {
      const remoteIds = new Set(remoteRecords.map((r) => r.id));
      const unsynced = localRecords.filter((r) => !remoteIds.has(r.id));
      for (const rec of unsynced) {
        await pushRecordToSupabase(rec);
      }
    }

    // Persist merged data to localStorage
    try {
      localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(mergedSessions));
      localStorage.setItem('mind_attendance_records_v1', JSON.stringify(mergedRecords));
    } catch {
      // ignore
    }

    return {
      sessions: mergedSessions,
      records: mergedRecords,
      updated,
    };
  } catch (err) {
    console.error('Full sync error:', err);
    return { sessions: localSessions, records: localRecords, updated: false };
  }
}

// --- Fetch All Data from Supabase ---
export async function fetchAllFromSupabase(): Promise<{
  sessions: SessionInfo[];
  records: AttendanceRecord[];
}> {
  const [remoteSessions, remoteRecords] = await Promise.all([
    fetchRemoteSessions(),
    fetchRemoteAttendanceRecords(),
  ]);

  const sessions = remoteSessions || [];
  const records = remoteRecords || [];

  if (sessions.length > 0) {
    try {
      localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(sessions));
    } catch {
      // ignore
    }
  }

  if (records.length > 0) {
    try {
      localStorage.setItem('mind_attendance_records_v1', JSON.stringify(records));
    } catch {
      // ignore
    }
  }

  return {
    sessions,
    records,
  };
}

// --- Push All Data to Supabase ---
export async function pushAllToSupabase(
  sessions: SessionInfo[],
  records: AttendanceRecord[]
): Promise<{ success: boolean; message: string }> {
  try {
    if (sessions.length > 0) {
      await pushSessionsToSupabase(sessions);
    }
    if (records.length > 0) {
      for (const rec of records) {
        await pushRecordToSupabase(rec);
      }
    }
    return { success: true, message: '전체 데이터가 Supabase에 성공적으로 업로드되었습니다.' };
  } catch (err: any) {
    return { success: false, message: `동기화 실패: ${err?.message}` };
  }
}

// --- Real-time Subscriptions ---
export type RealtimeRecordCallback = (
  record: AttendanceRecord,
  eventType: 'INSERT' | 'UPDATE' | 'DELETE',
  allRecords?: AttendanceRecord[]
) => void;
export type RealtimeSessionCallback = (
  session: SessionInfo,
  eventType: 'INSERT' | 'UPDATE' | 'DELETE',
  allSessions?: SessionInfo[]
) => void;

export interface RealtimeSubscriptionOptions {
  onRecordChange?: RealtimeRecordCallback;
  onSessionChange?: RealtimeSessionCallback;
}

export function subscribeToSupabaseRealtime(
  optionsOrCallback: RealtimeSubscriptionOptions | RealtimeRecordCallback,
  maybeSessionCallback?: RealtimeSessionCallback
): () => void {
  const client = getSupabaseClient();
  const config = getSupabaseConfig();

  if (!client || !config.realtimeEnabled) {
    return () => {};
  }

  let onRecordChange: RealtimeRecordCallback | undefined;
  let onSessionChange: RealtimeSessionCallback | undefined;

  if (typeof optionsOrCallback === 'function') {
    onRecordChange = optionsOrCallback;
    onSessionChange = maybeSessionCallback;
  } else if (optionsOrCallback) {
    onRecordChange = optionsOrCallback.onRecordChange;
    onSessionChange = optionsOrCallback.onSessionChange;
  }

  if (activeChannel) {
    activeChannel.unsubscribe();
    activeChannel = null;
  }

  try {
    const channel = client
      .channel('mind-attendance-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'attendance_records' },
        (payload) => {
          if (onRecordChange) {
            let currentRecords: AttendanceRecord[] = [];
            try {
              currentRecords = JSON.parse(
                localStorage.getItem('mind_attendance_records_v1') || '[]'
              );
            } catch {
              currentRecords = [];
            }

            if (payload.eventType === 'DELETE' && payload.old) {
              const oldRec = supabaseRowToRecord(payload.old);
              currentRecords = currentRecords.filter((r) => r.id !== oldRec.id);
              localStorage.setItem('mind_attendance_records_v1', JSON.stringify(currentRecords));
              onRecordChange(oldRec, 'DELETE', currentRecords);
            } else if (payload.new) {
              const newRec = supabaseRowToRecord(payload.new);
              const idx = currentRecords.findIndex((r) => r.id === newRec.id);
              if (idx >= 0) {
                currentRecords[idx] = newRec;
              } else {
                currentRecords.unshift(newRec);
              }
              localStorage.setItem('mind_attendance_records_v1', JSON.stringify(currentRecords));
              onRecordChange(newRec, payload.eventType as any, currentRecords);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sessions' },
        (payload) => {
          if (onSessionChange) {
            let currentSessions: SessionInfo[] = [];
            try {
              currentSessions = JSON.parse(
                localStorage.getItem('mind_attendance_sessions_v1') || '[]'
              );
            } catch {
              currentSessions = [];
            }

            if (payload.eventType === 'DELETE' && payload.old) {
              const oldSess = supabaseRowToSession(payload.old);
              currentSessions = currentSessions.filter((s) => s.id !== oldSess.id);
              localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(currentSessions));
              onSessionChange(oldSess, 'DELETE', currentSessions);
            } else if (payload.new) {
              const newSess = supabaseRowToSession(payload.new);
              const idx = currentSessions.findIndex((s) => s.id === newSess.id);
              if (idx >= 0) {
                currentSessions[idx] = newSess;
              } else {
                currentSessions.push(newSess);
              }
              localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(currentSessions));
              onSessionChange(newSess, payload.eventType as any, currentSessions);
            }
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('✅ Supabase Realtime channel connected!');
        }
      });

    activeChannel = channel;

    return () => {
      channel.unsubscribe();
    };
  } catch (err) {
    console.warn('Realtime subscription setup failed:', err);
    return () => {};
  }
}

// --- Ready-to-copy SQL for Supabase SQL Editor ---
export const SUPABASE_SETUP_SQL = `-- ============================================================
-- [마음 출석부] Supabase 클라우드 실시간 동기화 (로그인 없이 전 기기 읽기/쓰기 완전 허용)
-- Supabase 대시보드 > [SQL Editor]에 전체 복사하여 붙여넣고 [RUN]을 클릭해주세요!
-- ============================================================

-- 1. 출석 및 감정 기록 테이블 생성 및 컬럼 보정
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  session_name TEXT,
  participant_name TEXT NOT NULL,
  phase TEXT NOT NULL,
  category_key TEXT,
  category_name TEXT,
  emotion_word TEXT,
  comment TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  date_string TEXT,
  time_string TEXT
);

-- 기존에 생성된 테이블이 있더라도 모든 필수 컬럼 자동 추가
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS session_name TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS category_key TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS category_name TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS emotion_word TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS comment TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS date_string TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS time_string TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS emotion_name TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS emotion_id TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.attendance_records ADD COLUMN IF NOT EXISTS note TEXT;

-- 2. 연수/수업 세션 및 참여자 명단 테이블 생성 및 컬럼 보정
CREATE TABLE IF NOT EXISTS public.sessions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  date TEXT NOT NULL,
  participants JSONB DEFAULT '[]'::jsonb,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS date TEXT;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS participants JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 3. 익명(anon) 및 모든 역할에 읽기/쓰기 권한 부여 (로그인 필요 없음)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON TABLE public.attendance_records TO anon, authenticated, service_role, postgres;
GRANT ALL ON TABLE public.sessions TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role, postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role, postgres;

-- 4. Row Level Security (RLS) 비활성화 (로그인 없이 학생 누구나 즉시 체크인 가능)
ALTER TABLE public.attendance_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions DISABLE ROW LEVEL SECURITY;

-- 혹시 추후 RLS가 다시 켜지더라도 100% 접근 가능하도록 관대한 정책 추가
DROP POLICY IF EXISTS "Allow public all attendance_records" ON public.attendance_records;
DROP POLICY IF EXISTS "Allow anon all operations on attendance_records" ON public.attendance_records;
CREATE POLICY "Allow public all attendance_records" ON public.attendance_records
  FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public all sessions" ON public.sessions;
DROP POLICY IF EXISTS "Allow anon all operations on sessions" ON public.sessions;
CREATE POLICY "Allow public all sessions" ON public.sessions
  FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 5. 실시간(Realtime) 통신 활성화 (학생 제출 즉시 교사 화면에 자동 반영)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_records;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
`;
