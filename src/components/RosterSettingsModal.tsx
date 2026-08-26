import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  Plus,
  Trash2,
  Check,
  Sparkles,
  ClipboardPaste,
  FileSpreadsheet,
  Settings,
  Link,
  HelpCircle,
  Calendar,
  Layers,
  Save,
  CheckCircle2,
  AlertCircle,
  Database,
  RefreshCw,
  Copy,
  ExternalLink,
  ShieldAlert,
  Zap,
  Lock,
  Unlock,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { GoogleSheetsConfig, SessionInfo, SupabaseConfig } from '../types';
import {
  testSupabaseConnection,
  SUPABASE_SETUP_SQL,
} from '../services/supabase';
import {
  getStoredAdminPassword,
  saveAdminPassword,
  verifyAdminPassword,
} from '../services/storage';

interface RosterSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: SessionInfo[];
  activeSession: SessionInfo | null;
  onSelectSession: (sessionId: string) => void;
  onUpdateSessions: (sessions: SessionInfo[]) => void;
  sheetsConfig: GoogleSheetsConfig;
  onUpdateSheetsConfig: (config: GoogleSheetsConfig) => void;
  supabaseConfig: SupabaseConfig;
  onUpdateSupabaseConfig: (config: SupabaseConfig) => void;
  onTriggerSyncNow?: () => Promise<void>;
  initialTab?: 'roster' | 'sessions' | 'supabase' | 'sheets' | 'password';
  isAdminUnlocked?: boolean;
  onToggleAdminLock?: (unlocked: boolean) => void;
  onRequestUnlockAdmin?: (action?: () => void) => void;
}

export const RosterSettingsModal: React.FC<RosterSettingsModalProps> = ({
  isOpen,
  onClose,
  sessions,
  activeSession,
  onSelectSession,
  onUpdateSessions,
  sheetsConfig,
  onUpdateSheetsConfig,
  supabaseConfig,
  onUpdateSupabaseConfig,
  onTriggerSyncNow,
  initialTab = 'roster',
  isAdminUnlocked = false,
  onToggleAdminLock,
  onRequestUnlockAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'roster' | 'sessions' | 'supabase' | 'sheets' | 'password'>(initialTab);

  // Update activeTab when initialTab changes or modal opens
  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Selected Session for Editing in Modal
  const [targetSessionId, setTargetSessionId] = useState<string>(activeSession?.id || '');

  // Current session being edited
  const currentEditingSession = useMemo(() => {
    return sessions.find((s) => s.id === targetSessionId) || activeSession || sessions[0] || null;
  }, [sessions, targetSessionId, activeSession]);

  // Form State for editing session details
  const [sessionName, setSessionName] = useState<string>('');
  const [sessionDate, setSessionDate] = useState<string>('');
  const [sessionDescription, setSessionDescription] = useState<string>('');
  const [rosterRawText, setRosterRawText] = useState<string>('');
  const [singleNameInput, setSingleNameInput] = useState<string>('');

  // New Session Creation Form State
  const [isCreatingNewSession, setIsCreatingNewSession] = useState<boolean>(false);
  const [newSessionName, setNewSessionName] = useState<string>('');
  const [newSessionDate, setNewSessionDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [newSessionRosterText, setNewSessionRosterText] = useState<string>('');

  // Google Sheets Config Form State
  const [tempWebhookUrl, setTempWebhookUrl] = useState<string>(sheetsConfig.webhookUrl || '');
  const [tempAutoSync, setTempAutoSync] = useState<boolean>(sheetsConfig.autoSync);

  // Supabase Config Form State
  const [tempSupabaseUrl, setTempSupabaseUrl] = useState<string>(supabaseConfig?.url || '');
  const [tempSupabaseKey, setTempSupabaseKey] = useState<string>(supabaseConfig?.anonKey || '');
  const [tempSupabaseAutoSync, setTempSupabaseAutoSync] = useState<boolean>(
    supabaseConfig?.autoSync ?? true
  );
  const [tempSupabaseRealtime, setTempSupabaseRealtime] = useState<boolean>(
    supabaseConfig?.realtimeEnabled ?? true
  );
  const [isTestingSupabase, setIsTestingSupabase] = useState<boolean>(false);
  const [supabaseTestResult, setSupabaseTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isSqlCopied, setIsSqlCopied] = useState<boolean>(false);
  const [isSyncingNow, setIsSyncingNow] = useState<boolean>(false);

  // Password Change Form State
  const [currentPassInput, setCurrentPassInput] = useState<string>('');
  const [newPassInput, setNewPassInput] = useState<string>('');
  const [confirmPassInput, setConfirmPassInput] = useState<string>('');
  const [showPassText, setShowPassText] = useState<boolean>(false);
  const [passChangeError, setPassChangeError] = useState<string | null>(null);
  const [passChangeSuccess, setPassChangeSuccess] = useState<string | null>(null);

  // Success Feedback toast
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Sync state when modal opens or target session changes
  useEffect(() => {
    if (currentEditingSession) {
      setTargetSessionId(currentEditingSession.id);
      setSessionName(currentEditingSession.name);
      setSessionDate(currentEditingSession.date);
      setSessionDescription(currentEditingSession.description || '');
      setRosterRawText(currentEditingSession.participants.join('\n'));
    }
  }, [currentEditingSession, isOpen]);

  // Sync Sheets Config
  useEffect(() => {
    setTempWebhookUrl(sheetsConfig.webhookUrl || '');
    setTempAutoSync(sheetsConfig.autoSync);
  }, [sheetsConfig, isOpen]);

  // Sync Supabase Config
  useEffect(() => {
    setTempSupabaseUrl(supabaseConfig?.url || '');
    setTempSupabaseKey(supabaseConfig?.anonKey || '');
    setTempSupabaseAutoSync(supabaseConfig?.autoSync ?? true);
    setTempSupabaseRealtime(supabaseConfig?.realtimeEnabled ?? true);
    setSupabaseTestResult(null);
  }, [supabaseConfig, isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Helper to parse names from raw text (handles newlines, commas, tabs, spaces, slashes)
  const parseNamesFromText = (text: string): string[] => {
    return Array.from(
      new Set(
        text
          .split(/[\n,;/\t]+/)
          .map((n) => n.trim())
          .filter((n) => n.length > 0)
      )
    );
  };

  const parsedCurrentNames = parseNamesFromText(rosterRawText);
  const parsedNewSessionNames = parseNamesFromText(newSessionRosterText);

  // Show Toast
  const triggerToast = (msg: string) => {
    setSaveSuccessMessage(msg);
    setTimeout(() => {
      setSaveSuccessMessage(null);
    }, 3000);
  };

  // Save changes to current session
  const handleSaveCurrentSession = () => {
    if (!currentEditingSession) return;
    if (!sessionName.trim()) {
      alert('수업/연수 이름을 입력해주세요.');
      return;
    }

    const updatedParticipants = parseNamesFromText(rosterRawText);
    if (updatedParticipants.length === 0) {
      if (!confirm('참여자 명단이 비어있습니다. 그대로 저장하시겠습니까?')) {
        return;
      }
    }

    const nowIso = new Date().toISOString();
    const updatedSessions = sessions.map((s) => {
      if (s.id === currentEditingSession.id) {
        return {
          ...s,
          name: sessionName.trim(),
          date: sessionDate || s.date,
          description: sessionDescription.trim(),
          participants: updatedParticipants,
          updatedAt: nowIso,
        };
      }
      return s;
    });

    onUpdateSessions(updatedSessions);
    onSelectSession(currentEditingSession.id);
    triggerToast(`'${sessionName.trim()}' 연수생 명단(${updatedParticipants.length}명)이 성공적으로 저장되었습니다!`);
  };

  // Add single name to current textarea
  const handleAddSingleName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleNameInput.trim()) return;

    const trimmed = singleNameInput.trim();
    const currentList = parseNamesFromText(rosterRawText);
    if (currentList.includes(trimmed)) {
      alert(`'${trimmed}'님은 이미 명단에 존재합니다.`);
      return;
    }

    const newRaw = rosterRawText ? `${rosterRawText}\n${trimmed}` : trimmed;
    setRosterRawText(newRaw);
    setSingleNameInput('');
  };

  // Remove single name
  const handleRemoveName = (nameToRemove: string) => {
    const currentList = parseNamesFromText(rosterRawText);
    const filtered = currentList.filter((n) => n !== nameToRemove);
    setRosterRawText(filtered.join('\n'));
  };

  // Load sample roster
  const handleLoadSampleRoster = () => {
    const sampleNames = [
      '김민서',
      '이준호',
      '박지연',
      '최성우',
      '정다은',
      '강동원',
      '윤서아',
      '한도현',
      '오지민',
      '임하늘',
      '조현우',
      '서유진',
      '송태양',
      '안가을',
      '유진아',
      '백승호',
      '권소율',
      '신태윤',
      '배지후',
      '홍수민',
    ];
    setRosterRawText(sampleNames.join('\n'));
    triggerToast('예시 명단 20명이 입력창에 채워졌습니다. [저장하기]를 눌러 적용하세요.');
  };

  // Paste from clipboard button helper
  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setRosterRawText((prev) => (prev ? `${prev}\n${text}` : text));
          triggerToast('클립보드 내용을 성공적으로 붙여넣었습니다.');
        } else {
          alert('클립보드가 비어 있습니다.');
        }
      } else {
        alert('브라우저 보안 설정으로 인해 직접 텍스트 영역에 Ctrl+V (Cmd+V)로 붙여넣어주세요.');
      }
    } catch {
      alert('직접 텍스트 영역을 클릭한 후 Ctrl+V (Mac: Cmd+V)로 붙여넣어주세요.');
    }
  };

  // Create brand new session
  const handleCreateNewSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionName.trim()) {
      alert('새 연수 이름을 입력해주세요.');
      return;
    }

    const parsed = parseNamesFromText(newSessionRosterText);
    const newId = `session-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const newSessionObj: SessionInfo = {
      id: newId,
      name: newSessionName.trim(),
      date: newSessionDate || nowIso.split('T')[0],
      description: '새로 개설된 연수 과정',
      createdAt: nowIso,
      updatedAt: nowIso,
      participants:
        parsed.length > 0
          ? parsed
          : ['김민서', '이준호', '박지연', '최성우', '정다은', '강동원', '윤서아', '한도현'],
    };

    const updated = [newSessionObj, ...sessions];
    onUpdateSessions(updated);
    onSelectSession(newId);
    setTargetSessionId(newId);
    setIsCreatingNewSession(false);
    setNewSessionName('');
    setNewSessionRosterText('');
    triggerToast(`새 연수 '${newSessionObj.name}'이(가) 개설되고 활성화되었습니다!`);
  };

  // Save Google Sheets Config
  const handleSaveSheetsConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: GoogleSheetsConfig = {
      webhookUrl: tempWebhookUrl.trim(),
      autoSync: tempAutoSync,
      lastSyncedAt: new Date().toISOString(),
    };
    onUpdateSheetsConfig(updated);
    triggerToast('구글 스프레드시트 연동 설정이 저장되었습니다.');
  };

  // Test Supabase Connection
  const handleTestSupabase = async () => {
    if (!tempSupabaseUrl.trim() || !tempSupabaseKey.trim()) {
      setSupabaseTestResult({
        success: false,
        message: 'Project URL과 anon API key를 모두 입력한 후 테스트를 눌러주세요.',
      });
      return;
    }

    setIsTestingSupabase(true);
    setSupabaseTestResult(null);

    const res = await testSupabaseConnection(tempSupabaseUrl, tempSupabaseKey);
    setIsTestingSupabase(false);
    setSupabaseTestResult(res);

    if (res.success) {
      triggerToast('🎉 Supabase 실시간 클라우드 데이터베이스와 정상 연결되었습니다!');
    }
  };

  // Save Supabase Config
  const handleSaveSupabaseConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: SupabaseConfig = {
      url: tempSupabaseUrl.trim(),
      anonKey: tempSupabaseKey.trim(),
      autoSync: tempSupabaseAutoSync,
      realtimeEnabled: tempSupabaseRealtime,
      lastSyncedAt: new Date().toISOString(),
    };
    onUpdateSupabaseConfig(updated);
    triggerToast('⚡ Supabase 클라우드 실시간 동기화 설정이 저장되었습니다.');

    if (updated.url && updated.anonKey && onTriggerSyncNow) {
      setIsSyncingNow(true);
      await onTriggerSyncNow();
      setIsSyncingNow(false);
      triggerToast('✅ 모든 기기의 최신 출석 데이터가 즉시 동기화되었습니다!');
    }
  };

  // Copy SQL to clipboard
  const handleCopySql = () => {
    try {
      navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setIsSqlCopied(true);
      triggerToast('📋 Supabase 테이블 생성 SQL이 클립보드에 복사되었습니다.');
      setTimeout(() => setIsSqlCopied(false), 3000);
    } catch {
      triggerToast('직접 아래 SQL 코드를 선택하여 복사해주세요.');
    }
  };

  // Manual Trigger Sync
  const handleManualSyncNow = async () => {
    if (!onTriggerSyncNow) return;
    setIsSyncingNow(true);
    await onTriggerSyncNow();
    setIsSyncingNow(false);
    triggerToast('✅ Supabase 양방향 실시간 동기화가 완료되었습니다.');
  };

  // Change Admin Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassChangeError(null);
    setPassChangeSuccess(null);

    if (!currentPassInput.trim()) {
      setPassChangeError('현재 비밀번호를 입력해주세요. (초기 기본값: 1234)');
      return;
    }
    if (!newPassInput.trim()) {
      setPassChangeError('새로 사용할 비밀번호를 입력해주세요.');
      return;
    }
    if (newPassInput.trim() !== confirmPassInput.trim()) {
      setPassChangeError('새 비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    // Verify current
    const isCurrentValid = verifyAdminPassword(currentPassInput.trim());
    if (!isCurrentValid) {
      setPassChangeError('현재 비밀번호가 일치하지 않습니다.');
      return;
    }

    const nextPass = newPassInput.trim();
    saveAdminPassword(nextPass);
    setPassChangeSuccess('🎉 관리자 비밀번호가 성공적으로 변경되었습니다!');
    setCurrentPassInput('');
    setNewPassInput('');
    setConfirmPassInput('');
    triggerToast('🔑 관리자 비밀번호가 변경되었습니다.');
  };

  return (
    <div
      id="roster-settings-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="roster-settings-modal-dialog"
        className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-emerald-950 text-white p-4 sm:p-6 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 shadow-xs">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  <span>연수생 명단 및 연수 설정</span>
                </h2>
                <p className="text-xs text-stone-300 mt-0.5">
                  연수 주관자를 위한 수강생 명단 일괄 붙여넣기 및 수업 관리
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isAdminUnlocked ? (
                <button
                  type="button"
                  onClick={() => onToggleAdminLock?.(false)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  title="관리자 모드를 끄고 학생/참여자 보호 모드로 전환합니다"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">관리자 모드 켜짐</span>
                  <span className="text-[10px] bg-amber-500 text-stone-900 px-1 py-0.2 rounded font-extrabold">
                    잠금
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestUnlockAdmin?.()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  title="비밀번호를 입력하여 관리자 권한을 켭니다"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>관리자 모드 켜기</span>
                </button>
              )}

              <button
                id="close-roster-settings-btn"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
                title="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-stone-700/60 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('roster')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'roster'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>명단 일괄 붙여넣기·수정</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sessions')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'sessions'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>연수 개설 & 목록 ({sessions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('supabase')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'supabase'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-emerald-300" />
              <span>⚡ 슈파베이스 클라우드 실시간 동기화</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sheets')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'sheets'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>구글 시트 연동</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('password')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'password'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              <span>🔑 관리자 비밀번호 변경</span>
            </button>
          </div>
        </div>

        {/* Lock Alert Banner for security */}
        {!isAdminUnlocked && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 shrink-0">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>관리자 모드가 잠겨 있습니다.</strong> 연수생 명단 및 Supabase/클라우드 설정 수정은 관리자만 가능합니다.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onRequestUnlockAdmin?.()}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] rounded-lg transition-colors shrink-0 cursor-pointer shadow-2xs"
            >
              관리자 모드 켜기
            </button>
          </div>
        )}

        {/* Toast Alert Message */}
        {saveSuccessMessage && (
          <div className="bg-emerald-600 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 shadow-xs shrink-0 animate-in slide-in-from-top duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveSuccessMessage}</span>
            </div>
            <button
              onClick={() => setSaveSuccessMessage(null)}
              className="text-emerald-100 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: 명단 붙여넣기 및 수정 */}
          {activeTab === 'roster' && (
            <div className="space-y-5">
              {/* 1. Target Session Selector */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <label
                    htmlFor="modal-session-select"
                    className="text-xs sm:text-sm font-bold text-stone-900 flex items-center gap-1.5"
                  >
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>편집할 연수/수업 선택:</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingNewSession(true);
                      setActiveTab('sessions');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100/80 hover:bg-emerald-200/80 px-2.5 py-1 rounded-lg transition-colors shrink-0 self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>새 연수 개설하기</span>
                  </button>
                </div>

                <select
                  id="modal-session-select"
                  value={targetSessionId}
                  onChange={(e) => {
                    setTargetSessionId(e.target.value);
                    onSelectSession(e.target.value);
                  }}
                  className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-sm font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.participants.length}명 등록됨)
                    </option>
                  ))}
                </select>

                {/* Session Name & Date Quick Edit */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3 pt-3 border-t border-stone-200/80">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-stone-500 block mb-1">
                      연수/수업명 수정
                    </label>
                    <input
                      type="text"
                      value={sessionName}
                      onChange={(e) => setSessionName(e.target.value)}
                      placeholder="예: 2026 교원 에듀테크 역량강화 직무연수"
                      className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-xs text-stone-900 font-medium focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-stone-500 block mb-1">
                      연수 일자
                    </label>
                    <input
                      type="date"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-xs text-stone-900 font-medium focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Bulk Paste Textarea (Core Feature) */}
              <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                        📋
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-stone-900">
                        연수생 명단 일괄 붙여넣기
                      </h3>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">
                        {parsedCurrentNames.length}명 인식됨
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1">
                      엑셀, 한글, 스프레드시트, 메신저 등에서 복사한 명단을 그대로 붙여넣으세요.
                      (줄바꿈, 쉼표, 탭으로 자동 분리됩니다)
                    </p>
                  </div>

                  {/* Quick Helpers */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handlePasteFromClipboard}
                      className="inline-flex items-center gap-1 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 px-2.5 py-1.5 rounded-lg transition-colors"
                      title="클립보드 붙여넣기"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600" />
                      <span>클립보드</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLoadSampleRoster}
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 rounded-lg transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      <span>샘플 명단 채우기</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRosterRawText('')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-red-600 bg-stone-50 hover:bg-red-50 px-2 py-1.5 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>비우기</span>
                    </button>
                  </div>
                </div>

                {/* Big Textarea */}
                <div className="relative">
                  <textarea
                    id="bulk-roster-textarea"
                    value={rosterRawText}
                    onChange={(e) => setRosterRawText(e.target.value)}
                    rows={8}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-3.5 text-sm sm:text-base font-mono text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all leading-relaxed"
                    placeholder={`예시:\n김민서\n이준호\n박지연\n최성우\n정다은\n강동원\n윤서아\n한도현`}
                  />
                  <div className="absolute bottom-3 right-3 text-[11px] font-semibold bg-white/90 px-2 py-1 rounded-md border border-stone-200 text-stone-600 shadow-xs">
                    인식된 이름: <strong className="text-emerald-700">{parsedCurrentNames.length}명</strong>
                  </div>
                </div>

                {/* Single Name Add bar */}
                <form
                  onSubmit={handleAddSingleName}
                  className="flex items-center gap-2 pt-2 border-t border-stone-100"
                >
                  <input
                    type="text"
                    value={singleNameInput}
                    onChange={(e) => setSingleNameInput(e.target.value)}
                    placeholder="개별 이름 추가 (예: 홍길동)"
                    className="flex-1 bg-stone-50 border border-stone-300 rounded-lg px-3 py-1.5 text-xs text-stone-900 focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-stone-800 hover:bg-stone-900 text-white rounded-lg text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>추가</span>
                  </button>
                </form>
              </div>

              {/* 3. Realtime Parsed Chips Preview */}
              {parsedCurrentNames.length > 0 && (
                <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-700">
                      인식된 연수생 명단 미리보기 ({parsedCurrentNames.length}명)
                    </span>
                    <span className="text-[11px] text-stone-400">각 이름 옆 ✖ 클릭 시 삭제</span>
                  </div>

                  <div className="max-h-40 overflow-y-auto pr-1">
                    <div className="flex flex-wrap gap-1.5">
                      {parsedCurrentNames.map((name, idx) => (
                        <span
                          key={name + idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-xs font-medium text-stone-800 shadow-2xs group"
                        >
                          <span className="text-[10px] text-stone-400 font-mono">#{idx + 1}</span>
                          <span className="font-semibold">{name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveName(name)}
                            className="text-stone-400 hover:text-red-600 rounded p-0.5 ml-0.5"
                            title="이름 삭제"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: 연수 개설 및 전체 목록 관리 */}
          {activeTab === 'sessions' && (
            <div className="space-y-6">
              {/* Create New Session Card */}
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900">새 연수/수업 개설하기</h3>
                    <p className="text-xs text-stone-500">새로운 교육 과정과 수강생 명단을 함께 등록합니다.</p>
                  </div>
                </div>

                <form onSubmit={handleCreateNewSession} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-stone-700 block mb-1">
                        새 연수명 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newSessionName}
                        onChange={(e) => setNewSessionName(e.target.value)}
                        placeholder="예: 2026 디지털 새싹 AI 캠프 1기"
                        className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-stone-700 block mb-1">연수 일자</label>
                      <input
                        type="date"
                        value={newSessionDate}
                        onChange={(e) => setNewSessionDate(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1">
                      수강생 명단 붙여넣기 (줄바꿈 또는 쉼표 구분)
                    </label>
                    <textarea
                      value={newSessionRosterText}
                      onChange={(e) => setNewSessionRosterText(e.target.value)}
                      rows={4}
                      placeholder="김민서&#10;이준호&#10;박지연&#10;최성우"
                      className="w-full bg-white border border-stone-300 rounded-xl p-3 text-xs sm:text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                    />
                    <div className="text-[11px] text-stone-500 mt-1">
                      인식된 인원: <strong className="text-emerald-700">{parsedNewSessionNames.length}명</strong>
                      {parsedNewSessionNames.length === 0 && ' (비워둘 시 기본 8명 명단 자동 생성)'}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>새 연수 생성 및 이 연수로 시작하기</span>
                  </button>
                </form>
              </div>

              {/* Existing Sessions List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  현재 등록된 전체 연수 목록 ({sessions.length}개)
                </h4>

                <div className="space-y-2.5">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                        s.id === targetSessionId
                          ? 'bg-emerald-50/60 border-emerald-400 ring-1 ring-emerald-200'
                          : 'bg-white border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-stone-900">{s.name}</span>
                          {s.id === activeSession?.id && (
                            <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full">
                              현재 수업중
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          일자: {s.date} · 참여자: <strong className="text-stone-800">{s.participants.length}명</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTargetSessionId(s.id);
                            onSelectSession(s.id);
                            setActiveTab('roster');
                          }}
                          className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold transition-colors"
                        >
                          명단 수정
                        </button>
                        {s.id !== activeSession?.id && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSession(s.id);
                              triggerToast(`'${s.name}' 수업으로 전환되었습니다.`);
                            }}
                            className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold transition-colors"
                          >
                            수업 선택
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: 슈파베이스(Supabase) 실시간 클라우드 동기화 설정 */}
          {activeTab === 'supabase' && (
            <div className="space-y-5">
              {/* Info Banner */}
              <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-stone-900 rounded-2xl p-4 sm:p-5 text-white shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                    <Database className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                      <span>Supabase 실시간 클라우드 DB 연동</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/30 text-emerald-300 border border-emerald-400/30">
                        기기 간 자동 동기화
                      </span>
                    </h3>
                    <p className="text-xs text-stone-300 leading-relaxed">
                      선생님 PC, 학생들의 스마트폰, 강당 빔프로젝터 스크린 등 <strong>어느 기기에서 접속하더라도 최신 출석 및 감정 데이터가 실시간으로 양방향 자동 동기화</strong>됩니다.
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Card */}
              <form onSubmit={handleSaveSupabaseConfig} className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  {/* Project URL */}
                  <div>
                    <label className="text-xs font-bold text-stone-800 flex items-center justify-between gap-2 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <span>Supabase Project URL</span>
                        <span className="text-rose-500">*</span>
                      </span>
                      <a
                        href="https://supabase.com/dashboard"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-1"
                      >
                        <span>Supabase 대시보드</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </label>
                    <input
                      type="url"
                      required
                      value={tempSupabaseUrl}
                      onChange={(e) => setTempSupabaseUrl(e.target.value)}
                      placeholder="https://xyzabcdefg.supabase.co"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-stone-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-stone-500 mt-1">
                      * Supabase 프로젝트 대시보드 &gt; <strong>Project Settings</strong> &gt; <strong>API</strong> &gt; <strong>Project URL</strong>
                    </p>
                  </div>

                  {/* Anon Public Key */}
                  <div>
                    <label className="text-xs font-bold text-stone-800 flex items-center justify-between gap-2 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <span>Supabase anon (public) API Key</span>
                        <span className="text-rose-500">*</span>
                      </span>
                      <span className="text-[11px] text-stone-400 font-normal">
                        클라이언트 공개용 Anon Key
                      </span>
                    </label>
                    <input
                      type="text"
                      required
                      value={tempSupabaseKey}
                      onChange={(e) => setTempSupabaseKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-stone-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-stone-500 mt-1">
                      * Project Settings &gt; API &gt; <strong>Project API keys</strong> &gt; <strong>anon / public</strong> 키를 복사해 붙여넣으세요.
                    </p>
                  </div>
                </div>

                {/* Toggles */}
                <div className="pt-2 border-t border-stone-200/80 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      id="supabase-auto-sync-toggle"
                      checked={tempSupabaseAutoSync}
                      onChange={(e) => setTempSupabaseAutoSync(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="supabase-auto-sync-toggle" className="text-xs font-semibold text-stone-800 cursor-pointer select-none">
                      출석 제출 및 연수 명단 변경 시 Supabase 클라우드에 자동 동기화 (Auto Sync)
                    </label>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      id="supabase-realtime-toggle"
                      checked={tempSupabaseRealtime}
                      onChange={(e) => setTempSupabaseRealtime(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="supabase-realtime-toggle" className="text-xs font-semibold text-stone-800 cursor-pointer select-none">
                      실시간 웹소켓 구독 활성화 (학생이 제출하는 즉시 새로고침 없이 화면 자동 갱신)
                    </label>
                  </div>
                </div>

                {/* Test Feedback Notice */}
                {supabaseTestResult && (
                  <div
                    className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-start gap-2.5 ${
                      supabaseTestResult.success
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                        : 'bg-rose-50 text-rose-900 border border-rose-300'
                    }`}
                  >
                    {supabaseTestResult.success ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold">{supabaseTestResult.message}</p>
                      {!supabaseTestResult.success && (
                        <p className="text-xs text-rose-700">
                          하단 안내에 따라 Supabase SQL Editor에서 테이블 생성 SQL을 실행했는지 확인해주세요.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTestSupabase}
                      disabled={isTestingSupabase}
                      className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isTestingSupabase ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-stone-600" />
                      ) : (
                        <Database className="w-3.5 h-3.5 text-stone-600" />
                      )}
                      <span>{isTestingSupabase ? '연결 확인 중...' : '연결 테스트'}</span>
                    </button>

                    {onTriggerSyncNow && (
                      <button
                        type="button"
                        onClick={handleManualSyncNow}
                        disabled={isSyncingNow}
                        className="px-3.5 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncingNow ? 'animate-spin' : ''}`} />
                        <span>{isSyncingNow ? '동기화 중...' : '지금 즉시 전체 동기화'}</span>
                      </button>
                    )}

                    {tempSupabaseUrl && tempSupabaseKey && (
                      <button
                        type="button"
                        onClick={() => {
                          const base = window.location.origin + window.location.pathname;
                          const url = `${base}?supa_url=${encodeURIComponent(tempSupabaseUrl.trim())}&supa_key=${encodeURIComponent(tempSupabaseKey.trim())}`;
                          navigator.clipboard.writeText(url);
                          triggerToast('다른 브라우저(Edge 등)/기기에서 바로 열 수 있는 자동 연동 링크가 복사되었습니다!');
                        }}
                        className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        title="이 링크를 Edge 브라우저나 스마트폰에서 열면 설정 입력 없이 즉시 실시간 동기화됩니다"
                      >
                        <Copy className="w-3.5 h-3.5 text-emerald-600" />
                        <span>다른 브라우저(Edge)/기기 연동 링크 복사</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Supabase 설정 저장</span>
                  </button>
                </div>
              </form>

              {/* Supabase 1-Minute Quick Setup Guide */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs sm:text-sm font-bold text-stone-900">
                      Supabase 테이블 자동 생성 1분 가이드 (처음 1회만 실행)
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs active:scale-95"
                  >
                    {isSqlCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>SQL 복사 완료!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>원클릭 SQL 복사</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-1">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold inline-flex items-center justify-center text-[11px] mb-1">
                      1
                    </span>
                    <p className="font-bold text-stone-800">Supabase 가입 및 프로젝트 생성</p>
                    <p className="text-stone-500 text-[11px]">
                      supabase.com에 무료 가입 후 새 프로젝트를 만듭니다.
                    </p>
                  </div>

                  <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-1">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold inline-flex items-center justify-center text-[11px] mb-1">
                      2
                    </span>
                    <p className="font-bold text-stone-800">URL & anon key 입력</p>
                    <p className="text-stone-500 text-[11px]">
                      Project Settings &gt; API 메뉴에서 URL과 Key를 복사해 위에 넣습니다.
                    </p>
                  </div>

                  <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-1">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold inline-flex items-center justify-center text-[11px] mb-1">
                      3
                    </span>
                    <p className="font-bold text-stone-800">SQL Editor에서 붙여넣고 실행</p>
                    <p className="text-stone-500 text-[11px]">
                      우측 [원클릭 SQL 복사]를 누르고 Supabase의 SQL Editor에 붙여넣은 뒤 <strong>RUN</strong>을 클릭합니다.
                    </p>
                  </div>
                </div>

                {/* SQL Code Block preview */}
                <div className="relative rounded-xl overflow-hidden border border-stone-700">
                  <div className="bg-stone-900 px-3.5 py-1.5 text-[11px] font-mono text-stone-400 border-b border-stone-800 flex items-center justify-between">
                    <span>supabase_schema.sql</span>
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="text-emerald-400 hover:text-emerald-300 font-semibold"
                    >
                      {isSqlCopied ? '복사됨 ✓' : '코드 복사'}
                    </button>
                  </div>
                  <pre className="bg-stone-950 p-3 text-[11px] font-mono text-emerald-300/90 overflow-x-auto max-h-36 select-all">
                    {SUPABASE_SETUP_SQL}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: 구글 스프레드시트 설정 */}
          {activeTab === 'sheets' && (
            <form onSubmit={handleSaveSheetsConfig} className="space-y-4">
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm sm:text-base font-bold text-stone-900">
                    구글 스프레드시트 (GAS 웹앱 URL) 연동
                  </h3>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  참여자가 출석을 제출할 때마다 선생님의 구글 스프레드시트에 실시간으로 행을 자동 추가합니다.
                </p>

                <div className="space-y-2 pt-2">
                  <label className="text-xs font-bold text-stone-800 block">
                    Google Apps Script 웹 앱 배포 URL:
                  </label>
                  <input
                    type="url"
                    value={tempWebhookUrl}
                    onChange={(e) => setTempWebhookUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-stone-900 focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[11px] text-stone-400">
                    * 비워둘 경우 브라우저 로컬 스토리지에 안전하게 기록되며 나중에 CSV로 내보낼 수 있습니다.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="auto-sync-toggle"
                    checked={tempAutoSync}
                    onChange={(e) => setTempAutoSync(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                  <label htmlFor="auto-sync-toggle" className="text-xs font-medium text-stone-700 cursor-pointer">
                    출석 제출 즉시 구글 시트에 실시간 자동 동기화
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>구글 시트 연동 설정 저장</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 5: 관리자 비밀번호 변경 */}
          {activeTab === 'password' && (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-amber-600" />
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900">
                      관리자(선생님) 비밀번호 변경
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      학생 및 연수생들이 무단으로 명단이나 Supabase 설정을 변경하지 못하도록 보호합니다.
                    </p>
                  </div>
                </div>

                {passChangeSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{passChangeSuccess}</span>
                  </div>
                )}

                {passChangeError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{passChangeError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3.5 pt-1">
                  {/* Current Password */}
                  <div>
                    <label className="text-xs font-bold text-stone-800 block mb-1">
                      현재 비밀번호 (초기값: 1234)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassText ? 'text' : 'password'}
                        required
                        value={currentPassInput}
                        onChange={(e) => setCurrentPassInput(e.target.value)}
                        placeholder="현재 비밀번호 입력"
                        className="w-full bg-white border border-stone-300 rounded-xl pl-3.5 pr-11 py-2.5 text-xs sm:text-sm font-medium text-stone-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassText(!showPassText)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                      >
                        {showPassText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="text-xs font-bold text-stone-800 block mb-1">
                      새 비밀번호
                    </label>
                    <input
                      type={showPassText ? 'text' : 'password'}
                      required
                      value={newPassInput}
                      onChange={(e) => setNewPassInput(e.target.value)}
                      placeholder="새로 사용할 비밀번호 입력"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-stone-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className="text-xs font-bold text-stone-800 block mb-1">
                      새 비밀번호 확인
                    </label>
                    <input
                      type={showPassText ? 'text' : 'password'}
                      required
                      value={confirmPassInput}
                      onChange={(e) => setConfirmPassInput(e.target.value)}
                      placeholder="새 비밀번호 재입력"
                      className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-stone-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>비밀번호 변경 저장</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-stone-50 border-t border-stone-200 p-3.5 sm:p-4 shrink-0 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-xs text-stone-500 flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>수정사항은 브라우저에 안전하게 자동 저장됩니다.</span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-stone-600 hover:bg-stone-200/80 rounded-xl transition-colors"
            >
              닫기
            </button>

            {activeTab === 'roster' && (
              <button
                type="button"
                id="modal-save-roster-btn"
                onClick={handleSaveCurrentSession}
                className="px-5 py-2 text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>명단 저장 및 적용 ({parsedCurrentNames.length}명)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
