import { EmotionCategory, EmotionCategoryKey, EmotionItem } from '../types';

export const EMOTION_CATEGORIES: Record<EmotionCategoryKey, EmotionCategory> = {
  positive: {
    id: 'positive',
    name: 'A. 긍정과 에너지',
    code: 'A',
    color: '#10B981', // emerald
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-500',
    iconName: 'Sparkles',
    description: '활기차고 긍정적인 기대와 에너지의 감정들',
  },
  calm: {
    id: 'calm',
    name: 'B. 차분과 평온',
    code: 'B',
    color: '#3B82F6', // blue
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-500',
    iconName: 'Waves',
    description: '안정되고 차분하게 가라앉은 생각과 태도',
  },
  fatigue: {
    id: 'fatigue',
    name: 'C. 피로와 긴장',
    code: 'C',
    color: '#F59E0B', // amber / rose
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-500',
    iconName: 'Coffee',
    description: '피로감, 긴장감, 혹은 약간의 부담과 막막함',
  },
};

export const DEFAULT_EMOTIONS: EmotionItem[] = [
  // A. 긍정과 에너지 (15개)
  { id: 'pos-1', categoryId: 'positive', word: '설레는', emoji: '✨' },
  { id: 'pos-2', categoryId: 'positive', word: '기대되는', emoji: '🤩' },
  { id: 'pos-3', categoryId: 'positive', word: '의욕적인', emoji: '🔥' },
  { id: 'pos-4', categoryId: 'positive', word: '즐거운', emoji: '😄' },
  { id: 'pos-5', categoryId: 'positive', word: '활기찬', emoji: '⚡' },
  { id: 'pos-6', categoryId: 'positive', word: '궁금한', emoji: '🧐' },
  { id: 'pos-7', categoryId: 'positive', word: '자신감 있는', emoji: '💪' },
  { id: 'pos-8', categoryId: 'positive', word: '상쾌한', emoji: '🌿' },
  { id: 'pos-9', categoryId: 'positive', word: '행복한', emoji: '🥰' },
  { id: 'pos-10', categoryId: 'positive', word: '뿌듯한', emoji: '🌻' },
  { id: 'pos-11', categoryId: 'positive', word: '반가운', emoji: '👋' },
  { id: 'pos-12', categoryId: 'positive', word: '열정적인', emoji: '🚀' },
  { id: 'pos-13', categoryId: 'positive', word: '감사한', emoji: '🙏' },
  { id: 'pos-14', categoryId: 'positive', word: '편안한', emoji: '🛋️' },
  { id: 'pos-15', categoryId: 'positive', word: '집중되는', emoji: '🎯' },

  // B. 차분과 평온 (15개)
  { id: 'calm-1', categoryId: 'calm', word: '평온한', emoji: '🍃' },
  { id: 'calm-2', categoryId: 'calm', word: '담담한', emoji: '🍵' },
  { id: 'calm-3', categoryId: 'calm', word: '진지한', emoji: '👔' },
  { id: 'calm-4', categoryId: 'calm', word: '여유로운', emoji: '☕' },
  { id: 'calm-5', categoryId: 'calm', word: '무난한', emoji: '👌' },
  { id: 'calm-6', categoryId: 'calm', word: '조용한', emoji: '🤫' },
  { id: 'calm-7', categoryId: 'calm', word: '생각에 잠긴', emoji: '💭' },
  { id: 'calm-8', categoryId: 'calm', word: '차분한', emoji: '🌊' },
  { id: 'calm-9', categoryId: 'calm', word: '안정된', emoji: '⚓' },
  { id: 'calm-10', categoryId: 'calm', word: '그저 그런', emoji: '😐' },
  { id: 'calm-11', categoryId: 'calm', word: '수용적인', emoji: '🤝' },
  { id: 'calm-12', categoryId: 'calm', word: '신중한', emoji: '🧭' },
  { id: 'calm-13', categoryId: 'calm', word: '담백한', emoji: '🥣' },
  { id: 'calm-14', categoryId: 'calm', word: '평범한', emoji: '🌤️' },
  { id: 'calm-15', categoryId: 'calm', word: '멍한', emoji: '😶' },

  // C. 피로와 긴장 (15개)
  { id: 'fat-1', categoryId: 'fatigue', word: '피곤한', emoji: '🥱' },
  { id: 'fat-2', categoryId: 'fatigue', word: '졸린', emoji: '💤' },
  { id: 'fat-3', categoryId: 'fatigue', word: '긴장되는', emoji: '💓' },
  { id: 'fat-4', categoryId: 'fatigue', word: '걱정되는', emoji: '😟' },
  { id: 'fat-5', categoryId: 'fatigue', word: '막막한', emoji: '🌫️' },
  { id: 'fat-6', categoryId: 'fatigue', word: '어색한', emoji: '😅' },
  { id: 'fat-7', categoryId: 'fatigue', word: '부담스러운', emoji: '🎒' },
  { id: 'fat-8', categoryId: 'fatigue', word: '지친', emoji: '🔋' },
  { id: 'fat-9', categoryId: 'fatigue', word: '예민한', emoji: '⚡' },
  { id: 'fat-10', categoryId: 'fatigue', word: '혼란스러운', emoji: '🌀' },
  { id: 'fat-11', categoryId: 'fatigue', word: '서툰', emoji: '🌱' },
  { id: 'fat-12', categoryId: 'fatigue', word: '쉬고 싶은', emoji: '🛌' },
  { id: 'fat-13', categoryId: 'fatigue', word: '불안한', emoji: '😰' },
  { id: 'fat-14', categoryId: 'fatigue', word: '힘든', emoji: '😫' },
  { id: 'fat-15', categoryId: 'fatigue', word: '조심스러운', emoji: '👀' },
];

export const QUICK_EXPECTATIONS = [
  '실무에 바로 쓸 수 있는 팁을 얻어가고 싶어요.',
  '다른 참여자들과 활발하게 소통하고 싶습니다.',
  '새로운 도구의 기본 개념을 확실히 정리하고 싶어요.',
  '어려운 내용 없이 차근차근 따라갈 수 있으면 좋겠습니다.',
  '궁금했던 질문들을 시원하게 해결하고 싶어요.',
];

export const QUICK_AFTER_FEEDBACK = [
  '막막했던 부분이 명쾌하게 정리되어 큰 도움이 되었습니다.',
  '수업 전에는 피곤했는데 유익한 내용 덕분에 에너지를 얻었습니다!',
  '직접 실습해보니 자신감이 생겼습니다.',
  '선생님의 친절한 설명 덕분에 끝까지 재미있게 참여했습니다.',
  '내일 당장 현장에서 적용해보고 싶어요.',
];
