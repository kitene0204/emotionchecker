import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Send,
  Award,
  Sparkles,
  Waves,
  Coffee,
  HelpCircle,
  Lightbulb,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { EMOTION_CATEGORIES, QUICK_AFTER_FEEDBACK } from '../constants/emotions';
import { AttendanceRecord, EmotionCategoryKey, EmotionItem, SessionInfo } from '../types';

interface AfterFormProps {
  session: SessionInfo;
  participantName: string;
  beforeRecord?: AttendanceRecord | null;
  existingRecord?: AttendanceRecord | null;
  emotions: EmotionItem[];
  onBack: () => void;
  onSubmit: (data: {
    categoryKey: EmotionCategoryKey;
    categoryName: string;
    emotionWord: string;
    comment: string;
  }) => Promise<void>;
}

export const AfterForm: React.FC<AfterFormProps> = ({
  session,
  participantName,
  beforeRecord,
  existingRecord,
  emotions,
  onBack,
  onSubmit,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<EmotionCategoryKey>(
    existingRecord?.categoryKey || 'positive'
  );
  const [selectedWord, setSelectedWord] = useState<string>(existingRecord?.emotionWord || '');
  const [comment, setComment] = useState<string>(existingRecord?.comment || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const currentCategoryEmotions = emotions.filter((e) => e.categoryId === selectedCategory);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWord) {
      setErrorMsg('수업을 마친 지금의 감정 단어를 하나 선택해 주세요.');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const categoryDef = EMOTION_CATEGORIES[selectedCategory];
      await onSubmit({
        categoryKey: selectedCategory,
        categoryName: categoryDef.name,
        emotionWord: selectedWord,
        comment: comment.trim(),
      });
    } catch (err: any) {
      setErrorMsg(err?.message || '저장 중 오류가 발생했습니다. 다시 시도해 주세요.');
      setIsSubmitting(false);
    }
  };

  const handleSelectQuickPrompt = (prompt: string) => {
    setComment(prompt);
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      {/* Back Button */}
      <button
        id="after-back-btn"
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-stone-600 hover:text-stone-900 mb-4 sm:mb-6 bg-stone-100 hover:bg-stone-200/80 px-3 py-2 rounded-xl transition-colors whitespace-nowrap active:scale-95"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span>메인 선택 화면으로</span>
      </button>

      {/* Header Card */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-2xl text-white p-4 sm:p-7 mb-5 sm:mb-6 shadow-md">
        <div className="flex items-center gap-1.5 text-blue-100 text-xs sm:text-sm font-bold uppercase tracking-wider mb-1.5 whitespace-nowrap">
          <Award className="w-4 h-4 text-amber-300 shrink-0" />
          <span>[Step 2] 수업 후 소감 & 감정 변화 체크</span>
        </div>
        <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
          수고 많으셨습니다, <span className="text-blue-200 underline decoration-blue-400 underline-offset-4">{participantName}</span>님!
        </h1>
        <p className="text-blue-100 text-xs sm:text-sm mt-1 leading-relaxed">
          오늘 <span className="font-bold text-white">[{session.name}]</span>을(를) 마친 지금, 어떤 감정과 배움이 남으셨나요?
        </p>
      </div>

      {/* Before Match Comparison Preview if exists */}
      {beforeRecord && (
        <div className="bg-gradient-to-r from-stone-50 to-blue-50/50 border border-stone-200 rounded-2xl p-3.5 sm:p-5 mb-5 sm:mb-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
            </div>
            <div>
              <div className="text-[11px] sm:text-xs font-semibold text-stone-500 whitespace-nowrap">나의 수업 전 시작 기분</div>
              <div className="text-xs sm:text-sm font-bold text-stone-900 flex items-center gap-1.5 sm:gap-2 mt-0.5 flex-wrap">
                <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-md border border-amber-200 whitespace-nowrap">
                  {beforeRecord.emotionWord}
                </span>
                {beforeRecord.comment && (
                  <span className="text-[11px] sm:text-xs text-stone-600 font-normal italic truncate max-w-xs sm:max-w-md">
                    "{beforeRecord.comment}"
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-white px-2.5 py-1.5 rounded-lg border border-blue-200 self-start sm:self-auto whitespace-nowrap shadow-xs">
            <span>변화 추적 중</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        {/* Category Tabs */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2 whitespace-nowrap">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0">
                1
              </span>
              <span>수업 후 감정 카테고리 선택</span>
            </h2>
            <span className="text-[11px] sm:text-xs text-stone-500 whitespace-nowrap">탭하여 단어 확인</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* A. 긍정과 에너지 */}
            <button
              id="after-cat-tab-positive"
              type="button"
              onClick={() => setSelectedCategory('positive')}
              className={`p-3 rounded-xl border text-left transition-all active:scale-98 min-h-[50px] ${
                selectedCategory === 'positive'
                  ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 text-emerald-950 font-bold shadow-xs'
                  : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold whitespace-nowrap">A. 긍정과 에너지</div>
                  <div className="text-[11px] text-stone-500 font-normal whitespace-nowrap">뿌듯, 행복, 자신감 등</div>
                </div>
              </div>
            </button>

            {/* B. 차분과 평온 */}
            <button
              id="after-cat-tab-calm"
              type="button"
              onClick={() => setSelectedCategory('calm')}
              className={`p-3 rounded-xl border text-left transition-all active:scale-98 min-h-[50px] ${
                selectedCategory === 'calm'
                  ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-200 text-blue-950 font-bold shadow-xs'
                  : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Waves className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold whitespace-nowrap">B. 차분과 평온</div>
                  <div className="text-[11px] text-stone-500 font-normal whitespace-nowrap">평온, 안정, 수용적 등</div>
                </div>
              </div>
            </button>

            {/* C. 피로와 긴장 */}
            <button
              id="after-cat-tab-fatigue"
              type="button"
              onClick={() => setSelectedCategory('fatigue')}
              className={`p-3 rounded-xl border text-left transition-all active:scale-98 min-h-[50px] ${
                selectedCategory === 'fatigue'
                  ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200 text-amber-950 font-bold shadow-xs'
                  : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Coffee className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold whitespace-nowrap">C. 피로와 긴장</div>
                  <div className="text-[11px] text-stone-500 font-normal whitespace-nowrap">피곤, 지침, 아쉬움 등</div>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Emotion Word Chips Grid */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-3 gap-2">
            <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2 whitespace-nowrap">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0">
                2
              </span>
              <span>
                수업 후 감정 단어 1개 선택 <span className="text-red-500">*</span>
              </span>
            </h2>
            {selectedWord && (
              <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-300 whitespace-nowrap shrink-0">
                선택됨: {selectedWord}
              </span>
            )}
          </div>

          <p className="text-xs text-stone-500 mb-3">
            {EMOTION_CATEGORIES[selectedCategory].description} (총 {currentCategoryEmotions.length}개 단어)
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {currentCategoryEmotions.map((emotion) => {
              const isSelected = selectedWord === emotion.word;
              return (
                <button
                  key={emotion.id}
                  id={`after-emotion-chip-${emotion.word}`}
                  type="button"
                  onClick={() => setSelectedWord(emotion.word)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-medium transition-all min-h-[44px] active:scale-95 ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs ring-2 ring-blue-200 font-bold'
                      : 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-blue-50/60 hover:border-blue-200'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate whitespace-nowrap">
                    <span className="shrink-0">{emotion.emoji || '💬'}</span>
                    <span className="truncate whitespace-nowrap">{emotion.word}</span>
                  </span>
                  {isSelected && <Check className="w-4 h-4 shrink-0 text-white ml-1" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reflection / Takeaway Input */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0">
              3
            </span>
            <h2 className="text-sm sm:text-base font-bold text-stone-900 whitespace-nowrap">
              오늘 수업 소감 및 남는 한 마디 (한 줄)
            </h2>
          </div>

          <p className="text-xs text-stone-500 mb-2.5">
            오늘 배운 점, 깨달은 점, 감사와 피드백을 한 줄로 적어주세요.
          </p>

          <div className="relative">
            <input
              id="after-comment-input"
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="예: 막막했던 AI 실습이 명쾌하게 풀려서 큰 자신감을 얻어갑니다!"
              maxLength={200}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-3 text-stone-900 placeholder-stone-400 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 whitespace-nowrap">
              {comment.length}/200
            </span>
          </div>

          {/* Quick Suggestions */}
          <div className="mt-3">
            <div className="flex items-center gap-1 text-xs text-stone-500 mb-1.5 font-medium whitespace-nowrap">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>자주 쓰는 소감 멘트 (탭하여 자동 입력):</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_AFTER_FEEDBACK.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectQuickPrompt(prompt)}
                  className="text-xs bg-stone-100 hover:bg-blue-100 hover:text-blue-900 text-stone-700 px-2.5 py-1.5 rounded-lg border border-stone-200 transition-colors text-left whitespace-nowrap shrink-0 active:scale-95"
                >
                  "{prompt}"
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm px-4 py-3 rounded-xl flex items-center gap-2">
            <HelpCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="pt-2">
          <button
            id="after-submit-btn"
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 sm:py-4 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-base sm:text-lg disabled:opacity-50 cursor-pointer active:scale-98 whitespace-nowrap"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                <span className="whitespace-nowrap">소감 기록 저장 중...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">수업 후 감정 & 소감 제출하기</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
