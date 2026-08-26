import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  QrCode,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Download,
  Smartphone,
  Sparkles,
  Users,
  Presentation,
  Zap,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { SessionInfo, SupabaseConfig } from '../types';

export function getPublicShareOrigin(): string {
  if (typeof window === 'undefined') return '';
  let origin = window.location.origin;
  // If in Google AI Studio development sandbox, change ais-dev- to public ais-pre- so no Google account login is requested
  if (origin.includes('ais-dev-')) {
    origin = origin.replace('ais-dev-', 'ais-pre-');
  }
  return origin + window.location.pathname;
}

interface ShareQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSession: SessionInfo | null;
  onOpenProjector?: () => void;
  supabaseConfig?: SupabaseConfig;
}

export const ShareQrModal: React.FC<ShareQrModalProps> = ({
  isOpen,
  onClose,
  activeSession,
  onOpenProjector,
  supabaseConfig,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedInstruction, setCopiedInstruction] = useState(false);
  const [includeCloudSync, setIncludeCloudSync] = useState(true);
  const qrRef = useRef<HTMLDivElement>(null);

  const hasCloudConfig = Boolean(supabaseConfig?.url && supabaseConfig?.anonKey);

  // Compute shareable public URL (converting dev URL to public URL so no Google login is required)
  const publicOrigin = getPublicShareOrigin();

  let shareUrl = publicOrigin;
  const params = new URLSearchParams();
  if (activeSession) {
    params.set('session', activeSession.id);
  }
  if (hasCloudConfig && includeCloudSync && supabaseConfig) {
    params.set('supa_url', supabaseConfig.url);
    params.set('supa_key', supabaseConfig.anonKey);
  }

  const paramString = params.toString();
  if (paramString) {
    shareUrl = `${publicOrigin}?${paramString}`;
  }

  // Handle ESC key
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

  // Copy link to clipboard
  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert('링크 복사에 실패했습니다. 주소를 직접 복사해주세요: ' + shareUrl);
    }
  };

  // Copy invitation text
  const handleCopyInstruction = async () => {
    const sessionTitle = activeSession ? activeSession.name : '마음 출석부 연수';
    const text = `[마음 출석부 참여 안내]\n안녕하세요! 오늘 "${sessionTitle}" 수업/연수의 마음 출석부에 참여해주세요.\n\n👉 참여 링크: ${shareUrl}\n(스마트폰 또는 PC로 접속 후 본인 이름을 선택하여 기분을 남겨주세요!)`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedInstruction(true);
      setTimeout(() => setCopiedInstruction(false), 2500);
    } catch {
      alert('안내문 복사에 실패했습니다.');
    }
  };

  // Web Share API support
  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `마음 출석부 - ${activeSession?.name || '수업 참여'}`,
          text: `[마음 출석부] ${activeSession?.name || '수업'}에 참여하여 오늘의 마음 상태를 남겨주세요!`,
          url: shareUrl,
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      handleCopyLink();
    }
  };

  // Download QR Code as PNG
  const handleDownloadQR = () => {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 600;
      canvas.height = 600;
      if (ctx) {
        // Draw white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Draw centered QR
        ctx.drawImage(img, 50, 50, 500, 500);

        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `마음출석부_QR_${activeSession?.name || '수업'}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div
      id="share-qr-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="share-qr-modal-dialog"
        className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-stone-900 text-white p-4 sm:p-6 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-white shrink-0 shadow-xs">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
                <span>접속 링크 공유 및 QR코드</span>
              </h2>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                학생 및 연수생들이 스마트폰으로 즉시 접속할 수 있습니다.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white flex items-center justify-center transition-colors shrink-0"
            title="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Active Session Info Pill */}
          {activeSession && (
            <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <div className="text-[11px] text-emerald-700 font-semibold">현재 선택된 연수/수업</div>
                  <div className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                    {activeSession.name}
                  </div>
                </div>
              </div>
              <span className="text-[11px] bg-emerald-200/80 text-emerald-900 font-bold px-2 py-0.5 rounded-full shrink-0">
                {activeSession.participants.length}명 등록
              </span>
            </div>
          )}

          {/* QR Code Center Display */}
          <div className="flex flex-col items-center justify-center bg-stone-50 border border-stone-200 rounded-2xl p-5 sm:p-6 text-center space-y-3.5">
            <div
              ref={qrRef}
              className="bg-white p-4 rounded-2xl shadow-md border border-stone-200/80 inline-block hover:scale-102 transition-transform cursor-pointer group"
              onClick={handleDownloadQR}
              title="클릭하여 QR코드 이미지 다운로드"
            >
              <QRCodeSVG
                value={shareUrl}
                size={210}
                level="H"
                includeMargin={false}
                imageSettings={{
                  src: '',
                  x: undefined,
                  y: undefined,
                  height: 24,
                  width: 24,
                  excavate: true,
                }}
              />
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-1 rounded-full">
                <Smartphone className="w-3.5 h-3.5" />
                <span>스마트폰 카메라로 비추면 바로 열립니다</span>
              </div>
              <p className="text-[11px] text-stone-400">
                QR코드를 클릭하거나 아래 버튼으로 PNG 파일로 저장할 수 있습니다.
              </p>
            </div>

            {/* QR Download & Screen Mode Button Group */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadQR}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 font-bold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>QR 이미지 저장 (.png)</span>
              </button>

              {onOpenProjector && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProjector();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer"
                >
                  <Presentation className="w-3.5 h-3.5 text-teal-300" />
                  <span>빔프로젝터 스크린 모드로 띄우기</span>
                </button>
              )}
            </div>
          </div>

          {/* Link Sharing Box */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>연수생 접속 URL 링크:</span>
              </span>
              <span className="text-[11px] text-stone-400 font-normal">카카오톡·메신저 공유</span>
            </label>

            <div className="flex items-center gap-2">
              <div className="flex-1 bg-stone-100 border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono text-stone-700 truncate select-all">
                {shareUrl}
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-900 hover:bg-stone-800 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    <span>복사 완료!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>링크 복사</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Share Invitation Text Box */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>연수생 초대 안내 멘트 복사</span>
              </span>

              <button
                type="button"
                onClick={handleCopyInstruction}
                className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                  copiedInstruction
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-200/80 hover:bg-stone-300 text-stone-800'
                }`}
              >
                {copiedInstruction ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>안내문 복사됨!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>안내문 통째로 복사</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-stone-600 font-mono bg-white p-2.5 rounded-xl border border-stone-200/70 leading-relaxed">
              [마음 출석부 참여 안내] 오늘 "{activeSession?.name || '수업'}" 마음 출석부에 참여해주세요!
              접속 후 본인의 이름을 선택하여 기분을 남겨주시면 됩니다.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-stone-50 border-t border-stone-200 p-3.5 sm:p-4 shrink-0 flex items-center justify-between gap-3">
          <div className="text-[11px] text-stone-500">
            * 모든 기기(아이폰, 갤럭시, 태블릿, PC)에서 즉시 열립니다.
          </div>

          <div className="flex items-center gap-2">
            {'share' in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="px-3.5 py-2 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>스마트폰 공유</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-xl transition-colors cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
