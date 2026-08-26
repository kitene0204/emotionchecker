import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  FileText,
  Users,
  BookMarked,
  Sheet,
  Download,
  Copy,
  Check,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Sparkles,
  Search,
  ExternalLink,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  Share2,
} from 'lucide-react';
import {
  AttendanceRecord,
  EmotionCategoryKey,
  EmotionItem,
  GoogleSheetsConfig,
  SessionInfo,
} from '../../types';
import { EMOTION_CATEGORIES } from '../../constants/emotions';
import {
  calculateAnalytics,
  exportRecordsToCsv,
  matchParticipantsComparison,
  saveEmotions,
  saveGoogleSheetsConfig,
  saveSessions,
  syncRecordToGoogleSheets,
} from '../../services/storage';
import { generateGoogleAppsScriptCode } from '../../services/gasTemplate';

interface AdminDashboardProps {
  sessions: SessionInfo[];
  activeSession: SessionInfo;
  onSelectSession: (sessionId: string) => void;
  onUpdateSessions: (sessions: SessionInfo[]) => void;
  records: AttendanceRecord[];
  onUpdateRecords: (records: AttendanceRecord[]) => void;
  emotions: EmotionItem[];
  onUpdateEmotions: (emotions: EmotionItem[]) => void;
  sheetsConfig: GoogleSheetsConfig;
  onUpdateSheetsConfig: (config: GoogleSheetsConfig) => void;
  syncStatus?: 'idle' | 'syncing' | 'completed' | 'error';
  syncMessage?: string;
  onTriggerSyncNow?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  sessions,
  activeSession,
  onSelectSession,
  onUpdateSessions,
  records,
  onUpdateRecords,
  emotions,
  onUpdateEmotions,
  sheetsConfig,
  onUpdateSheetsConfig,
  syncStatus = 'idle',
  syncMessage = '',
  onTriggerSyncNow,
}) => {
  const isSyncing = syncStatus === 'syncing';
  const isCompleted = syncStatus === 'completed';
  const [activeTab, setActiveTab] = useState<'analytics' | 'report' | 'roster' | 'emotions' | 'sheets'>('analytics');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Search in comparison table
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixFilter, setMatrixFilter] = useState<'all' | 'both' | 'before_only' | 'after_only' | 'none'>('all');

  // New Session Modal / Form state
  const [isAddingSession, setIsAddingSession] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionDate, setNewSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [newSessionDesc, setNewSessionDesc] = useState('');
  const [newSessionRosterText, setNewSessionRosterText] = useState('');

  // Editing Roster for active session
  const [isEditingRoster, setIsEditingRoster] = useState(false);
  const [editRosterText, setEditRosterText] = useState(activeSession.participants.join('\n'));

  // Emotion editor state
  const [newEmotionWord, setNewEmotionWord] = useState('');
  const [newEmotionCategory, setNewEmotionCategory] = useState<EmotionCategoryKey>('positive');
  const [editingEmotionId, setEditingEmotionId] = useState<string | null>(null);
  const [editingWordValue, setEditingWordValue] = useState('');

  // Google Sheets Test state
  const [webhookUrlInput, setWebhookUrlInput] = useState(sheetsConfig.webhookUrl);
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Analytics calculation
  const analytics = useMemo(() => {
    return calculateAnalytics(activeSession, records);
  }, [activeSession, records]);

  // Comparison Matrix
  const comparisons = useMemo(() => {
    const list = matchParticipantsComparison(activeSession.participants, activeSession.id, records);
    return list.filter((item) => {
      const matchName = item.participantName.toLowerCase().includes(matrixSearch.toLowerCase());
      if (!matchName) return false;
      if (matrixFilter === 'all') return true;
      return item.status === matrixFilter;
    });
  }, [activeSession, records, matrixSearch, matrixFilter]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  // Handle Save New Session
  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionName.trim()) return;

    const parsedParticipants = newSessionRosterText
      .split(/[\n,]+/)
      .map((n) => n.trim())
      .filter((n) => n.length > 0);

    const newSession: SessionInfo = {
      id: `session-${Date.now()}`,
      name: newSessionName.trim(),
      date: newSessionDate,
      description: newSessionDesc.trim(),
      participants: parsedParticipants.length > 0 ? parsedParticipants : ['참여자1', '참여자2'],
      createdAt: new Date().toISOString(),
    };

    const updated = [newSession, ...sessions];
    onUpdateSessions(updated);
    saveSessions(updated);
    onSelectSession(newSession.id);
    setIsAddingSession(false);
    setNewSessionName('');
    setNewSessionDesc('');
    setNewSessionRosterText('');
  };

  // Handle Update Roster
  const handleSaveRoster = () => {
    const parsed = editRosterText
      .split(/[\n,]+/)
      .map((n) => n.trim())
      .filter((n) => n.length > 0);

    if (parsed.length === 0) return;

    const updated = sessions.map((s) => (s.id === activeSession.id ? { ...s, participants: parsed } : s));
    onUpdateSessions(updated);
    saveSessions(updated);
    setIsEditingRoster(false);
  };

  // Handle Inline Emotion Word Save
  const handleSaveInlineEmotion = (id: string) => {
    if (!editingWordValue.trim()) {
      setEditingEmotionId(null);
      return;
    }
    const updated = emotions.map((e) => (e.id === id ? { ...e, word: editingWordValue.trim() } : e));
    onUpdateEmotions(updated);
    saveEmotions(updated);
    setEditingEmotionId(null);
  };

  // Handle Add Emotion Word
  const handleAddEmotionWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmotionWord.trim()) return;

    const newItem: EmotionItem = {
      id: `emo-${Date.now()}`,
      categoryId: newEmotionCategory,
      word: newEmotionWord.trim(),
      emoji: '💭',
    };

    const updated = [...emotions, newItem];
    onUpdateEmotions(updated);
    saveEmotions(updated);
    setNewEmotionWord('');
  };

  // Handle Delete Emotion Word
  const handleDeleteEmotion = (id: string) => {
    const updated = emotions.filter((e) => e.id !== id);
    onUpdateEmotions(updated);
    saveEmotions(updated);
  };

  // Handle Save Webhook Config
  const handleSaveSheetsConfig = () => {
    const updated: GoogleSheetsConfig = {
      ...sheetsConfig,
      webhookUrl: webhookUrlInput.trim(),
      autoSync: true,
      lastSyncedAt: new Date().toISOString(),
    };
    onUpdateSheetsConfig(updated);
    saveGoogleSheetsConfig(updated);
    setTestResult({ success: true, message: '웹앱 연동 URL이 저장되었습니다.' });
  };

  // Test Sheets Connection
  const handleTestWebhook = async () => {
    if (!webhookUrlInput.trim()) {
      setTestResult({ success: false, message: 'URL을 먼저 입력해주세요.' });
      return;
    }
    setIsTesting(true);
    setTestResult(null);

    const testRecord: AttendanceRecord = {
      id: `test-${Date.now()}`,
      sessionId: activeSession.id,
      sessionName: activeSession.name,
      participantName: '연동테스트',
      phase: 'before',
      categoryKey: 'positive',
      categoryName: 'A. 긍정과 에너지',
      emotionWord: '설레는',
      comment: '[시스템 연동 테스트 응답입니다]',
      timestamp: new Date().toISOString(),
      dateString: new Date().toISOString().split('T')[0],
      timeString: new Date().toTimeString().split(' ')[0],
    };

    const res = await syncRecordToGoogleSheets(testRecord, webhookUrlInput.trim());
    setIsTesting(false);
    setTestResult(res);
  };

  const gasCode = useMemo(() => generateGoogleAppsScriptCode(), []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Top Header & Session Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-stone-900 text-white">
              ADMIN HUB
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              관리자 & 교육 효과 분석실
            </h1>
          </div>
          <p className="text-sm text-stone-500 mt-1">
            수업 전/후 감정 변화 추적, 1초 결과 보고서, 명단 및 구글 스프레드시트 연동
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Manual Sync Button */}
          {onTriggerSyncNow && (
            <button
              id="admin-sync-btn"
              type="button"
              onClick={onTriggerSyncNow}
              disabled={isSyncing}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all border shrink-0 active:scale-95 cursor-pointer ${
                isSyncing
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-200 animate-pulse'
                  : isCompleted
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                  : 'bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-800 border-stone-200 hover:border-emerald-200'
              }`}
              title="클라우드 실시간 동기화"
            >
              {isSyncing ? (
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
              ) : isCompleted ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <RefreshCw className="w-4 h-4 text-stone-600 shrink-0" />
              )}
              <span className="whitespace-nowrap font-bold">
                {isSyncing ? '동기화중...' : isCompleted ? '동기화 완료' : '동기화'}
              </span>
            </button>
          )}

          {/* Session Switcher */}
          <div className="flex items-center gap-2 bg-stone-50 border border-stone-300 rounded-xl px-3 py-1.5">
            <span className="text-xs text-stone-500 font-medium">분석 세션:</span>
            <select
              id="admin-session-select"
              value={activeSession.id}
              onChange={(e) => onSelectSession(e.target.value)}
              className="text-xs sm:text-sm font-bold text-stone-900 bg-transparent focus:outline-none max-w-xs truncate cursor-pointer"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Export CSV Button */}
          <button
            id="admin-export-csv-btn"
            type="button"
            onClick={() => exportRecordsToCsv(records, activeSession.name)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-colors"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>시트 데이터 CSV 다운</span>
          </button>

          {/* New Session Button */}
          <button
            id="admin-new-session-btn"
            type="button"
            onClick={() => setIsAddingSession(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>새 수업 등록</span>
          </button>
        </div>
      </div>

      {/* Main Admin Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 border-b border-stone-200 scrollbar-none">
        <button
          id="tab-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
            activeTab === 'analytics'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>1. 실시간 감정 분석 & 매칭 매트릭스</span>
        </button>

        <button
          id="tab-report"
          onClick={() => setActiveTab('report')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
            activeTab === 'report'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>2. 1초 결과 보고서 (사후 보고)</span>
        </button>

        <button
          id="tab-roster"
          onClick={() => setActiveTab('roster')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
            activeTab === 'roster'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>3. 수업 및 명단 관리 ({activeSession.participants.length}명)</span>
        </button>

        <button
          id="tab-emotions"
          onClick={() => setActiveTab('emotions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
            activeTab === 'emotions'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <BookMarked className="w-4 h-4" />
          <span>4. 감정 사전 커스텀 ({emotions.length}개 단어)</span>
        </button>

        <button
          id="tab-sheets"
          onClick={() => setActiveTab('sheets')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
            activeTab === 'sheets'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Sheet className="w-4 h-4" />
          <span>5. 구글 시트 연동 & Apps Script</span>
        </button>
      </div>

      {/* TAB 1: ANALYTICS & COMPARISON MATRIX */}
      {activeTab === 'analytics' && (
        <div className="py-6 space-y-8">
          {/* Key Metric Scorecards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
              <span className="text-xs text-stone-500 font-semibold block">총 등록 수강생</span>
              <div className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
                {analytics.totalRosterCount}
                <span className="text-xs font-normal text-stone-400"> 명</span>
              </div>
              <div className="text-xs text-stone-500 mt-1">
                전체 명단 기준
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
              <span className="text-xs text-emerald-700 font-semibold block">수업 전 출석 완료</span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">
                {analytics.beforeCount}
                <span className="text-xs font-normal text-stone-400"> ({analytics.beforeAttendanceRate}%)</span>
              </div>
              <div className="text-xs text-stone-500 mt-1">
                사전 기분/기대 기록
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
              <span className="text-xs text-blue-700 font-semibold block">수업 후 소감 완료</span>
              <div className="text-2xl sm:text-3xl font-black text-blue-600 mt-1">
                {analytics.afterCount}
                <span className="text-xs font-normal text-stone-400"> ({analytics.afterAttendanceRate}%)</span>
              </div>
              <div className="text-xs text-stone-500 mt-1">
                사후 감정/소감 기록
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 shadow-xs">
              <span className="text-xs text-emerald-800 font-semibold block">긍정 에너지 상승폭</span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1">
                {analytics.positiveGrowthRate >= 0 ? `+${analytics.positiveGrowthRate}` : analytics.positiveGrowthRate}%p
              </div>
              <div className="text-xs text-emerald-600 mt-1">
                피로 감소율: {analytics.fatigueDropRate}%p
              </div>
            </div>
          </div>

          {/* Distribution Comparison Bars */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Before Distribution */}
            <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500" />
                  <span>수업 전(Before) 감정 상태 분포</span>
                </h3>
                <span className="text-xs text-stone-500">{analytics.beforeCount}명 응답</span>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-emerald-700">A. 긍정과 에너지</span>
                    <span>{analytics.beforeDistribution.positive.percentage}% ({analytics.beforeDistribution.positive.count}명)</span>
                  </div>
                  <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${analytics.beforeDistribution.positive.percentage}%` }}
                      className="bg-emerald-500 h-full rounded-full"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-blue-700">B. 차분과 평온</span>
                    <span>{analytics.beforeDistribution.calm.percentage}% ({analytics.beforeDistribution.calm.count}명)</span>
                  </div>
                  <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${analytics.beforeDistribution.calm.percentage}%` }}
                      className="bg-blue-500 h-full rounded-full"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-amber-700">C. 피로와 긴장</span>
                    <span>{analytics.beforeDistribution.fatigue.percentage}% ({analytics.beforeDistribution.fatigue.count}명)</span>
                  </div>
                  <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${analytics.beforeDistribution.fatigue.percentage}%` }}
                      className="bg-amber-500 h-full rounded-full"
                    />
                  </div>
                </div>
              </div>

              {/* Top Before Words */}
              <div className="mt-5 pt-4 border-t border-stone-100">
                <span className="text-xs text-stone-400 font-medium block mb-2">가장 많이 선택된 시작 감정:</span>
                <div className="flex flex-wrap gap-1.5">
                  {analytics.topBeforeEmotions.map((item) => (
                    <span
                      key={item.word}
                      className="px-2.5 py-1 bg-stone-100 text-stone-800 rounded-lg text-xs font-medium border border-stone-200"
                    >
                      {item.word} <strong className="text-emerald-700">{item.count}</strong>
                    </span>
                  ))}
                  {analytics.topBeforeEmotions.length === 0 && (
                    <span className="text-xs text-stone-400">데이터 없음</span>
                  )}
                </div>
              </div>
            </div>

            {/* After Distribution */}
            <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span>수업 후(After) 감정 상태 분포</span>
                </h3>
                <span className="text-xs text-stone-500">{analytics.afterCount}명 응답</span>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-emerald-700">A. 긍정과 에너지</span>
                    <span>{analytics.afterDistribution.positive.percentage}% ({analytics.afterDistribution.positive.count}명)</span>
                  </div>
                  <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${analytics.afterDistribution.positive.percentage}%` }}
                      className="bg-emerald-500 h-full rounded-full"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-blue-700">B. 차분과 평온</span>
                    <span>{analytics.afterDistribution.calm.percentage}% ({analytics.afterDistribution.calm.count}명)</span>
                  </div>
                  <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${analytics.afterDistribution.calm.percentage}%` }}
                      className="bg-blue-500 h-full rounded-full"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-amber-700">C. 피로와 긴장</span>
                    <span>{analytics.afterDistribution.fatigue.percentage}% ({analytics.afterDistribution.fatigue.count}명)</span>
                  </div>
                  <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${analytics.afterDistribution.fatigue.percentage}%` }}
                      className="bg-amber-500 h-full rounded-full"
                    />
                  </div>
                </div>
              </div>

              {/* Top After Words */}
              <div className="mt-5 pt-4 border-t border-stone-100">
                <span className="text-xs text-stone-400 font-medium block mb-2">가장 많이 선택된 종료 감정:</span>
                <div className="flex flex-wrap gap-1.5">
                  {analytics.topAfterEmotions.map((item) => (
                    <span
                      key={item.word}
                      className="px-2.5 py-1 bg-emerald-50 text-emerald-900 rounded-lg text-xs font-medium border border-emerald-200"
                    >
                      {item.word} <strong className="text-emerald-700">{item.count}</strong>
                    </span>
                  ))}
                  {analytics.topAfterEmotions.length === 0 && (
                    <span className="text-xs text-stone-400">데이터 없음</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section: Individual Participant Before & After Comparison Matrix */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <span>개인별 비포&애프터 매칭 추적 매트릭스 (PRD 5.3)</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  한 학생이 '전'에 기록한 내용과 '후'에 기록한 내용을 이름 기준으로 자동 매칭하여 추적합니다.
                </p>
              </div>

              {/* Filter controls */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={matrixSearch}
                    onChange={(e) => setMatrixSearch(e.target.value)}
                    placeholder="이름 검색"
                    className="bg-stone-50 border border-stone-300 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <select
                  value={matrixFilter}
                  onChange={(e) => setMatrixFilter(e.target.value as any)}
                  className="bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 focus:outline-none"
                >
                  <option value="all">전체 상태 보기</option>
                  <option value="both">전/후 모두 완료 ({analytics.bothCount}명)</option>
                  <option value="before_only">전(Before)만 완료</option>
                  <option value="after_only">후(After)만 완료</option>
                  <option value="none">미참여</option>
                </select>
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold">
                  <tr>
                    <th className="p-3 w-28">참여자 이름</th>
                    <th className="p-3 w-28">참여 상태</th>
                    <th className="p-3">수업 전 (Before) 기분 & 기대평</th>
                    <th className="p-3 w-10 text-center">변화</th>
                    <th className="p-3">수업 후 (After) 감정 & 소감</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {comparisons.map((row) => (
                    <tr key={row.participantName} className="hover:bg-stone-50/70 transition-colors">
                      <td className="p-3 font-bold text-stone-900">
                        {row.participantName}
                      </td>

                      <td className="p-3">
                        {row.status === 'both' && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-semibold rounded-md text-xs">
                            전/후 완료
                          </span>
                        )}
                        {row.status === 'before_only' && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-medium rounded-md text-xs">
                            수업 전만
                          </span>
                        )}
                        {row.status === 'after_only' && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-medium rounded-md text-xs">
                            수업 후만
                          </span>
                        )}
                        {row.status === 'none' && (
                          <span className="px-2 py-0.5 bg-stone-100 text-stone-400 rounded-md text-xs">
                            미참여
                          </span>
                        )}
                      </td>

                      {/* Before column */}
                      <td className="p-3">
                        {row.before ? (
                          <div className="space-y-1">
                            <span className="inline-block px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-900 font-bold rounded-md text-xs">
                              {row.before.emotionWord}
                            </span>
                            {row.before.comment && (
                              <p className="text-stone-600 text-xs italic">
                                "{row.before.comment}"
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-stone-300">-</span>
                        )}
                      </td>

                      {/* Shift arrow */}
                      <td className="p-3 text-center">
                        {row.hasBoth ? (
                          <ArrowRight className="w-4 h-4 text-emerald-600 mx-auto" />
                        ) : (
                          <span className="text-stone-300">-</span>
                        )}
                      </td>

                      {/* After column */}
                      <td className="p-3">
                        {row.after ? (
                          <div className="space-y-1">
                            <span className="inline-block px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold rounded-md text-xs">
                              {row.after.emotionWord}
                            </span>
                            {row.after.comment && (
                              <p className="text-stone-600 text-xs italic">
                                "{row.after.comment}"
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-stone-300">-</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {comparisons.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-stone-400">
                        조건에 일치하는 참여자가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 1-SECOND AUTO-GENERATED REPORT */}
      {activeTab === 'report' && (
        <div className="py-6 space-y-6">
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>1초 사후 결과 보고서 자동 생성</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-stone-900">
                연수 종료 후 바로 복사하여 결재·공문·보고에 활용하세요
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                수업 전/후 감정 데이터와 주관식 코멘트를 기반으로 완성형 정량·정성 분석문이 작성되었습니다.
              </p>
            </div>

            <button
              id="copy-report-btn"
              type="button"
              onClick={() => copyToClipboard(analytics.narrativeReport, 'report')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-stone-900 text-white hover:bg-stone-800 transition-colors shrink-0 shadow-sm"
            >
              {copiedText === 'report' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>보고서 전문 복사 완료!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>보고서 텍스트 전체 복사</span>
                </>
              )}
            </button>
          </div>

          {/* Formatted Report Box */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  {activeSession.name} 결과 보고서
                </h3>
                <span className="text-xs text-stone-400">
                  작성일시: {new Date().toLocaleDateString('ko-KR')} · 데이터 기준: 실시간 집계
                </span>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
                공식 보고 양식
              </span>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-5 sm:p-6 font-mono text-xs sm:text-sm leading-relaxed text-stone-800 whitespace-pre-wrap select-all">
              {analytics.narrativeReport}
            </div>

            {/* Key Qualitative Highlights */}
            <div className="pt-2">
              <h4 className="text-sm font-bold text-stone-900 mb-3">
                💡 주요 수강생 소감 하이라이트 (사후 피드백)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {records
                  .filter((r) => r.sessionId === activeSession.id && r.phase === 'after' && r.comment)
                  .slice(0, 6)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl border border-stone-200 bg-stone-50/50 text-xs flex flex-col justify-between"
                    >
                      <p className="text-stone-800 italic">"{r.comment}"</p>
                      <div className="mt-2 text-[11px] text-stone-500 font-medium flex justify-between">
                        <span className="text-emerald-700 font-bold">{r.participantName} 선생님</span>
                        <span className="bg-white px-2 py-0.5 rounded border border-stone-200">{r.emotionWord}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ROSTER & SESSIONS MANAGEMENT */}
      {activeTab === 'roster' && (
        <div className="py-6 space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <span>현재 수업: {activeSession.name}</span>
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  등록된 참여자 명단: 총 <strong className="text-emerald-700">{activeSession.participants.length}명</strong>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditRosterText(activeSession.participants.join('\n'));
                    setIsEditingRoster(!isEditingRoster);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
                >
                  {isEditingRoster ? '편집 취소' : '명단 일괄 수정 (붙여넣기)'}
                </button>
              </div>
            </div>

            {/* Editing Roster Textarea */}
            {isEditingRoster ? (
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3 mb-6">
                <div className="text-xs font-semibold text-stone-700">
                  수강생 명단을 줄바꿈(Enter) 또는 쉼표(,)로 구분하여 붙여넣으세요:
                </div>
                <textarea
                  value={editRosterText}
                  onChange={(e) => setEditRosterText(e.target.value)}
                  rows={8}
                  className="w-full bg-white border border-stone-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  placeholder="김민서&#10;이준호&#10;박지연&#10;최성우"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingRoster(false)}
                    className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-200 rounded-lg"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveRoster}
                    className="px-4 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                  >
                    명단 저장하기
                  </button>
                </div>
              </div>
            ) : null}

            {/* Current Roster Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {activeSession.participants.map((name, idx) => (
                <div
                  key={name + idx}
                  className="bg-stone-50 border border-stone-200 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-stone-800 flex items-center justify-between"
                >
                  <span>{name}</span>
                  <span className="text-[10px] text-stone-400 font-mono">#{idx + 1}</span>
                </div>
              ))}
            </div>
          </div>

          {/* All Registered Sessions List */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-base font-bold text-stone-900 mb-4">전체 등록된 수업/연수 목록</h3>
            <div className="space-y-3">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    s.id === activeSession.id
                      ? 'bg-emerald-50/60 border-emerald-300 ring-1 ring-emerald-200'
                      : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm sm:text-base text-stone-900">{s.name}</span>
                      {s.id === activeSession.id && (
                        <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full">
                          현재 선택됨
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      일자: {s.date} · 등록 참여자: {s.participants.length}명
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {s.id !== activeSession.id && (
                      <button
                        type="button"
                        onClick={() => onSelectSession(s.id)}
                        className="px-3 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800"
                      >
                        이 수업으로 전환
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EMOTION DICTIONARY CUSTOMIZATION */}
      {activeTab === 'emotions' && (
        <div className="py-6 space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                  <BookMarked className="w-5 h-5 text-emerald-600" />
                  <span>감정 사전 관리 (총 {emotions.length}개 단어)</span>
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  선생님이 원하는 단어를 클릭하여 직접 수정하거나 새 단어를 추가할 수 있습니다. (PRD 5.2)
                </p>
              </div>
            </div>

            {/* Add new emotion word form */}
            <form onSubmit={handleAddEmotionWord} className="bg-stone-50 border border-stone-200 p-4 rounded-xl flex flex-col sm:flex-row items-center gap-2.5 mb-8">
              <select
                value={newEmotionCategory}
                onChange={(e) => setNewEmotionCategory(e.target.value as any)}
                className="bg-white border border-stone-300 rounded-lg px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none w-full sm:w-auto"
              >
                <option value="positive">A. 긍정과 에너지</option>
                <option value="calm">B. 차분과 평온</option>
                <option value="fatigue">C. 피로와 긴장</option>
              </select>

              <input
                type="text"
                value={newEmotionWord}
                onChange={(e) => setNewEmotionWord(e.target.value)}
                placeholder="추가할 새 감정 단어 (예: 벅찬, 뭉클한, 신나는)"
                className="bg-white border border-stone-300 rounded-lg px-3 py-2 text-xs text-stone-900 flex-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full"
              />

              <button
                type="submit"
                className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>단어 추가</span>
              </button>
            </form>

            {/* 3 Category Sections */}
            {(['positive', 'calm', 'fatigue'] as EmotionCategoryKey[]).map((catKey) => {
              const catDef = EMOTION_CATEGORIES[catKey];
              const catEmotions = emotions.filter((e) => e.categoryId === catKey);

              return (
                <div key={catKey} className="mb-6 last:mb-0">
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-stone-200">
                    <span className="text-sm font-bold text-stone-900 flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${catKey === 'positive' ? 'bg-emerald-500' : catKey === 'calm' ? 'bg-blue-500' : 'bg-amber-500'}`} />
                      <span>{catDef.name}</span>
                    </span>
                    <span className="text-xs text-stone-400 font-medium">{catEmotions.length}개 단어</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {catEmotions.map((emo) => {
                      const isEditing = editingEmotionId === emo.id;

                      if (isEditing) {
                        return (
                          <div
                            key={emo.id}
                            className="p-2 bg-emerald-50 border-2 border-emerald-500 rounded-xl flex items-center gap-1 shadow-xs"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingWordValue}
                              onChange={(e) => setEditingWordValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveInlineEmotion(emo.id);
                                if (e.key === 'Escape') setEditingEmotionId(null);
                              }}
                              className="w-full text-xs font-bold bg-white px-2 py-1 rounded border border-emerald-300 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveInlineEmotion(emo.id)}
                              className="p-1 text-emerald-700 hover:bg-emerald-200 rounded"
                              title="저장"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={emo.id}
                          className="group p-2.5 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between hover:bg-stone-100 transition-colors"
                        >
                          <span
                            onClick={() => {
                              setEditingEmotionId(emo.id);
                              setEditingWordValue(emo.word);
                            }}
                            className="text-xs font-medium text-stone-800 cursor-pointer flex-1 truncate"
                            title="클릭하여 단어 수정"
                          >
                            {emo.emoji} {emo.word}
                          </span>

                          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEmotionId(emo.id);
                                setEditingWordValue(emo.word);
                              }}
                              className="p-1 text-stone-400 hover:text-stone-700"
                              title="수정"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEmotion(emo.id)}
                              className="p-1 text-stone-400 hover:text-red-600"
                              title="삭제"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: GOOGLE SHEETS & APPS SCRIPT HUB */}
      {activeTab === 'sheets' && (
        <div className="py-6 space-y-6">
          {/* Setup Guide Card */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full mb-2">
                <Sheet className="w-3.5 h-3.5" />
                <span>Google Apps Script 원클릭 연동</span>
              </div>
              <h3 className="text-lg font-bold text-stone-900">
                구글 스프레드시트 3개 시트 자동 연동 가이드
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 mt-1">
                제출되는 모든 데이터(타임스탬프, 날짜, 수업명, 이름, 구분, 감정, 소감)가 선생님의 구글 시트로 실시간 전송됩니다.
              </p>
            </div>

            {/* 4 Steps Guide */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold mb-2">
                  1
                </span>
                <h4 className="font-bold text-sm text-stone-900 mb-1">구글 시트 생성</h4>
                <p className="text-xs text-stone-600">
                  구글 드라이브에서 새 스프레드시트를 생성합니다.
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold mb-2">
                  2
                </span>
                <h4 className="font-bold text-sm text-stone-900 mb-1">Apps Script 열기</h4>
                <p className="text-xs text-stone-600">
                  상단 메뉴 [확장 프로그램] &gt; [Apps Script]를 클릭합니다.
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold mb-2">
                  3
                </span>
                <h4 className="font-bold text-sm text-stone-900 mb-1">코드 붙여넣기 및 배포</h4>
                <p className="text-xs text-stone-600">
                  아래 스크립트를 붙여넣고 [배포] &gt; [웹 앱]으로 배포합니다. (액세스: 모든 사용자)
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold mb-2">
                  4
                </span>
                <h4 className="font-bold text-sm text-stone-900 mb-1">웹앱 URL 입력</h4>
                <p className="text-xs text-stone-600">
                  발급받은 웹 앱 URL을 아래에 등록하면 즉시 실시간 동기화 완료!
                </p>
              </div>
            </div>

            {/* Webhook URL Input & Test */}
            <div className="bg-emerald-50/50 border border-emerald-200 p-5 rounded-2xl space-y-3">
              <label className="text-xs font-bold text-stone-900 block">
                배포된 Google Apps Script 웹앱 URL (Web App URL)
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="url"
                  value={webhookUrlInput}
                  onChange={(e) => setWebhookUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                  className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
                <button
                  type="button"
                  onClick={handleSaveSheetsConfig}
                  className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shrink-0 cursor-pointer"
                >
                  URL 저장
                </button>
                <button
                  type="button"
                  disabled={isTesting}
                  onClick={handleTestWebhook}
                  className="w-full sm:w-auto px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-xl shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isTesting ? '연동 테스트 중...' : '연동 테스트 전송'}
                </button>
              </div>

              {testResult && (
                <div
                  className={`text-xs p-3 rounded-xl flex items-center gap-2 ${
                    testResult.success
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>

            {/* Ready-to-Copy Google Apps Script Box */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-700">
                  Google Apps Script (GAS) 전체 소스코드
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(gasCode, 'gas')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors"
                >
                  {copiedText === 'gas' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>복사 완료!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>GAS 코드 복사하기</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="bg-stone-900 text-stone-100 p-4 rounded-xl text-xs font-mono max-h-72 overflow-y-auto leading-relaxed border border-stone-800">
                <code>{gasCode}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add New Session */}
      {isAddingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-stone-100 animate-in fade-in zoom-in duration-150">
            <h3 className="text-lg font-bold text-stone-900 mb-1">새 수업/연수 등록</h3>
            <p className="text-xs text-stone-500 mb-4">
              수업명과 수강생 명단을 입력하여 새로운 마음 출석부를 생성합니다.
            </p>

            <form onSubmit={handleCreateSession} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  수업/연수명 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  placeholder="예: 2026 하반기 신규교사 직무연수"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  수업 일자
                </label>
                <input
                  type="date"
                  value={newSessionDate}
                  onChange={(e) => setNewSessionDate(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  수업 설명 (선택)
                </label>
                <input
                  type="text"
                  value={newSessionDesc}
                  onChange={(e) => setNewSessionDesc(e.target.value)}
                  placeholder="예: AI 도구 활용 수업 설계 실습"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  수강생 명단 (줄바꿈 또는 쉼표 구분)
                </label>
                <textarea
                  rows={4}
                  value={newSessionRosterText}
                  onChange={(e) => setNewSessionRosterText(e.target.value)}
                  placeholder="김민서&#10;이준호&#10;박지연&#10;최성우"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingSession(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-xs cursor-pointer"
                >
                  수업 생성하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
