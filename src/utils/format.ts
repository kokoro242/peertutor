import { BookingStatus } from '../types/peertutor';

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getBookingStatusMeta(status: BookingStatus): {
  label: string;
  textColor: string;
  bgColor: string;
} {
  switch (status) {
    case 'pending_payment':
      return {
        label: 'Chờ thanh toán QR',
        textColor: 'text-amber-800',
        bgColor: 'bg-amber-50',
      };
    case 'pending_admin_qr':
      return {
        label: 'Chờ Admin duyệt QR',
        textColor: 'text-amber-800',
        bgColor: 'bg-amber-50',
      };
    case 'waiting_mentor':
      return {
        label: 'Chờ Mentor xác nhận Zalo',
        textColor: 'text-[#1E3A5F]',
        bgColor: 'bg-[#1E3A5F]/10',
      };
    case 'confirmed':
      return {
        label: 'Đã xác nhận · Sẵn sàng học Zoom',
        textColor: 'text-[#0F766E]',
        bgColor: 'bg-[#0F766E]/10',
      };
    case 'completed':
      return {
        label: 'Đã hoàn thành buổi học',
        textColor: 'text-slate-700',
        bgColor: 'bg-slate-100',
      };
    case 'rejected':
      return {
        label: 'Mentor báo bận · Đã hoàn lượt/hoàn tiền',
        textColor: 'text-rose-700',
        bgColor: 'bg-rose-50',
      };
  }
}

export function generateConfirmToken(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `pt_${hex}`;
}

export function isSlotHeld(
  slot: { is_booked: boolean; held_until?: string },
  nowMs = Date.now()
): boolean {
  if (slot.is_booked || !slot.held_until) return false;
  const parsed = Date.parse(slot.held_until);
  return !Number.isNaN(parsed) && parsed > nowMs;
}

export function getRemainingHoldSeconds(heldUntil?: string, nowMs = Date.now()): number {
  if (!heldUntil) return 0;
  const parsed = Date.parse(heldUntil);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.floor((parsed - nowMs) / 1000));
}

export function buildVietQrQuickLink(params: {
  bankCode: string;
  bankAccount: string;
  bankOwner: string;
  amount: number;
  addInfo: string;
}): string {
  const cleanBankCode = (params.bankCode || 'MB').trim().toUpperCase();
  const cleanAccount = params.bankAccount.replace(/\s+/g, '').trim();
  const cleanAmount = Math.max(0, Math.round(params.amount));
  return `https://img.vietqr.io/image/${encodeURIComponent(cleanBankCode)}-${encodeURIComponent(cleanAccount)}-compact2.png?amount=${encodeURIComponent(String(cleanAmount))}&addInfo=${encodeURIComponent(params.addInfo.trim())}&accountName=${encodeURIComponent(params.bankOwner.trim())}`;
}

