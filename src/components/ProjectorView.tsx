import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Maximize2,
  Minimize2,
  Sparkles,
  Sun,
  Award,
  Users,
  RefreshCw,
  X,
  MessageSquare,
  ArrowRight,
  TrendingUp,
  Check,
} from 'lucide-react';
import { AttendanceRecord, EmotionCategoryKey, PhaseType, SessionInfo } from '../types';
import { EMOTION_CATEGORIES } from '../constants/emotions';
import { getPublicShareOrigin } from './ShareQrModal';

interface ProjectorViewProps {
  session: SessionInfo;
  records: AttendanceRecord[];
  onClose: () => void;
  syncStatus?: 'idle' | 'syncing' | 'completed' | 'error';
  syncMessage?: string;
  onTriggerSyncNow?: () => void;
}

export const ProjectorView: React.FC<ProjectorViewProps> = ({
  session,
  records,
  onClose,
  syncStatus = 'idle',
  syncMessage = '',
  onTriggerSyncNow,
}) => {
  const isSyncing = syncStatus === 'syncing';
  const isCompleted = syncStatus === 'completed';
  const [activeTab, setActiveTab] = useState<'before' | 'after' | 'compare'>('before');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // App URL for QR Code with session query param (ensures public URL without Google login prompt)
  const qrUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = getPublicShareOrigin();
    return `${base}?session=${encodeURIComponent(session.id)}`;
  }, [session.id]);

  const sessionRecords = useMemo(() => {
    return records.filter((r) => r.sessionId === session.id);
  }, [records, session.id]);

  const beforeRecords = useMemo(
    () => sessionRecords.filter((r) => r.phase === 'before'),
    [sessionRecords]
  );
  const afterRecords = useMemo(
    () => sessionRecords.filter((r) => r.phase === 'after'),
    [sessionRecords]
  );

  // Calculate distributions
  const calcDistribution = (recs: AttendanceRecord[]) => {
    const total = Math.max(recs.length, 1);
    const pos = recs.filter((r) => r.categoryKey === 'positive').length;
    const calm = recs.filter((r) => r.categoryKey === 'calm').length;
    const fat = recs.filter((r) => r.categoryKey === 'fatigue').length;
    return {
      total: recs.length,
      positive: { count: pos, pct: Math.round((pos / total) * 100) },
      calm: { count: calm, pct: Math.round((calm / total) * 100) },
      fatigue: { count: fat, pct: Math.round((fat / total) * 100) },
    };
  };

  const beforeStats = useMemo(() => calcDistribution(beforeRecords), [beforeRecords]);
  const afterStats = useMemo(() => calcDistribution(afterRecords), [afterRecords]);

  // Aggregate word clouds
  const currentViewRecords = activeTab === 'after' ? afterRecords : beforeRecords;
  const wordFrequencies = useMemo(() => {
    const map: Record<string, { count: number; categoryKey: EmotionCategoryKey; names: string[] }> =
      {};
    currentViewRecords.forEach((r) => {
      if (!map[r.emotionWord]) {
        map[r.emotionWord] = { count: 0, categoryKey: r.categoryKey, names: [] };
      }
      map[r.emotionWord].count += 1;
      map[r.emotionWord].names.push(r.participantName);
    });
    return Object.entries(map)
      .map(([word, data]) => ({ word, ...data }))
      .sort((a, b) => b.count - a.count);
  }, [currentViewRecords]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-white flex flex-col justify-between p-4 sm:p-8 select-none">
      {/* Top Header Bar */}
      <header className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b border-stone-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-stone-950 flex items-center justify-center font-black text-xl shadow-md">
            M
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-900/80 text-emerald-300 font-semibold border border-emerald-700/50">
                LIVE 대형 스크린
              </span>
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-stone-100 truncate max-w-xl">
                {session.name}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-stone-400">
              스마트폰 카메라로 QR 코드를 스캔하여 오늘의 마음을 기록하세요.
            </p>
          </div>
        </div>

        {/* View Switcher Controls */}
        <div className="flex items-center gap-2 bg-stone-900 border border-stone-800 p-1.5 rounded-2xl">
          <button
            id="proj-tab-before"
            onClick={() => setActiveTab('before')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'before'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-300" />
            <span>수업 전 기분 ({beforeRecords.length}명)</span>
          </button>

          <button
            id="proj-tab-after"
            onClick={() => setActiveTab('after')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'after'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4 text-blue-300" />
            <span>수업 후 소감 ({afterRecords.length}명)</span>
          </button>

          <button
            id="proj-tab-compare"
            onClick={() => setActiveTab('compare')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'compare'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-purple-300" />
            <span>비포&애프터 비교</span>
          </button>

          {/* Manual Sync Button */}
          {onTriggerSyncNow && (
            <button
              id="proj-sync-btn"
              onClick={onTriggerSyncNow}
              disabled={isSyncing}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border shrink-0 ${
                isSyncing
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700 ring-2 ring-emerald-500/50 animate-pulse'
                  : isCompleted
                  ? 'bg-emerald-900 text-emerald-200 border-emerald-600'
                  : 'bg-stone-800 hover:bg-stone-700 text-stone-300 border-stone-700'
              }`}
              title="클라우드 실시간 동기화"
            >
              {isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
              ) : isCompleted ? (
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              )}
              <span className="whitespace-nowrap">
                {isSyncing ? '동기화중...' : isCompleted ? '동기화 완료' : '동기화'}
              </span>
            </button>
          )}

          <div className="w-px h-6 bg-stone-800 mx-1" />

          {/* Fullscreen & Exit */}
          <button
            onClick={toggleFullscreen}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
            title="전체화면"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            id="proj-close-btn"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-red-400 hover:bg-stone-800 rounded-lg transition-colors"
            title="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Screen Content Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-6 flex-1 items-stretch">
        {/* Left Column: QR Code & Live Attendance Counter (4 cols) */}
        <div className="lg:col-span-4 bg-stone-900/90 border border-stone-800/80 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-between text-center shadow-xl">
          <div className="w-full">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>실시간 모바일 접속 QR</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              스마트폰으로 스캔하세요
            </h2>
            <p className="text-stone-400 text-xs mt-1">
              카메라를 비추면 출석부 링크로 바로 연결됩니다
            </p>
          </div>

          {/* QR Code Canvas */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-2xl my-4">
            <QRCodeSVG
              value={qrUrl || window.location.href}
              size={200}
              level="M"
              includeMargin={false}
            />
          </div>

          {/* Live Attendance Stats */}
          <div className="w-full grid grid-cols-2 gap-3 bg-stone-950/80 border border-stone-800 p-4 rounded-2xl">
            <div>
              <div className="text-[11px] text-stone-400 font-medium">수업 전 출석</div>
              <div className="text-2xl font-black text-emerald-400 mt-0.5">
                {beforeRecords.length}
                <span className="text-xs font-normal text-stone-500"> / {session.participants.length}명</span>
              </div>
            </div>
            <div className="border-l border-stone-800 pl-3">
              <div className="text-[11px] text-stone-400 font-medium">수업 후 소감</div>
              <div className="text-2xl font-black text-blue-400 mt-0.5">
                {afterRecords.length}
                <span className="text-xs font-normal text-stone-500"> / {session.participants.length}명</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Mood Visualization (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {activeTab !== 'compare' ? (
            <>
              {/* Category Bar Indicator */}
              <div className="bg-stone-900/90 border border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xl">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-stone-300 uppercase tracking-wider">
                    {activeTab === 'before' ? '🌅 수업 전 감정 분포 현황' : '🌟 수업 후 감정 분포 현황'}
                  </span>
                  <span className="text-xs text-stone-400">
                    총 {currentViewRecords.length}개 응답 집계
                  </span>
                </div>

                {/* 3-Part Stacked Bar */}
                {(() => {
                  const stats = activeTab === 'before' ? beforeStats : afterStats;
                  return (
                    <div className="space-y-3">
                      <div className="w-full h-5 rounded-full overflow-hidden flex bg-stone-800">
                        <div
                          style={{ width: `${stats.positive.pct}%` }}
                          className="bg-emerald-500 h-full transition-all duration-500"
                          title={`긍정/에너지 ${stats.positive.pct}%`}
                        />
                        <div
                          style={{ width: `${stats.calm.pct}%` }}
                          className="bg-blue-500 h-full transition-all duration-500"
                          title={`차분/평온 ${stats.calm.pct}%`}
                        />
                        <div
                          style={{ width: `${stats.fatigue.pct}%` }}
                          className="bg-amber-500 h-full transition-all duration-500"
                          title={`피로/긴장 ${stats.fatigue.pct}%`}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-emerald-950/40 border border-emerald-800/40 p-2.5 rounded-xl">
                          <span className="text-emerald-400 font-bold block text-sm sm:text-base">
                            {stats.positive.pct}%
                          </span>
                          <span className="text-stone-300 text-[11px]">A. 긍정과 에너지 ({stats.positive.count}명)</span>
                        </div>
                        <div className="bg-blue-950/40 border border-blue-800/40 p-2.5 rounded-xl">
                          <span className="text-blue-400 font-bold block text-sm sm:text-base">
                            {stats.calm.pct}%
                          </span>
                          <span className="text-stone-300 text-[11px]">B. 차분과 평온 ({stats.calm.count}명)</span>
                        </div>
                        <div className="bg-amber-950/40 border border-amber-800/40 p-2.5 rounded-xl">
                          <span className="text-amber-400 font-bold block text-sm sm:text-base">
                            {stats.fatigue.pct}%
                          </span>
                          <span className="text-stone-300 text-[11px]">C. 피로와 긴장 ({stats.fatigue.count}명)</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Dynamic Emotion Cloud */}
              <div className="bg-stone-900/90 border border-stone-800 rounded-3xl p-6 flex-1 flex flex-col justify-between shadow-xl">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm sm:text-base font-bold text-stone-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>참여자들의 실시간 마음 단어 구름 (Word Cloud)</span>
                    </h3>
                  </div>

                  {wordFrequencies.length === 0 ? (
                    <div className="py-16 text-center text-stone-500">
                      아직 제출된 응답이 없습니다. QR코드를 스캔하여 첫 번째 마음을 기록해 보세요!
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2.5 items-center justify-center py-4">
                      {wordFrequencies.map((item, idx) => {
                        const isTop = idx < 3;
                        let colorClass = 'bg-stone-800 border-stone-700 text-stone-200';
                        if (item.categoryKey === 'positive') {
                          colorClass = isTop
                            ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-950 scale-110 font-bold'
                            : 'bg-emerald-950/80 text-emerald-200 border-emerald-800';
                        } else if (item.categoryKey === 'calm') {
                          colorClass = isTop
                            ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-950 scale-110 font-bold'
                            : 'bg-blue-950/80 text-blue-200 border-blue-800';
                        } else {
                          colorClass = isTop
                            ? 'bg-amber-600 text-white border-amber-400 shadow-lg shadow-amber-950 scale-110 font-bold'
                            : 'bg-amber-950/80 text-amber-200 border-amber-800';
                        }

                        return (
                          <div
                            key={item.word}
                            className={`px-4 py-2 rounded-2xl border text-sm sm:text-base transition-all duration-300 flex items-center gap-1.5 ${colorClass}`}
                          >
                            <span>{item.word}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-black/30 font-semibold">
                              {item.count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Comments Carousel / Ticker */}
                <div className="mt-4 pt-4 border-t border-stone-800">
                  <div className="text-xs font-semibold text-stone-400 mb-2 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-stone-400" />
                    <span>실시간 {activeTab === 'before' ? '기대 한 마디' : '수업 소감'}:</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                    {currentViewRecords
                      .filter((r) => r.comment)
                      .slice(0, 6)
                      .map((rec) => (
                        <div
                          key={rec.id}
                          className="bg-stone-950/60 border border-stone-800 p-2.5 rounded-xl text-xs flex flex-col justify-between"
                        >
                          <p className="text-stone-200 italic truncate">"{rec.comment}"</p>
                          <div className="flex items-center justify-between text-[10px] text-stone-500 mt-1">
                            <span className="text-emerald-400 font-medium">{rec.participantName}</span>
                            <span>{rec.emotionWord} · {rec.timeString}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Compare Tab: Before vs After Comparison side by side */
            <div className="bg-stone-900/90 border border-stone-800 rounded-3xl p-6 sm:p-8 flex-1 flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base sm:text-lg font-bold text-stone-100 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                    <span>연수 전/후 감정 변화 비교 (Shift Analysis)</span>
                  </h3>
                  <span className="text-xs px-3 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-800">
                    전/후 종합 비교
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Before summary */}
                  <div className="bg-stone-950 border border-stone-800 p-5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-amber-300">🌅 수업 시작 전 (Before)</span>
                      <span className="text-xs text-stone-400">{beforeRecords.length}명 참여</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-stone-400">긍정과 에너지:</span>
                        <span className="font-bold text-emerald-400">{beforeStats.positive.pct}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-400">차분과 평온:</span>
                        <span className="font-bold text-blue-400">{beforeStats.calm.pct}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-400">피로와 긴장:</span>
                        <span className="font-bold text-amber-400">{beforeStats.fatigue.pct}%</span>
                      </div>
                    </div>
                  </div>

                  {/* After summary */}
                  <div className="bg-stone-950 border border-stone-800 p-5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-emerald-300">🌟 수업 마친 후 (After)</span>
                      <span className="text-xs text-stone-400">{afterRecords.length}명 참여</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-stone-400">긍정과 에너지:</span>
                        <span className="font-bold text-emerald-400">
                          {afterStats.positive.pct}%{' '}
                          <span className="text-xs font-semibold text-emerald-500">
                            ({afterStats.positive.pct - beforeStats.positive.pct >= 0 ? '+' : ''}
                            {afterStats.positive.pct - beforeStats.positive.pct}%p)
                          </span>
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-400">차분과 평온:</span>
                        <span className="font-bold text-blue-400">{afterStats.calm.pct}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-400">피로와 긴장:</span>
                        <span className="font-bold text-amber-400">
                          {afterStats.fatigue.pct}%{' '}
                          <span className="text-xs font-semibold text-emerald-500">
                            ({afterStats.fatigue.pct - beforeStats.fatigue.pct}%p)
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 to-blue-950/60 border border-emerald-800/40 text-center">
                <div className="text-xs text-emerald-400 font-semibold mb-1">🎉 교육 효과 핵심 분석</div>
                <p className="text-sm text-stone-200 leading-relaxed font-medium">
                  수업 전 대비 긍정 에너지가{' '}
                  <strong className="text-emerald-400 text-base">
                    +{Math.max(0, afterStats.positive.pct - beforeStats.positive.pct)}%p
                  </strong>{' '}
                  상승하였으며, 피로 및 긴장도는{' '}
                  <strong className="text-blue-400 text-base">
                    {Math.max(0, beforeStats.fatigue.pct - afterStats.fatigue.pct)}%p
                  </strong>{' '}
                  감소하여 매우 높은 몰입도와 성취감을 보였습니다.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Footer bar */}
      <footer className="pt-3 border-t border-stone-800/80 flex items-center justify-between text-xs text-stone-500">
        <div>마음 출석부 · Google Sheets / Apps Script 연동 지원</div>
        <div className="flex items-center gap-2">
          <span>새로고침 주기: 실시간 반응</span>
        </div>
      </footer>
    </div>
  );
};
