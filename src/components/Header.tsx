import React from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  Lock,
  Presentation,
  QrCode,
  RefreshCw,
  Settings,
  ShieldCheck,
  Unlock,
  UserCheck,
  Zap,
} from 'lucide-react';
import { SessionInfo, SupabaseConfig } from '../types';

interface HeaderProps {
  currentView: 'participant' | 'admin' | 'projector';
  onViewChange: (view: 'participant' | 'admin' | 'projector') => void;
  activeSession: SessionInfo | null;
  sessions: SessionInfo[];
  onSelectSession: (sessionId: string) => void;
  onOpenSettings?: () => void;
  onOpenShareQr?: () => void;
  supabaseConfig?: SupabaseConfig;
  syncStatus?: 'idle' | 'syncing' | 'completed' | 'error';
  syncMessage?: string;
  onTriggerSyncNow?: () => void;
  isAdminUnlocked?: boolean;
  onToggleAdminLock?: (unlocked: boolean) => void;
  onRequestUnlockAdmin?: (action?: () => void) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
  activeSession,
  sessions,
  onSelectSession,
  onOpenSettings,
  onOpenShareQr,
  supabaseConfig,
  syncStatus = 'idle',
  syncMessage = '',
  onTriggerSyncNow,
  isAdminUnlocked = false,
  onToggleAdminLock,
  onRequestUnlockAdmin,
}) => {
  const isSupabaseActive = Boolean(supabaseConfig?.url && supabaseConfig?.anonKey);
  const isSyncing = syncStatus === 'syncing';
  const isCompleted = syncStatus === 'completed';

  const handleAdminViewClick = () => {
    if (isAdminUnlocked) {
      onViewChange('admin');
    } else {
      onRequestUnlockAdmin?.(() => onViewChange('admin'));
    }
  };

  const handleSettingsClick = () => {
    if (isAdminUnlocked) {
      onOpenSettings?.();
    } else {
      onRequestUnlockAdmin?.(() => onOpenSettings?.());
    }
  };

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-stone-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          {/* Logo and App Title */}
          <div
            id="brand-logo"
            onClick={() => onViewChange('participant')}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none group shrink-0"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-emerald-400 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform shrink-0">
              <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-bold text-base sm:text-xl text-stone-900 tracking-tight whitespace-nowrap">
                마음 출석부
              </span>
              <span className="text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0">
                B & A
              </span>
            </div>
          </div>

          {/* Session Selector & Cloud Sync Status (Desktop) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {/* Manual Sync Button */}
            {onTriggerSyncNow && (
              <button
                type="button"
                id="header-sync-btn"
                onClick={onTriggerSyncNow}
                disabled={isSyncing}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 active:scale-95 cursor-pointer ${
                  isSyncing
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-200 animate-pulse'
                    : isCompleted
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                    : 'bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-800 border-stone-200 hover:border-emerald-200'
                }`}
                title={
                  isSupabaseActive
                    ? '클라우드와 최신 출석 및 명단을 동기화합니다'
                    : '클라우드 동기화 설정을 엽니다'
                }
              >
                {isSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                )}
                <span className="whitespace-nowrap font-bold">
                  {isSyncing ? '동기화중...' : isCompleted ? '동기화 완료' : '동기화'}
                </span>
              </button>
            )}

            {isSupabaseActive && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 transition-colors cursor-pointer"
                title="Supabase 실시간 클라우드 연동 활성화됨 (클릭 시 설정)"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <Zap className="w-3 h-3 text-emerald-600" />
                <span>실시간 연동중</span>
              </button>
            )}
            <label htmlFor="header-session-select" className="text-xs text-stone-500 font-medium whitespace-nowrap">
              현재 수업:
            </label>
            <select
              id="header-session-select"
              value={activeSession?.id || ''}
              onChange={(e) => onSelectSession(e.target.value)}
              className="text-xs bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 max-w-[180px] truncate cursor-pointer"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Navigation View Switcher */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Mobile / Tablet Manual Sync Button */}
            {onTriggerSyncNow && (
              <button
                type="button"
                id="header-sync-mobile-btn"
                onClick={onTriggerSyncNow}
                disabled={isSyncing}
                className={`lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 active:scale-95 ${
                  isSyncing
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : isCompleted
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                    : 'bg-stone-100 text-stone-700 border-stone-200'
                }`}
                title="동기화"
              >
                {isSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5 text-stone-600 shrink-0" />
                )}
                <span className="whitespace-nowrap font-bold text-[11px]">
                  {isSyncing ? '동기화중' : isCompleted ? '동기화 완료' : '동기화'}
                </span>
              </button>
            )}

            {/* Participant Mode */}
            <button
              id="nav-participant-btn"
              onClick={() => onViewChange('participant')}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shrink-0 active:scale-95 ${
                currentView === 'participant'
                  ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-200'
                  : 'text-stone-600 hover:bg-stone-100 bg-stone-50/60'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="whitespace-nowrap">
                <span className="hidden sm:inline">참여자 출석</span>
                <span className="sm:hidden">출석</span>
              </span>
            </button>

            {/* Beam Projector Screen Mode */}
            <button
              id="nav-projector-btn"
              onClick={() => onViewChange('projector')}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shrink-0 active:scale-95 ${
                currentView === 'projector'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100 bg-stone-50/60'
              }`}
              title="빔프로젝터 / 화면 공유용 QR 대시보드"
            >
              <Presentation className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="whitespace-nowrap">
                <span className="hidden sm:inline">스크린 모드</span>
                <span className="sm:hidden">스크린</span>
              </span>
            </button>

            {/* Admin Mode Toggle Indicator */}
            {isAdminUnlocked ? (
              <button
                type="button"
                onClick={() => onToggleAdminLock?.(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0"
                title="클릭 시 관리자 모드를 종료하고 학생/참여자 모드로 잠급니다"
              >
                <Unlock className="w-3.5 h-3.5 text-white shrink-0" />
                <span className="hidden sm:inline">관리자 ON</span>
                <span className="text-[10px] bg-amber-700/60 px-1.5 py-0.2 rounded font-normal">잠금</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRequestUnlockAdmin?.()}
                className="hidden xl:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
                title="선생님 / 관리자 모드 켜기"
              >
                <Lock className="w-3.5 h-3.5 text-stone-400" />
                <span>관리자 로그인</span>
              </button>
            )}

            {/* Admin Dashboard */}
            <button
              id="nav-admin-btn"
              onClick={handleAdminViewClick}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shrink-0 active:scale-95 ${
                currentView === 'admin'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100 bg-stone-50/60'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="whitespace-nowrap">
                <span className="hidden sm:inline">관리자·분석</span>
                <span className="sm:hidden">관리자</span>
              </span>
              {!isAdminUnlocked && <Lock className="w-3 h-3 text-stone-400 shrink-0" />}
            </button>

            {/* QR & Share Link Button */}
            {onOpenShareQr && (
              <button
                id="nav-share-qr-btn"
                onClick={onOpenShareQr}
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shrink-0 bg-teal-600 hover:bg-teal-700 text-white shadow-xs active:scale-95 cursor-pointer"
                title="연수생/학생 접속 링크 복사 및 QR코드 생성"
              >
                <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="whitespace-nowrap font-bold">
                  <span className="hidden md:inline">접속 링크·QR</span>
                  <span className="md:hidden">링크·QR</span>
                </span>
              </button>
            )}

            {/* Roster & Session Settings Modal Button */}
            {onOpenSettings && (
              <button
                id="nav-settings-btn"
                onClick={handleSettingsClick}
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shrink-0 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 active:scale-95 cursor-pointer"
                title="연수생 명단 붙여넣기 및 연수 설정"
              >
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 shrink-0" />
                <span className="whitespace-nowrap font-bold">
                  <span className="hidden md:inline">연수생 명단 설정</span>
                  <span className="md:hidden">명단 설정</span>
                </span>
                {!isAdminUnlocked && <Lock className="w-3 h-3 text-emerald-700/60 shrink-0" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
