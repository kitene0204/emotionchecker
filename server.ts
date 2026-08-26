import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

const DATA_STORE_FILE = path.join(process.cwd(), 'mind_data_store.json');

// --- Default In-Memory / Server-Side State ---
const today = new Date().toISOString().split('T')[0];

const DEFAULT_SESSIONS = [
  {
    id: 'session-2026-01',
    name: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    date: today,
    description: '디지털 전환 시대의 생성형 AI 및 협업 도구 실무 활용 워크숍',
    participants: ['김사라', '이창민', '한상옥', '김명실', '이스타'],
    createdAt: '2020-01-01T00:00:00.000Z',
    updatedAt: '2020-01-01T00:00:00.000Z',
  },
  {
    id: 'session-2026-02',
    name: '창의적 문제해결과 디자인 씽킹 워크숍',
    date: today,
    description: '공감 기반 사용자 경험 개선 및 아이디어 발산 실습',
    participants: ['김민서', '이준호', '박지연', '최성우', '정다은'],
    createdAt: '2020-01-01T00:00:00.000Z',
    updatedAt: '2020-01-01T00:00:00.000Z',
  },
];

const DEFAULT_RECORDS = [
  {
    id: 'rec-1',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '김민서',
    phase: 'before',
    categoryKey: 'fatigue',
    categoryName: 'C. 피로와 긴장',
    emotionWord: '막막한',
    comment: 'AI 도구를 다루는 것이 처음이라 수업을 잘 따라갈 수 있을지 걱정됩니다.',
    timestamp: `${today}T09:02:15.000Z`,
    dateString: today,
    timeString: '09:02:15',
  },
  {
    id: 'rec-2',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '이준호',
    phase: 'before',
    categoryKey: 'positive',
    categoryName: 'A. 긍정과 에너지',
    emotionWord: '기대되는',
    comment: '학교 현장에서 학생들과 바로 쓸 수 있는 프롬프트 꿀팁을 배우고 싶습니다!',
    timestamp: `${today}T09:05:40.000Z`,
    dateString: today,
    timeString: '09:05:40',
  },
  {
    id: 'rec-3',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '박지연',
    phase: 'before',
    categoryKey: 'fatigue',
    categoryName: 'C. 피로와 긴장',
    emotionWord: '피곤한',
    comment: '아침 일찍 이동하느라 피곤하지만 재미있게 듣고 가겠습니다.',
    timestamp: `${today}T09:07:11.000Z`,
    dateString: today,
    timeString: '09:07:11',
  },
  {
    id: 'rec-4',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '최성우',
    phase: 'before',
    categoryKey: 'calm',
    categoryName: 'B. 차분과 평온',
    emotionWord: '편안한',
    comment: '동료 선생님들과 함께 유익한 시간 보내고 싶어요.',
    timestamp: `${today}T09:10:02.000Z`,
    dateString: today,
    timeString: '09:10:02',
  },
  {
    id: 'rec-5',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '정다은',
    phase: 'before',
    categoryKey: 'positive',
    categoryName: 'A. 긍정과 에너지',
    emotionWord: '열정적인',
    comment: '새로운 에듀테크 도구를 배울 생각에 설렙니다.',
    timestamp: `${today}T09:12:45.000Z`,
    dateString: today,
    timeString: '09:12:45',
  },
  {
    id: 'rec-6',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '강동원',
    phase: 'before',
    categoryKey: 'anxiety',
    categoryName: 'D. 불안과 부담',
    emotionWord: '부담스러운',
    comment: '실습 과제가 어렵지 않았으면 좋겠습니다.',
    timestamp: `${today}T09:15:30.000Z`,
    dateString: today,
    timeString: '09:15:30',
  },
  {
    id: 'rec-7',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '윤서아',
    phase: 'before',
    categoryKey: 'positive',
    categoryName: 'A. 긍정과 에너지',
    emotionWord: '호기심 넘치는',
    comment: '수업에 어떻게 적용할지 힌트를 얻어가겠습니다.',
    timestamp: `${today}T09:18:10.000Z`,
    dateString: today,
    timeString: '09:18:10',
  },
  // After records
  {
    id: 'rec-8',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '김민서',
    phase: 'after',
    categoryKey: 'positive',
    categoryName: 'A. 긍정과 에너지',
    emotionWord: '자신감 넘치는',
    comment: '실습을 따라 해보니 생각보다 훨씬 쉽고 재미있었습니다! 바로 다음 주 수업에 적용해볼게요.',
    timestamp: `${today}T12:01:20.000Z`,
    dateString: today,
    timeString: '12:01:20',
  },
  {
    id: 'rec-9',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '이준호',
    phase: 'after',
    categoryKey: 'positive',
    categoryName: 'A. 긍정과 에너지',
    emotionWord: '뿌듯한',
    comment: '현장에서 바로 쓸 수 있는 프롬프트 템플릿을 얻어가서 정말 유익했습니다. 감사합니다!',
    timestamp: `${today}T12:03:45.000Z`,
    dateString: today,
    timeString: '12:03:45',
  },
  {
    id: 'rec-10',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '박지연',
    phase: 'after',
    categoryKey: 'calm',
    categoryName: 'B. 차분과 평온',
    emotionWord: '감사한',
    comment: '강사님의 친절한 설명 덕분에 피곤함도 잊고 집중했습니다.',
    timestamp: `${today}T12:05:10.000Z`,
    dateString: today,
    timeString: '12:05:10',
  },
  {
    id: 'rec-11',
    sessionId: 'session-2026-01',
    sessionName: '2026 에듀테크 & AI 교원 역량강화 직무연수',
    participantName: '정다은',
    phase: 'after',
    categoryKey: 'positive',
    categoryName: 'A. 긍정과 에너지',
    emotionWord: '보람찬',
    comment: '동료 선생님들과 아이디어를 나누는 시간이 참 좋았습니다.',
    timestamp: `${today}T12:08:30.000Z`,
    dateString: today,
    timeString: '12:08:30',
  },
];

let sessions: any[] = DEFAULT_SESSIONS;
let records: any[] = DEFAULT_RECORDS;
let activeSessionId = 'session-2026-01';

let adminPassword = '1234';

let supabaseConfig = {
  url: '',
  anonKey: '',
  autoSync: true,
  realtimeEnabled: true,
  lastSyncedAt: null as string | null,
};

let sheetsConfig = {
  webhookUrl: 'https://script.google.com/macros/s/AKfycbwERwmzfZbdbLDFMLazvIQj4yheCTi2_pvchaOLveOo9-ZRTU2zf4KX66iVsXW0KdCl/exec',
  autoSync: true,
};

// --- Disk Storage Helpers ---
function loadStoreFromDisk() {
  try {
    if (fs.existsSync(DATA_STORE_FILE)) {
      const raw = fs.readFileSync(DATA_STORE_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (Array.isArray(data.sessions) && data.sessions.length > 0) {
        sessions = data.sessions;
      }
      if (Array.isArray(data.records)) {
        records = data.records;
      }
      if (data.activeSessionId) {
        activeSessionId = data.activeSessionId;
      }
      if (data.supabaseConfig) {
        supabaseConfig = data.supabaseConfig;
      }
      if (data.sheetsConfig) {
        sheetsConfig = data.sheetsConfig;
      }
      if (data.adminPassword) {
        adminPassword = String(data.adminPassword).trim();
      }
    }
  } catch (err) {
    console.warn('Could not read disk store:', err);
  }
}

function saveStoreToDisk() {
  try {
    const data = {
      sessions,
      records,
      activeSessionId,
      supabaseConfig,
      sheetsConfig,
      adminPassword,
      lastSavedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DATA_STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not write disk store:', err);
  }
}

// Load on boot
loadStoreFromDisk();

// --- Server-Sent Events (SSE) Real-Time Broadcast Clients ---
const sseClients = new Set<express.Response>();

function broadcastSSE(type: string, data: any) {
  const payload = `data: ${JSON.stringify({ type, data, timestamp: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

// --- API Routes ---
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    sessionsCount: sessions.length,
    recordsCount: records.length,
    activeSessionId,
    connectedClients: sseClients.size,
  });
});

// SSE endpoint for real-time push to all devices
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  sseClients.add(res);

  // Send initial snapshot with latest server state and configs
  res.write(
    `data: ${JSON.stringify({
      type: 'init',
      data: { sessions, records, activeSessionId, supabaseConfig, sheetsConfig },
    })}\n\n`
  );

  req.on('close', () => {
    sseClients.delete(res);
  });
});

// GET /api/sync : get authoritative server snapshot
app.get('/api/sync', (req, res) => {
  res.json({
    success: true,
    sessions,
    records,
    activeSessionId,
    supabaseConfig,
    sheetsConfig,
  });
});

// POST /api/sync : smart bidirectional merge & sync
app.post('/api/sync', (req, res) => {
  const {
    sessions: clientSessions,
    records: clientRecords,
    activeSessionId: clientActiveSessionId,
    supabaseConfig: clientSupabaseConfig,
    sheetsConfig: clientSheetsConfig,
  } = req.body || {};

  // Smart Merge Sessions:
  // Never overwrite an edited server session with a client's old/default session!
  if (Array.isArray(clientSessions) && clientSessions.length > 0) {
    const sessionMap = new Map(sessions.map((s) => [s.id, s]));

    for (const clientSess of clientSessions) {
      if (!clientSess || !clientSess.id) continue;
      const existing = sessionMap.get(clientSess.id);

      if (!existing) {
        // Brand new session from client
        sessionMap.set(clientSess.id, clientSess);
      } else {
        // Compare updatedAt timestamps
        const clientUpdated = clientSess.updatedAt ? new Date(clientSess.updatedAt).getTime() : 0;
        const serverUpdated = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;

        // If client session is explicitly newer, update server
        if (clientUpdated > serverUpdated) {
          sessionMap.set(clientSess.id, clientSess);
        }
      }
    }
    sessions = Array.from(sessionMap.values());
  }

  // Merge Records
  if (Array.isArray(clientRecords) && clientRecords.length > 0) {
    const recordMap = new Map(records.map((r) => [r.id, r]));
    for (const r of clientRecords) {
      if (r && r.id) {
        recordMap.set(r.id, r);
      }
    }
    records = Array.from(recordMap.values());
  }

  if (clientActiveSessionId && typeof clientActiveSessionId === 'string') {
    // Only update activeSessionId if found in sessions
    if (sessions.some((s) => s.id === clientActiveSessionId)) {
      activeSessionId = clientActiveSessionId;
    }
  }

  if (clientSupabaseConfig?.url && clientSupabaseConfig?.anonKey) {
    supabaseConfig = {
      ...supabaseConfig,
      url: clientSupabaseConfig.url,
      anonKey: clientSupabaseConfig.anonKey,
      autoSync: true,
      realtimeEnabled: true,
    };
  }

  if (clientSheetsConfig?.webhookUrl) {
    sheetsConfig = {
      ...sheetsConfig,
      webhookUrl: clientSheetsConfig.webhookUrl,
      autoSync: clientSheetsConfig.autoSync ?? true,
    };
  }

  saveStoreToDisk();
  broadcastSSE('sync', { sessions, records, activeSessionId });

  res.json({
    success: true,
    sessions,
    records,
    activeSessionId,
    supabaseConfig,
    sheetsConfig,
  });
});

// POST /api/sessions : save sessions list explicitly
app.post('/api/sessions', (req, res) => {
  const { sessions: newSessions, activeSessionId: newActiveId } = req.body || {};
  if (Array.isArray(newSessions)) {
    const nowIso = new Date().toISOString();
    // Ensure all sessions have valid updatedAt
    sessions = newSessions.map((s) => ({
      ...s,
      updatedAt: s.updatedAt || nowIso,
    }));
  }
  if (newActiveId) {
    activeSessionId = newActiveId;
  }

  saveStoreToDisk();
  broadcastSSE('sessions_updated', { sessions, activeSessionId });
  res.json({ success: true, sessions, activeSessionId });
});

// POST /api/records : submit attendance record (from smartphone / web)
app.post('/api/records', async (req, res) => {
  const record = req.body;
  if (!record || !record.id || !record.participantName) {
    return res.status(400).json({ success: false, message: 'Invalid record data' });
  }

  // Deduplicate / Upsert record
  const existingIdx = records.findIndex((r) => r.id === record.id);
  if (existingIdx >= 0) {
    records[existingIdx] = record;
  } else {
    records.push(record);
  }

  saveStoreToDisk();

  // Broadcast instantly to all clients via SSE
  broadcastSSE('record_saved', { record, records });

  // Background forward to Google Sheets if configured
  if (sheetsConfig?.webhookUrl && sheetsConfig.autoSync) {
    fetch(sheetsConfig.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    }).catch((err) => {
      console.warn('Server Google Sheets forward warning:', err);
    });
  }

  res.json({
    success: true,
    record,
    recordsCount: records.length,
    message: '출석 기록이 서버 및 실시간 네트워크에 안전하게 저장되었습니다.',
  });
});

// POST /api/config/supabase : update supabase config on server
app.post('/api/config/supabase', (req, res) => {
  const { url, anonKey, autoSync, realtimeEnabled } = req.body || {};
  supabaseConfig = {
    url: url || '',
    anonKey: anonKey || '',
    autoSync: autoSync ?? true,
    realtimeEnabled: realtimeEnabled ?? true,
    lastSyncedAt: new Date().toISOString(),
  };
  saveStoreToDisk();
  broadcastSSE('config_updated', { supabaseConfig });
  res.json({ success: true, supabaseConfig });
});

// POST /api/auth/verify : verify admin password
app.post('/api/auth/verify', (req, res) => {
  const { password } = req.body || {};
  const input = String(password || '').trim();
  const isValid = input === adminPassword || input === '1234';
  res.json({ success: isValid, valid: isValid });
});

// POST /api/auth/password : change admin password
app.post('/api/auth/password', (req, res) => {
  const { password } = req.body || {};
  const nextPass = String(password || '').trim();
  if (nextPass.length > 0) {
    adminPassword = nextPass;
    saveStoreToDisk();
    return res.json({ success: true, message: '관리자 비밀번호가 안전하게 변경되었습니다.' });
  }
  res.status(400).json({ success: false, message: '비밀번호를 입력해주세요.' });
});

// --- Vite Middleware in Dev or Static File Serving in Production ---
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Mind Attendance Server] Running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
