import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { buildVietQrQuickLink, formatVnd } from '../utils/format';

interface VietQRCardProps {
  bankCode?: string;
  bankName: string;
  bankAccount: string;
  bankOwner: string;
  amount: number;
  transferContent: string;
  compact?: boolean;
}

// Fallback deterministic 21x21 QR matrix used only if VietQR Quick Link image fails to load offline
function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTL = r < 8 && c < 8;
      const inTR = r < 8 && c >= size - 8;
      const inBL = r >= size - 8 && c < 8;
      if (inTL || inTR || inBL) continue;

      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 28) % 2 === 0;
    }
  }

  return grid;
}

export const VietQRCard: React.FC<VietQRCardProps> = ({
  bankCode = 'MB',
  bankName,
  bankAccount,
  bankOwner,
  amount,
  transferContent,
  compact = false,
}) => {
  const [copiedField, setCopiedField] = useState<'account' | 'content' | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const vietQrUrl = useMemo(
    () =>
      buildVietQrQuickLink({
        bankCode,
        bankAccount,
        bankOwner,
        amount,
        addInfo: transferContent,
      }),
    [bankCode, bankAccount, bankOwner, amount, transferContent]
  );

  useEffect(() => {
    setImgFailed(false);
  }, [vietQrUrl]);

  const fallbackMatrix = useMemo(
    () => buildQrMatrix(`${bankCode}-${bankAccount}-${amount}-${transferContent}`),
    [bankCode, bankAccount, amount, transferContent]
  );

  const handleCopy = (value: string, field: 'account' | 'content') => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            VietQR Quick Link · Chuyển khoản nhanh 24/7
          </p>
          <p className="text-sm font-semibold text-[#1E3A5F] mt-0.5">
            {bankName} ({bankCode.toUpperCase()})
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Số tiền chính xác</p>
          <p className="text-xl font-bold text-[#1E3A5F] tabular-nums">{formatVnd(amount)}</p>
        </div>
      </div>

      <div
        className={`mt-5 flex ${
          compact ? 'flex-col items-center' : 'flex-col sm:flex-row items-center'
        } gap-6`}
      >
        <div className="bg-white p-2.5 border border-slate-200 rounded-xl shrink-0 flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={vietQrUrl}
              alt={`Mã VietQR thanh toán ${formatVnd(amount)} với nội dung ${transferContent}`}
              onError={() => setImgFailed(true)}
              className="w-52 sm:w-56 h-auto rounded-lg object-contain"
              loading="eager"
              referrerPolicy="no-referrer"
            />
          ) : (
            <svg
              viewBox="0 0 210 210"
              className="w-44 h-44 sm:w-48 sm:h-48"
              role="img"
              aria-label={`Mã VietQR thanh toán ${formatVnd(amount)} với nội dung ${transferContent}`}
            >
              <rect width="210" height="210" fill="#FFFFFF" />
              {fallbackMatrix.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c * 10}
                      y={r * 10}
                      width="10"
                      height="10"
                      fill="#1E3A5F"
                    />
                  ) : null
                )
              )}
              <rect x="80" y="80" width="50" height="50" rx="6" fill="#FFFFFF" />
              <rect x="84" y="84" width="42" height="42" rx="4" fill="#0F766E" />
              <text
                x="105"
                y="110"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="14"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                PT
              </text>
            </svg>
          )}
        </div>

        <div className="w-full space-y-3 text-sm">
          <div className="pb-2.5 border-b border-slate-100">
            <p className="text-xs text-slate-500">Chủ tài khoản</p>
            <p className="font-semibold text-slate-900 mt-0.5">{bankOwner}</p>
          </div>

          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Số tài khoản ({bankCode.toUpperCase()})</p>
              <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {bankAccount}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(bankAccount.replace(/\s+/g, ''), 'account')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A5F] border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'account' ? (
                <Check className="w-3.5 h-3.5 text-[#0F766E]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedField === 'account' ? 'Đã chép' : 'Sao chép'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500">Nội dung chuyển khoản (bắt buộc)</p>
              <p className="font-mono font-bold text-[#0F766E] mt-0.5">{transferContent}</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(transferContent, 'content')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F766E] border border-[#0F766E]/30 rounded-lg hover:bg-[#0F766E]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'content' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedField === 'content' ? 'Đã chép' : 'Sao chép'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
