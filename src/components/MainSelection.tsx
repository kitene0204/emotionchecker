import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Sun,
  Award,
  CheckCircle2,
  Search,
  UserCheck,
  BookOpen,
  ArrowRight,
  Clock,
  ChevronRight,
  Info,
  X,
  Settings,
  ClipboardPaste,
  UserPlus,
  QrCode,
  Share2,
  RefreshCw,
} from 'lucide-react';
import { AttendanceRecord, PhaseType, SessionInfo, SupabaseConfig } from '../types';

interface MainSelectionProps {
  sessions: SessionInfo[];
  activeSession: SessionInfo;
  onSelectSession: (sessionId: string) => void;
  selectedParticipant: string;
  onSelectParticipant: (name: string) => void;
  records: AttendanceRecord[];
  onStartPhase: (phase: PhaseType) => void;
  onOpenProjector: () => void;
  onOpenSettings?: () => void;
  onOpenShareQr?: () => void;
  supabaseConfig?: SupabaseConfig;
  syncStatus?: 'idle' | 'syncing' | 'completed' | 'error';
  syncMessage?: string;
  onTriggerSyncNow?: () => void;
  isAdminUnlocked?: boolean;
  onRequestUnlockAdmin?: (action?: () => void) => void;
}

export const MainSelection: React.FC<MainSelectionProps> = ({
  sessions,
  activeSession,
  onSelectSession,
  selectedParticipant,
  onSelectParticipant,
  records,
  onStartPhase,
  onOpenProjector,
  onOpenSettings,
  onOpenShareQr,
  supabaseConfig,
  syncStatus = 'idle',
  syncMessage = '',
  onTriggerSyncNow,
  isAdminUnlocked = false,
  onRequestUnlockAdmin,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const isSyncing = syncStatus === 'syncing';
  const isCompleted = syncStatus === 'completed';

  const handleSettingsClick = () => {
    if (isAdminUnlocked) {
      onOpenSettings?.();
    } else {
      onRequestUnlockAdmin?.(() => onOpenSettings?.());
    }
  };

  // Filter participants in active session
  const filteredParticipants = useMemo(() => {
    if (!activeSession) return [];
    if (!searchTerm.trim()) return activeSession.participants;
    const lower = searchTerm.trim().toLowerCase();
    return activeSession.participants.filter((name) =>
      name.toLowerCase().includes(lower)
    );
  }, [activeSession, searchTerm]);

  // Check if selected participant already submitted before or after for active session
  const participantStatus = useMemo(() => {
    if (!selectedParticipant || !activeSession) return { before: null, after: null };
    const sessionRecords = records.filter(
      (r) => r.sessionId === activeSession.id && r.participantName === selectedParticipant
    );
    const before = sessionRecords.find((r) => r.phase === 'before') || null;
    const after = sessionRecords.find((r) => r.phase === 'after') || null;
    return { before, after };
  }, [selectedParticipant, activeSession, records]);

  // Session summary counts
  const sessionStats = useMemo(() => {
    if (!activeSession) return { total: 0, beforeCount: 0, afterCount: 0 };
    const sessionRecords = records.filter((r) => r.sessionId === activeSession.id);
    const beforeCount = new Set(
      sessionRecords.filter((r) => r.phase === 'before').map((r) => r.participantName)
    ).size;
    const afterCount = new Set(
      sessionRecords.filter((r) => r.phase === 'after').map((r) => r.participantName)
    ).size;
    return {
      total: activeSession.participants.length,
      beforeCount,
      afterCount,
    };
  }, [activeSession, records]);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      {/* Top Banner / Guidance */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200/80 rounded-2xl p-4 sm:p-6 mb-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100/90 text-emerald-800 text-[11px] sm:text-xs font-bold mb-1.5 whitespace-nowrap">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
              <span>오늘의 마음 출석 체크</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-stone-900 tracking-tight">
              수업 전 기대감과 수업 후 성장을 기록해 보세요
            </h1>
            <p className="text-stone-600 text-xs sm:text-sm mt-1 leading-relaxed">
              수업 시작 전 나의 기분과 기대를 나누고, 수업이 끝난 뒤 변화된 감정과 소감을 남겨주세요.
            </p>
          </div>

          <div className="flex items-center justify-around sm:justify-start gap-2 sm:gap-3 bg-white/90 backdrop-blur-xs border border-emerald-100 rounded-xl p-2.5 sm:p-3.5 shrink-0 shadow-xs">
            <div className="text-center px-2">
              <div className="text-[11px] text-stone-500 font-medium whitespace-nowrap">수업 전 출석</div>
              <div className="text-base sm:text-lg font-bold text-emerald-600 whitespace-nowrap">
                {sessionStats.beforeCount} <span className="text-xs font-normal text-stone-400">/ {sessionStats.total}명</span>
              </div>
            </div>
            <div className="w-px h-7 sm:h-8 bg-stone-200" />
            <div className="text-center px-2">
              <div className="text-[11px] text-stone-500 font-medium whitespace-nowrap">수업 후 소감</div>
              <div className="text-base sm:text-lg font-bold text-blue-600 whitespace-nowrap">
                {sessionStats.afterCount} <span className="text-xs font-normal text-stone-400">/ {sessionStats.total}명</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6 sm:space-y-8">
        {/* 1. 수업 선택 (Session Selection) */}
        <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5 sm:mb-3">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0">
                1
              </span>
              <h2 className="text-sm sm:text-base font-bold text-stone-900 whitespace-nowrap">
                수업 및 연수 선택
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              {onOpenShareQr && (
                <button
                  type="button"
                  id="main-open-share-qr-btn-1"
                  onClick={onOpenShareQr}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer shadow-2xs"
                  title="연수생 접속용 QR코드 생성 및 링크 복사"
                >
                  <QrCode className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span>접속 링크·QR코드 공유</span>
                </button>
              )}

              {onOpenSettings && (
                <button
                  type="button"
                  id="main-open-settings-btn-1"
                  onClick={handleSettingsClick}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer shadow-2xs"
                >
                  <Settings className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>명단 붙여넣기·연수 설정</span>
                  {!isAdminUnlocked && <span className="text-[10px] text-stone-500">🔒</span>}
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <select
              id="main-session-dropdown"
              value={activeSession?.id || ''}
              onChange={(e) => onSelectSession(e.target.value)}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3 sm:p-3.5 text-sm sm:text-base font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all cursor-pointer"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.date || '진행중'}) · 총 {s.participants.length}명
                </option>
              ))}
            </select>
          </div>

          {activeSession?.description && (
            <p className="text-xs text-stone-500 mt-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span>{activeSession.description}</span>
            </p>
          )}
        </section>

        {/* 2. 이름 선택 (Participant Selection) */}
        <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0">
                2
              </span>
              <h2 className="text-sm sm:text-base font-bold text-stone-900 whitespace-nowrap">
                본인의 이름 선택
              </h2>
              <span className="text-xs text-stone-500 font-medium hidden sm:inline">
                (총 {activeSession.participants.length}명)
              </span>
            </div>

            {/* Actions: Sync + Roster Paste + Search Box */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {onTriggerSyncNow && (
                <button
                  type="button"
                  id="main-trigger-sync-btn"
                  onClick={onTriggerSyncNow}
                  disabled={isSyncing}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-2 rounded-xl transition-all border shrink-0 active:scale-95 cursor-pointer ${
                    isSyncing
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-200'
                      : isCompleted
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                      : 'bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-800 border-stone-200 hover:border-emerald-200'
                  }`}
                  title="클라우드 실시간 동기화"
                >
                  {isSyncing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5 text-stone-600 shrink-0" />
                  )}
                  <span className="whitespace-nowrap">
                    {isSyncing ? '동기화중...' : isCompleted ? '동기화 완료' : '동기화'}
                  </span>
                </button>
              )}

              {onOpenSettings && (
                <button
                  type="button"
                  id="main-open-settings-btn-2"
                  onClick={handleSettingsClick}
                  className="inline-flex items-center gap-1 text-xs font-bold text-stone-700 hover:text-emerald-800 bg-stone-100 hover:bg-emerald-50 border border-stone-200 hover:border-emerald-200 px-2.5 py-2 rounded-xl transition-colors shrink-0 active:scale-95 cursor-pointer"
                  title="연수 주관자: 명단 일괄 붙여넣기 및 수정"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="whitespace-nowrap">명단 붙여넣기</span>
                  {!isAdminUnlocked && <span className="text-[10px] text-stone-500">🔒</span>}
                </button>
              )}

              {/* Name Search Box */}
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="participant-search-input"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="이름 검색"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-9 pr-8 py-2 text-sm text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Participant Names Grid */}
          <div className="max-h-60 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {filteredParticipants.map((name) => {
                const isSelected = selectedParticipant === name;
                const pRecs = records.filter(
                  (r) => r.sessionId === activeSession.id && r.participantName === name
                );
                const hasBefore = pRecs.some((r) => r.phase === 'before');
                const hasAfter = pRecs.some((r) => r.phase === 'after');

                return (
                  <button
                    key={name}
                    id={`participant-btn-${name}`}
                    type="button"
                    onClick={() => onSelectParticipant(name)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-medium transition-all text-left min-h-[44px] active:scale-98 ${
                      isSelected
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs ring-2 ring-emerald-300 font-bold'
                        : 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-emerald-50 hover:border-emerald-200'
                    }`}
                  >
                    <span className="truncate whitespace-nowrap">{name}</span>
                    <span className="flex items-center gap-1 shrink-0 ml-1">
                      {hasBefore && (
                        <span
                          title="수업 전 기록 완료"
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected ? 'bg-white' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                      {hasAfter && (
                        <span
                          title="수업 후 기록 완료"
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected ? 'bg-amber-300' : 'bg-blue-500'
                          }`}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredParticipants.length === 0 && (
              <div className="text-center py-6 text-stone-500 text-xs sm:text-sm space-y-2">
                <div>'{searchTerm}' 이름을 찾을 수 없습니다.</div>
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 font-bold text-xs rounded-lg transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>연수생 명단에 새로 추가하거나 일괄 붙여넣기</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Selected Status Bar */}
          {selectedParticipant ? (
            <div className="mt-4 pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-emerald-50/60 rounded-xl p-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-stone-900 whitespace-nowrap">
                  <strong className="text-emerald-700">{selectedParticipant}</strong>님 선택됨
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs flex-wrap">
                <span
                  className={`px-2 py-1 rounded-md font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                    participantStatus.before
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-200/80 text-stone-600'
                  }`}
                >
                  {participantStatus.before ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  )}
                  <span>전: {participantStatus.before ? `'${participantStatus.before.emotionWord}'` : '미제출'}</span>
                </span>

                <span
                  className={`px-2 py-1 rounded-md font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                    participantStatus.after
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-stone-200/80 text-stone-600'
                  }`}
                >
                  {participantStatus.after ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  )}
                  <span>후: {participantStatus.after ? `'${participantStatus.after.emotionWord}'` : '미제출'}</span>
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-amber-700 mt-3 flex items-center gap-1.5 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>명단에서 본인의 이름을 먼저 클릭해주세요.</span>
            </p>
          )}
        </section>

        {/* 3. 진입 단계 선택 (2 Big Action Cards) */}
        <section>
          <div className="flex items-center gap-2 mb-3.5 sm:mb-4">
            <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0">
              3
            </span>
            <h2 className="text-sm sm:text-base font-bold text-stone-900 whitespace-nowrap">
              진입 단계 선택 (Before / After)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-6">
            {/* Step 1: 수업 전 기분 기록하기 */}
            <button
              id="enter-before-btn"
              type="button"
              disabled={!selectedParticipant}
              onClick={() => onStartPhase('before')}
              className={`group relative flex flex-col justify-between p-4 sm:p-6 rounded-2xl border-2 text-left transition-all active:scale-98 ${
                !selectedParticipant
                  ? 'bg-stone-100 border-stone-200 opacity-60 cursor-not-allowed'
                  : participantStatus.before
                  ? 'bg-emerald-50/50 border-emerald-300 hover:border-emerald-500 hover:shadow-md hover:bg-emerald-50'
                  : 'bg-white border-emerald-500 hover:border-emerald-600 hover:shadow-md ring-2 ring-emerald-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                    <Sun className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
                  </div>
                  {participantStatus.before ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      작성 완료됨
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold whitespace-nowrap shadow-xs shrink-0">
                      1단계 추천
                    </span>
                  )}
                </div>

                <h3 className="text-base sm:text-xl font-bold text-stone-900 mb-1 flex items-center gap-1.5">
                  <span>[1단계] 수업 시작 전 기분</span>
                </h3>
                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed mb-3">
                  오늘 수업에 임하는 나의 감정과 궁금한 점을 가볍게 남겨주세요.
                </p>

                {participantStatus.before && (
                  <div className="bg-white border border-emerald-200 rounded-xl p-2.5 sm:p-3 text-xs text-stone-700 space-y-0.5 mb-2">
                    <div className="font-bold text-emerald-800 whitespace-nowrap">
                      선택한 감정: {participantStatus.before.emotionWord}
                    </div>
                    {participantStatus.before.comment && (
                      <div className="text-stone-500 truncate text-[11px]">
                        "{participantStatus.before.comment}"
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 text-emerald-700 font-bold text-xs sm:text-sm mt-3 group-hover:translate-x-1 transition-transform whitespace-nowrap">
                <span>{participantStatus.before ? '수업 전 기분 다시 수정하기' : '수업 전 기분 기록 시작하기'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </div>
            </button>

            {/* Step 2: 수업 마치고 소감 남기기 */}
            <button
              id="enter-after-btn"
              type="button"
              disabled={!selectedParticipant}
              onClick={() => onStartPhase('after')}
              className={`group relative flex flex-col justify-between p-4 sm:p-6 rounded-2xl border-2 text-left transition-all active:scale-98 ${
                !selectedParticipant
                  ? 'bg-stone-100 border-stone-200 opacity-60 cursor-not-allowed'
                  : participantStatus.after
                  ? 'bg-blue-50/50 border-blue-300 hover:border-blue-500 hover:shadow-md hover:bg-blue-50'
                  : 'bg-white border-blue-500 hover:border-blue-600 hover:shadow-md ring-2 ring-blue-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                    <Award className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                  </div>
                  {participantStatus.after ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      작성 완료됨
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-xs font-bold whitespace-nowrap shadow-xs shrink-0">
                      2단계 (수업 종료 시)
                    </span>
                  )}
                </div>

                <h3 className="text-base sm:text-xl font-bold text-stone-900 mb-1 flex items-center gap-1.5">
                  <span>[2단계] 수업 마치고 소감</span>
                </h3>
                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed mb-3">
                  수업을 마친 지금 변화된 기분과 오늘 나에게 가장 와닿은 배움을 남겨주세요.
                </p>

                {participantStatus.after && (
                  <div className="bg-white border border-blue-200 rounded-xl p-2.5 sm:p-3 text-xs text-stone-700 space-y-0.5 mb-2">
                    <div className="font-bold text-blue-800 whitespace-nowrap">
                      변화된 감정: {participantStatus.after.emotionWord}
                    </div>
                    {participantStatus.after.comment && (
                      <div className="text-stone-500 truncate text-[11px]">
                        "{participantStatus.after.comment}"
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 text-blue-700 font-bold text-xs sm:text-sm mt-3 group-hover:translate-x-1 transition-transform whitespace-nowrap">
                <span>{participantStatus.after ? '수업 후 소감 다시 수정하기' : '수업 후 소감 남기기 시작하기'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </div>
            </button>
          </div>
        </section>

        {/* Quick Instructor Presentation Screen Button */}
        <div className="pt-2 text-center">
          <button
            id="main-open-screen-btn"
            type="button"
            onClick={onOpenProjector}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-stone-600 hover:text-emerald-700 bg-stone-100 hover:bg-stone-200/80 px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
          >
            <span>빔 프로젝터 대형 스크린 모드 열기</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
