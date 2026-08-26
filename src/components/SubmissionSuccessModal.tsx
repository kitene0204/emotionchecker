import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Home,
  Presentation,
  Heart,
  Share2,
} from 'lucide-react';
import { AttendanceRecord, PhaseType } from '../types';

interface SubmissionSuccessModalProps {
  record: AttendanceRecord;
  beforeRecord?: AttendanceRecord | null;
  onGoHome: () => void;
  onViewScreen: () => void;
  sheetSynced: boolean;
  sheetMessage?: string;
}

export const SubmissionSuccessModal: React.FC<SubmissionSuccessModalProps> = ({
  record,
  beforeRecord,
  onGoHome,
  onViewScreen,
  sheetSynced,
  sheetMessage,
}) => {
  useEffect(() => {
    // Fire confetti effect
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899'],
      });
    } catch {
      // ignore
    }
  }, []);

  const isBefore = record.phase === 'before';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-100 text-center animate-in fade-in zoom-in duration-200">
        {/* Top Celebration Icon */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 shadow-inner ring-8 ring-emerald-50">
          <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
          {isBefore ? '수업 전 출석 기록 완료!' : '수업 후 소감 등록 완료!'}
        </h2>
        <p className="text-stone-600 text-sm mt-1.5 leading-relaxed">
          <strong className="text-stone-900">{record.participantName}</strong>님의 소중한 마음이 안전하게 기록되었습니다.
        </p>

        {/* Emotion Summary Card */}
        <div className="mt-6 bg-gradient-to-br from-stone-50 to-emerald-50/40 border border-stone-200 rounded-2xl p-5 text-left space-y-3">
          {/* If After and has Before: Show Transformation */}
          {!isBefore && beforeRecord ? (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider text-center">
                🌱 나의 오늘 감정 변화 (Before & After)
              </div>
              <div className="grid grid-cols-2 gap-2 text-center bg-white p-3 rounded-xl border border-stone-200">
                <div className="border-r border-stone-100 pr-2">
                  <div className="text-[11px] text-stone-400 font-medium">수업 시작 전</div>
                  <div className="text-base font-bold text-stone-700 mt-1">
                    {beforeRecord.emotionWord}
                  </div>
                  <div className="text-[10px] text-stone-400 truncate">{beforeRecord.categoryName.split('.')[1] || ''}</div>
                </div>
                <div className="pl-2">
                  <div className="text-[11px] text-blue-600 font-bold">수업 마친 후 🌟</div>
                  <div className="text-base font-bold text-emerald-600 mt-1">
                    {record.emotionWord}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-medium truncate">{record.categoryName.split('.')[1] || ''}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">선택한 감정 단어</span>
              <span className="px-3 py-1 bg-emerald-600 text-white font-bold text-sm rounded-full shadow-xs">
                {record.emotionWord}
              </span>
            </div>
          )}

          {record.comment && (
            <div className="pt-2 border-t border-stone-200/60">
              <div className="text-[11px] font-semibold text-stone-500 mb-1">
                {isBefore ? '남겨주신 기대 한 마디:' : '남겨주신 소감 한 마디:'}
              </div>
              <p className="text-xs sm:text-sm text-stone-800 italic bg-white p-2.5 rounded-lg border border-stone-100">
                "{record.comment}"
              </p>
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1">
            <span>{record.sessionName}</span>
            <span>{record.timeString}</span>
          </div>
        </div>

        {/* Google Sheets Sync Indicator */}
        {sheetSynced && (
          <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 py-1.5 px-3 rounded-lg border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>구글 스프레드시트(Responses)에 실시간 자동 동기화되었습니다.</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 space-y-2.5">
          <button
            id="success-home-btn"
            type="button"
            onClick={onGoHome}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>메인 출석 화면으로 돌아가기</span>
          </button>

          <button
            id="success-screen-btn"
            type="button"
            onClick={onViewScreen}
            className="w-full bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer"
          >
            <Presentation className="w-4 h-4 text-emerald-600" />
            <span>전체 참여자 실시간 감정 현황 보기</span>
          </button>
        </div>
      </div>
    </div>
  );
};
