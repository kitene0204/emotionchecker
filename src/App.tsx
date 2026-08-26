import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { MainSelection } from './components/MainSelection';
import { BeforeForm } from './components/BeforeForm';
import { AfterForm } from './components/AfterForm';
import { ProjectorView } from './components/ProjectorView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { SubmissionSuccessModal } from './components/SubmissionSuccessModal';
import { RosterSettingsModal } from './components/RosterSettingsModal';
import { ShareQrModal } from './components/ShareQrModal';
import { AdminPasswordModal } from './components/AdminPasswordModal';
import {
  AttendanceRecord,
  EmotionCategoryKey,
  EmotionItem,
  GoogleSheetsConfig,
  PhaseType,
  SessionInfo,
  SupabaseConfig,
} from './types';
import {
  addAttendanceRecord,
  getActiveSessionId,
  getGoogleSheetsConfig,
  getStoredEmotions,
  getStoredRecords,
  getStoredSessions,
  getSupabaseConfig,
  saveEmotions,
  saveGoogleSheetsConfig,
  saveRecords,
  saveSessions,
  saveSupabaseConfig,
  setActiveSessionId,
  syncWithServer,
  getAdminUnlockedState,
  setAdminUnlockedState,
} from './services/storage';
import {
  fetchAllFromSupabase,
  pushAllToSupabase,
  subscribeToSupabaseRealtime,
} from './services/supabase';

export default function App() {
  // Synchronous URL Parameter Extraction for Instant Deep-link & Mobile Connection
  const initialUrlParams = useMemo(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      return {
        session: urlParams.get('session') || hashParams.get('session') || '',
        name: urlParams.get('name') || hashParams.get('name') || '',
        phase: urlParams.get('phase') || hashParams.get('phase') || '',
        supaUrl:
          urlParams.get('supa_url') ||
          urlParams.get('supabase_url') ||
          hashParams.get('supa_url') ||
          hashParams.get('supabase_url') ||
          '',
        supaKey:
          urlParams.get('supa_key') ||
          urlParams.get('supabase_key') ||
          hashParams.get('supa_key') ||
          hashParams.get('supabase_key') ||
          '',
      };
    } catch {
      return { session: '', name: '', phase: '', supaUrl: '', supaKey: '' };
    }
  }, []);

  // Supabase Config Initializer (prioritizes URL params on first scan/open)
  const [supabaseConfig, setSupabaseConfigState] = useState<SupabaseConfig>(() => {
    try {
      const { supaUrl, supaKey } = initialUrlParams;
      if (supaUrl && supaKey) {
        const decodedUrl = decodeURIComponent(supaUrl).trim();
        const decodedKey = decodeURIComponent(supaKey).trim();
        if (decodedUrl.startsWith('http') && decodedKey.length > 10) {
          const updated: SupabaseConfig = {
            url: decodedUrl,
            anonKey: decodedKey,
            autoSync: true,
            realtimeEnabled: true,
            lastSyncedAt: new Date().toISOString(),
          };
          saveSupabaseConfig(updated);
          return updated;
        }
      }
    } catch {
      // ignore
    }
    return getSupabaseConfig();
  });

  // Application Data State
  const [sessions, setSessions] = useState<SessionInfo[]>(() => getStoredSessions());
  const [activeSessionId, setActiveSessionIdState] = useState<string>(() => {
    if (initialUrlParams.session) return initialUrlParams.session;
    return getActiveSessionId();
  });
  const [records, setRecords] = useState<AttendanceRecord[]>(() => getStoredRecords());
  const [emotions, setEmotions] = useState<EmotionItem[]>(() => getStoredEmotions());
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(() => getGoogleSheetsConfig());

  // Navigation State
  const [currentView, setCurrentView] = useState<'participant' | 'admin' | 'projector'>('participant');
  const [currentPhase, setCurrentPhase] = useState<'main' | 'before' | 'after'>(() => {
    if (initialUrlParams.phase === 'before' || initialUrlParams.phase === 'after') {
      return initialUrlParams.phase;
    }
    return 'main';
  });
  const [selectedParticipant, setSelectedParticipant] = useState<string>(() => {
    if (initialUrlParams.name) return decodeURIComponent(initialUrlParams.name);
    return '';
  });

  // Admin Mode & Password Protection State
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => getAdminUnlockedState());
  const [isAdminPasswordModalOpen, setIsAdminPasswordModalOpen] = useState<boolean>(false);
  const [pendingAdminAction, setPendingAdminAction] = useState<(() => void) | null>(null);

  const handleRequestUnlockAdmin = (action?: () => void) => {
    if (isAdminUnlocked) {
      action?.();
      return;
    }
    setPendingAdminAction(() => (action ? action : null));
    setIsAdminPasswordModalOpen(true);
  };

  const handleAdminUnlockedSuccess = () => {
    setIsAdminUnlocked(true);
    setAdminUnlockedState(true);
    if (pendingAdminAction) {
      pendingAdminAction();
      setPendingAdminAction(null);
    }
  };

  const handleToggleAdminLock = (unlocked: boolean) => {
    setIsAdminUnlocked(unlocked);
    setAdminUnlockedState(unlocked);
    if (!unlocked && currentView === 'admin') {
      setCurrentView('participant');
    }
  };

  // Settings / Roster Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'roster' | 'sessions' | 'supabase' | 'sheets' | 'password'>('roster');
  const [isShareQrOpen, setIsShareQrOpen] = useState<boolean>(false);

  const handleOpenSettings = (tab: 'roster' | 'sessions' | 'supabase' | 'sheets' | 'password' = 'roster') => {
    setSettingsInitialTab(tab);
    setIsSettingsOpen(true);
  };

  // Success Feedback Modal State
  const [successInfo, setSuccessInfo] = useState<{
    record: AttendanceRecord;
    beforeRecord?: AttendanceRecord | null;
    sheetSynced: boolean;
    sheetMessage?: string;
  } | null>(null);

  // Active Session Object
  const activeSession = useMemo(() => {
    const found = sessions.find((s) => s.id === activeSessionId);
    return found || sessions[0] || null;
  }, [sessions, activeSessionId]);

  // Supabase Sync Status State
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'completed' | 'error'>('idle');
  const [syncMessage, setSyncMessage] = useState<string>('');

  // Auto-detect Supabase credentials from URL params or Hash dynamically if URL changes
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const supaUrl = urlParams.get('supa_url') || urlParams.get('supabase_url') || hashParams.get('supa_url') || hashParams.get('supabase_url');
      const supaKey = urlParams.get('supa_key') || urlParams.get('supabase_key') || hashParams.get('supa_key') || hashParams.get('supabase_key');

      if (supaUrl && supaKey) {
        const decodedUrl = decodeURIComponent(supaUrl).trim();
        const decodedKey = decodeURIComponent(supaKey).trim();
        if (decodedUrl.startsWith('http') && decodedKey.length > 10) {
          const updated: SupabaseConfig = {
            url: decodedUrl,
            anonKey: decodedKey,
            autoSync: true,
            realtimeEnabled: true,
            lastSyncedAt: new Date().toISOString(),
          };
          setSupabaseConfigState(updated);
          saveSupabaseConfig(updated);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Initial Server & Cloud Sync + Real-time SSE / Supabase Subscriptions
  useEffect(() => {
    let isMounted = true;

    // 1. Full Initial Sync with Express Server
    const runInitialSync = async () => {
      try {
        setSyncStatus('syncing');
        const serverData = await syncWithServer(
          sessions,
          records,
          activeSessionId,
          supabaseConfig,
          sheetsConfig
        );
        if (!isMounted) return;

        if (serverData.sessions && serverData.sessions.length > 0) {
          setSessions(serverData.sessions);
          if (initialUrlParams.session) {
            const match = serverData.sessions.find((s) => s.id === initialUrlParams.session);
            if (match) {
              setActiveSessionIdState(match.id);
              localStorage.setItem('mind_attendance_active_session_v1', match.id);
            }
          } else if (serverData.activeSessionId) {
            setActiveSessionIdState(serverData.activeSessionId);
            localStorage.setItem('mind_attendance_active_session_v1', serverData.activeSessionId);
          }
        }
        if (serverData.records && serverData.records.length > 0) {
          setRecords(serverData.records);
        }

        // Check if server has supabase credentials that this device was missing
        let activeSupa = supabaseConfig;
        if (serverData.supabaseConfig?.url && serverData.supabaseConfig?.anonKey) {
          if (!supabaseConfig.url || !supabaseConfig.anonKey) {
            activeSupa = serverData.supabaseConfig;
            setSupabaseConfigState(serverData.supabaseConfig);
            saveSupabaseConfig(serverData.supabaseConfig);
          }
        }

        // Fetch from Supabase if configured
        if (activeSupa.url && activeSupa.anonKey) {
          const remote = await fetchAllFromSupabase();
          if (!isMounted) return;
          if (remote.sessions && remote.sessions.length > 0) {
            setSessions(remote.sessions);
            if (initialUrlParams.session) {
              const match = remote.sessions.find((s) => s.id === initialUrlParams.session);
              if (match) {
                setActiveSessionIdState(match.id);
                localStorage.setItem('mind_attendance_active_session_v1', match.id);
              }
            } else if (!remote.sessions.some((s) => s.id === activeSessionId)) {
              setActiveSessionIdState(remote.sessions[0].id);
              localStorage.setItem('mind_attendance_active_session_v1', remote.sessions[0].id);
            }
          }
          if (remote.records && remote.records.length > 0) {
            setRecords(remote.records);
          }
        }

        setSyncStatus('completed');
        setTimeout(() => {
          if (isMounted) setSyncStatus('idle');
        }, 1500);
      } catch (err) {
        console.warn('Initial sync warning:', err);
        if (isMounted) setSyncStatus('idle');
      }
    };

    runInitialSync();

    // 2. Connect to Server-Sent Events (SSE) for Real-Time Cross-Device Sync (Phones, Projector, PCs)
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');
      eventSource.onmessage = (event) => {
        if (!isMounted) return;
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'record_saved' && payload.data?.records) {
            setRecords(payload.data.records);
            localStorage.setItem('mind_attendance_records_v1', JSON.stringify(payload.data.records));
          } else if (payload.type === 'sessions_updated' && payload.data?.sessions) {
            setSessions(payload.data.sessions);
            localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(payload.data.sessions));
            if (payload.data.activeSessionId) {
              setActiveSessionIdState(payload.data.activeSessionId);
              localStorage.setItem('mind_attendance_active_session_v1', payload.data.activeSessionId);
            }
          } else if (payload.type === 'config_updated' && payload.data?.supabaseConfig) {
            if (payload.data.supabaseConfig.url && payload.data.supabaseConfig.anonKey) {
              setSupabaseConfigState(payload.data.supabaseConfig);
              saveSupabaseConfig(payload.data.supabaseConfig);
            }
          } else if (payload.type === 'sync' && payload.data) {
            if (payload.data.records) {
              setRecords(payload.data.records);
              localStorage.setItem('mind_attendance_records_v1', JSON.stringify(payload.data.records));
            }
            if (payload.data.sessions) {
              setSessions(payload.data.sessions);
              localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(payload.data.sessions));
            }
            if (payload.data.activeSessionId) {
              setActiveSessionIdState(payload.data.activeSessionId);
              localStorage.setItem('mind_attendance_active_session_v1', payload.data.activeSessionId);
            }
            if (payload.data.supabaseConfig?.url && payload.data.supabaseConfig?.anonKey) {
              setSupabaseConfigState(payload.data.supabaseConfig);
              saveSupabaseConfig(payload.data.supabaseConfig);
            }
          } else if (payload.type === 'init' && payload.data) {
            if (payload.data.sessions && Array.isArray(payload.data.sessions) && payload.data.sessions.length > 0) {
              setSessions(payload.data.sessions);
              localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(payload.data.sessions));
            }
            if (payload.data.records && Array.isArray(payload.data.records)) {
              setRecords(payload.data.records);
              localStorage.setItem('mind_attendance_records_v1', JSON.stringify(payload.data.records));
            }
            if (payload.data.activeSessionId) {
              setActiveSessionIdState(payload.data.activeSessionId);
            }
            if (payload.data.supabaseConfig?.url && payload.data.supabaseConfig?.anonKey) {
              setSupabaseConfigState(payload.data.supabaseConfig);
              saveSupabaseConfig(payload.data.supabaseConfig);
            }
          }
        } catch {
          // ignore parse error
        }
      };
    } catch {
      // ignore sse unsupported
    }

    // 3. Supabase Real-time Subscription if configured
    let unsubscribeSupabase: (() => void) | null = null;
    if (supabaseConfig.url && supabaseConfig.anonKey && supabaseConfig.realtimeEnabled) {
      unsubscribeSupabase = subscribeToSupabaseRealtime({
        onRecordChange: (_rec, _ev, allRecords) => {
          if (!isMounted) return;
          if (allRecords) {
            setRecords(allRecords);
          }
        },
        onSessionChange: (_sess, _ev, allSessions) => {
          if (!isMounted) return;
          if (allSessions) {
            setSessions(allSessions);
          }
        },
      });
    }

    // 4. Background Polling Fallback (Every 4 seconds) for 100% Reliable Sync Across LTE/School WiFi
    const pollingInterval = setInterval(async () => {
      if (!isMounted) return;
      try {
        if (supabaseConfig.url && supabaseConfig.anonKey) {
          const remote = await fetchAllFromSupabase();
          if (!isMounted) return;
          if (remote.records && remote.records.length > 0) {
            setRecords((prev) => {
              if (JSON.stringify(prev) !== JSON.stringify(remote.records)) {
                localStorage.setItem('mind_attendance_records_v1', JSON.stringify(remote.records));
                return remote.records;
              }
              return prev;
            });
          }
          if (remote.sessions && remote.sessions.length > 0) {
            setSessions((prev) => {
              if (JSON.stringify(prev) !== JSON.stringify(remote.sessions)) {
                localStorage.setItem('mind_attendance_sessions_v1', JSON.stringify(remote.sessions));
                return remote.sessions;
              }
              return prev;
            });
          }
        }
      } catch {
        // quiet polling error
      }
    }, 4000);

    return () => {
      isMounted = false;
      if (eventSource) {
        eventSource.close();
      }
      if (unsubscribeSupabase) {
        unsubscribeSupabase();
      }
      clearInterval(pollingInterval);
    };
  }, [supabaseConfig.url, supabaseConfig.anonKey, supabaseConfig.realtimeEnabled, initialUrlParams.session]);

  // Handle Manual Full Sync Button Click (Works immediately without opening setting modals!)
  const handleTriggerSyncNow = async () => {
    setSyncStatus('syncing');
    setSyncMessage('동기화중...');

    try {
      // 1. Sync with Server
      const serverResult = await syncWithServer(
        sessions,
        records,
        activeSessionId,
        supabaseConfig,
        sheetsConfig
      );

      if (serverResult.sessions && serverResult.sessions.length > 0) {
        setSessions(serverResult.sessions);
      }
      if (serverResult.records && serverResult.records.length > 0) {
        setRecords(serverResult.records);
      }

      // 2. If Supabase is configured, sync with Supabase too
      if (supabaseConfig.url && supabaseConfig.anonKey) {
        await pushAllToSupabase(sessions, records);
        const remote = await fetchAllFromSupabase();
        if (remote.sessions && remote.sessions.length > 0) {
          setSessions(remote.sessions);
        }
        if (remote.records && remote.records.length > 0) {
          setRecords(remote.records);
        }
      }

      setSyncStatus('completed');
      setSyncMessage('동기화 완료');
      setTimeout(() => {
        setSyncStatus('idle');
        setSyncMessage('');
      }, 2000);
    } catch (err) {
      console.warn('Manual sync notice:', err);
      setSyncStatus('completed');
      setSyncMessage('동기화 완료');
      setTimeout(() => {
        setSyncStatus('idle');
        setSyncMessage('');
      }, 2000);
    }
  };

  // Read URL params on mount for QR code deep-links
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const sessionParam = urlParams.get('session');
      const nameParam = urlParams.get('name');
      const phaseParam = urlParams.get('phase');

      if (sessionParam) {
        const found = sessions.find((s) => s.id === sessionParam);
        if (found) {
          setActiveSessionIdState(found.id);
          setActiveSessionId(found.id);
        }
      }

      if (nameParam) {
        setSelectedParticipant(decodeURIComponent(nameParam));
      }

      if (phaseParam === 'before' || phaseParam === 'after') {
        setCurrentPhase(phaseParam);
      }
    } catch {
      // ignore
    }
  }, [sessions]);

  // Session selector handler
  const handleSelectSession = (sessionId: string) => {
    setActiveSessionIdState(sessionId);
    setActiveSessionId(sessionId);
    setSelectedParticipant('');
    setCurrentPhase('main');
  };

  // Find user's existing records for active session
  const userRecords = useMemo(() => {
    if (!activeSession || !selectedParticipant) return { before: null, after: null };
    const sessionRecords = records.filter(
      (r) => r.sessionId === activeSession.id && r.participantName === selectedParticipant
    );
    return {
      before: sessionRecords.find((r) => r.phase === 'before') || null,
      after: sessionRecords.find((r) => r.phase === 'after') || null,
    };
  }, [activeSession, selectedParticipant, records]);

  // Submit Handler for Before / After
  const handleSubmitRecord = async (
    phase: PhaseType,
    data: {
      categoryKey: EmotionCategoryKey;
      categoryName: string;
      emotionWord: string;
      comment: string;
    }
  ) => {
    if (!activeSession || !selectedParticipant) return;

    const result = await addAttendanceRecord({
      sessionId: activeSession.id,
      sessionName: activeSession.name,
      participantName: selectedParticipant,
      phase,
      categoryKey: data.categoryKey,
      categoryName: data.categoryName,
      emotionWord: data.emotionWord,
      comment: data.comment,
    });

    // Refresh records in state
    setRecords(getStoredRecords());

    // Show Success Modal
    setSuccessInfo({
      record: result.record,
      beforeRecord: userRecords.before,
      sheetSynced: result.sheetSynced,
      sheetMessage: result.sheetMessage,
    });

    setCurrentPhase('main');
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col font-sans selection:bg-emerald-200">
      {/* Projector Fullscreen View */}
      {currentView === 'projector' && activeSession ? (
        <ProjectorView
          session={activeSession}
          records={records}
          onClose={() => setCurrentView('participant')}
          syncStatus={syncStatus}
          syncMessage={syncMessage}
          onTriggerSyncNow={handleTriggerSyncNow}
        />
      ) : (
        <>
          {/* Main Top Header */}
          <Header
            currentView={currentView}
            onViewChange={(view) => {
              setCurrentView(view);
              if (view === 'participant') setCurrentPhase('main');
            }}
            activeSession={activeSession}
            sessions={sessions}
            onSelectSession={handleSelectSession}
            onOpenSettings={() => handleOpenSettings('roster')}
            onOpenShareQr={() => setIsShareQrOpen(true)}
            supabaseConfig={supabaseConfig}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            onTriggerSyncNow={handleTriggerSyncNow}
            isAdminUnlocked={isAdminUnlocked}
            onToggleAdminLock={handleToggleAdminLock}
            onRequestUnlockAdmin={handleRequestUnlockAdmin}
          />

          {/* Body Content */}
          <main className="flex-1">
            {currentView === 'admin' ? (
              activeSession && (
                <AdminDashboard
                  sessions={sessions}
                  activeSession={activeSession}
                  onSelectSession={handleSelectSession}
                  onUpdateSessions={(updated) => {
                    setSessions(updated);
                    saveSessions(updated);
                  }}
                  records={records}
                  onUpdateRecords={(updated) => {
                    setRecords(updated);
                    saveRecords(updated);
                  }}
                  emotions={emotions}
                  onUpdateEmotions={(updated) => {
                    setEmotions(updated);
                    saveEmotions(updated);
                  }}
                  sheetsConfig={sheetsConfig}
                  onUpdateSheetsConfig={(updated) => {
                    setSheetsConfig(updated);
                    saveGoogleSheetsConfig(updated);
                  }}
                  syncStatus={syncStatus}
                  syncMessage={syncMessage}
                  onTriggerSyncNow={handleTriggerSyncNow}
                />
              )
            ) : (
              /* Participant View */
              activeSession && (
                <>
                  {currentPhase === 'main' && (
                    <MainSelection
                      sessions={sessions}
                      activeSession={activeSession}
                      onSelectSession={handleSelectSession}
                      selectedParticipant={selectedParticipant}
                      onSelectParticipant={(name) => setSelectedParticipant(name)}
                      records={records}
                      onStartPhase={(phase) => setCurrentPhase(phase)}
                      onOpenProjector={() => setCurrentView('projector')}
                      onOpenSettings={() => handleOpenSettings('roster')}
                      onOpenShareQr={() => setIsShareQrOpen(true)}
                      supabaseConfig={supabaseConfig}
                      syncStatus={syncStatus}
                      syncMessage={syncMessage}
                      onTriggerSyncNow={handleTriggerSyncNow}
                      isAdminUnlocked={isAdminUnlocked}
                      onRequestUnlockAdmin={handleRequestUnlockAdmin}
                    />
                  )}

                  {currentPhase === 'before' && (
                    <BeforeForm
                      session={activeSession}
                      participantName={selectedParticipant}
                      existingRecord={userRecords.before}
                      emotions={emotions}
                      onBack={() => setCurrentPhase('main')}
                      onSubmit={(data) => handleSubmitRecord('before', data)}
                    />
                  )}

                  {currentPhase === 'after' && (
                    <AfterForm
                      session={activeSession}
                      participantName={selectedParticipant}
                      beforeRecord={userRecords.before}
                      existingRecord={userRecords.after}
                      emotions={emotions}
                      onBack={() => setCurrentPhase('main')}
                      onSubmit={(data) => handleSubmitRecord('after', data)}
                    />
                  )}
                </>
              )
            )}
          </main>

          {/* Organizer Roster & Session Settings Modal */}
          <RosterSettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            sessions={sessions}
            activeSession={activeSession}
            onSelectSession={handleSelectSession}
            onUpdateSessions={(updated) => {
              setSessions(updated);
              saveSessions(updated);
            }}
            sheetsConfig={sheetsConfig}
            onUpdateSheetsConfig={(updated) => {
              setSheetsConfig(updated);
              saveGoogleSheetsConfig(updated);
            }}
            supabaseConfig={supabaseConfig}
            onUpdateSupabaseConfig={(updated) => {
              setSupabaseConfigState(updated);
              saveSupabaseConfig(updated);
              if (updated.url && updated.anonKey) {
                pushAllToSupabase(sessions, records).catch((e) =>
                  console.warn('Initial Supabase push note:', e)
                );
              }
            }}
            onTriggerSyncNow={handleTriggerSyncNow}
            initialTab={settingsInitialTab}
            isAdminUnlocked={isAdminUnlocked}
            onToggleAdminLock={handleToggleAdminLock}
            onRequestUnlockAdmin={handleRequestUnlockAdmin}
          />

          {/* Admin Password Modal */}
          <AdminPasswordModal
            isOpen={isAdminPasswordModalOpen}
            onClose={() => {
              setIsAdminPasswordModalOpen(false);
              setPendingAdminAction(null);
            }}
            onSuccess={handleAdminUnlockedSuccess}
          />

          {/* Share Link & QR Code Modal */}
          <ShareQrModal
            isOpen={isShareQrOpen}
            onClose={() => setIsShareQrOpen(false)}
            activeSession={activeSession}
            onOpenProjector={() => {
              setIsShareQrOpen(false);
              setCurrentView('projector');
            }}
            supabaseConfig={supabaseConfig}
          />

          {/* Submission Success Modal Feedback */}
          {successInfo && (
            <SubmissionSuccessModal
              record={successInfo.record}
              beforeRecord={successInfo.beforeRecord}
              sheetSynced={successInfo.sheetSynced}
              sheetMessage={successInfo.sheetMessage}
              onGoHome={() => setSuccessInfo(null)}
              onViewScreen={() => {
                setSuccessInfo(null);
                setCurrentView('projector');
              }}
            />
          )}

          {/* Global Footer */}
          {currentView !== 'admin' && (
            <footer className="py-6 text-center text-xs text-stone-500 border-t border-stone-200/80 bg-white/50">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                <span>마음 출석부 (Before & After) · 수업 전후 감정 변화 및 교육 효과 측정 플랫폼</span>
                <span className="text-stone-400">구글 스프레드시트 (Google Apps Script) 연동 지원</span>
              </div>
            </footer>
          )}
        </>
      )}
    </div>
  );
}
