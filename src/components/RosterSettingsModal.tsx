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
} from 'lucide-react';
import { GoogleSheetsConfig, SessionInfo } from '../types';

interface RosterSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: SessionInfo[];
  activeSession: SessionInfo | null;
  onSelectSession: (sessionId: string) => void;
  onUpdateSessions: (sessions: SessionInfo[]) => void;
  sheetsConfig: GoogleSheetsConfig;
  onUpdateSheetsConfig: (config: GoogleSheetsConfig) => void;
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
}) => {
  const [activeTab, setActiveTab] = useState<'roster' | 'sessions' | 'sheets'>('roster');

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

    const updatedSessions = sessions.map((s) => {
      if (s.id === currentEditingSession.id) {
        return {
          ...s,
          name: sessionName.trim(),
          date: sessionDate || s.date,
          description: sessionDescription.trim(),
          participants: updatedParticipants,
        };
      }
      return s;
    });

    onUpdateSessions(updatedSessions);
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
    const newSessionObj: SessionInfo = {
      id: newId,
      name: newSessionName.trim(),
      date: newSessionDate || new Date().toISOString().split('T')[0],
      description: '새로 개설된 연수 과정',
      createdAt: new Date().toISOString(),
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

            <button
              id="close-roster-settings-btn"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
              title="닫기"
            >
              <X className="w-5 h-5" />
            </button>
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
              onClick={() => setActiveTab('sheets')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'sheets'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>구글 시트 연동 설정</span>
            </button>
          </div>
        </div>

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

          {/* TAB 3: 구글 스프레드시트 설정 */}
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
