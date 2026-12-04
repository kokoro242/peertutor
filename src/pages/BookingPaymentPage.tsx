import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MessageSquare,
  Package,
  Send,
  Tag,
  Video,
  X,
} from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { VietQRCard } from '../components/VietQRCard';
import { formatVnd, getBookingStatusMeta, getRemainingHoldSeconds } from '../utils/format';

export const BookingPaymentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    store,
    applyVoucherToBooking,
    removeVoucherFromBooking,
    confirmQrPayment,
    payWithPackageCredit,
    submitThankYouNote,
  } = usePeerTutor();

  const booking = store.bookings.find((b) => b.id === id);
  const topic = booking ? store.topics.find((t) => t.id === booking.topic_id) : undefined;
  const mentor = booking ? store.mentors.find((m) => m.id === booking.mentor_id) : undefined;

  const [voucherInput, setVoucherInput] = useState(booking?.voucher_code || '');
  const [voucherFeedback, setVoucherFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [paymentFeedback, setPaymentFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [copiedConfirmLink, setCopiedConfirmLink] = useState(false);
  const [thankYouInput, setThankYouInput] = useState('');
  const [thankYouSending, setThankYouSending] = useState(false);

  const [holdSeconds, setHoldSeconds] = useState<number>(() =>
    booking?.hold_expires_at ? getRemainingHoldSeconds(booking.hold_expires_at) : 15 * 60
  );

  useEffect(() => {
    if (!booking || booking.status !== 'pending_payment') return;
    const syncRemaining = () => {
      if (booking.hold_expires_at) {
        setHoldSeconds(getRemainingHoldSeconds(booking.hold_expires_at));
      } else {
        setHoldSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }
    };
    syncRemaining();
    const timer = setInterval(syncRemaining, 1000);
    return () => clearInterval(timer);
  }, [booking]);

  if (!booking || !topic || !mentor) {
    return (
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#1E3A5F]">Không tìm thấy đơn đặt lịch</h1>
        <p className="text-sm text-slate-600 mt-2">
          Mã đơn học không tồn tại hoặc bạn cần đăng nhập đúng tài khoản đã tạo đơn.
        </p>
        <Link
          to="/topics"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A5F] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Chọn lại bài học
        </Link>
      </div>
    );
  }

  const { pricing_config, package_list, zalo_template } = store.siteSettings;
  const minPkgUnitPrice = package_list.length
    ? Math.min(...package_list.map((p) => Math.round(p.price / Math.max(1, p.credits_count))))
    : pricing_config.single_price;
  const statusMeta = getBookingStatusMeta(booking.status);
  const userCredits = store.currentUser?.package_credits ?? 0;
  const isHoldExpired =
    booking.status === 'pending_payment' && Boolean(booking.hold_expires_at) && holdSeconds === 0;

  const minutesLeft = String(Math.floor(holdSeconds / 60)).padStart(2, '0');
  const secondsLeft = String(holdSeconds % 60).padStart(2, '0');

  const availableUserVoucher =
    store.studyStats.active_voucher_code && !store.studyStats.voucher_used
      ? store.studyStats.active_voucher_code
      : null;

  const confirmPathWithToken = `/mentor/confirm/${booking.id}?token=${encodeURIComponent(
    booking.confirm_token
  )}`;

  const handleApplyVoucher = async (codeOverride?: string) => {
    const code = codeOverride ?? voucherInput;
    setBusyAction(true);
    try {
      const result = await applyVoucherToBooking(booking.id, code);
      setVoucherFeedback(result);
      if (result.ok) {
        setVoucherInput(code.trim().toUpperCase());
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleUsePackage = async () => {
    setBusyAction(true);
    setPaymentFeedback(null);
    try {
      const res = await payWithPackageCredit(booking.id);
      setPaymentFeedback(res);
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmQr = async () => {
    setBusyAction(true);
    setPaymentFeedback(null);
    try {
      const res = await confirmQrPayment(booking.id);
      setPaymentFeedback(res);
    } finally {
      setBusyAction(false);
    }
  };

  const handleSubmitThankYou = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thankYouInput.trim()) return;
    setThankYouSending(true);
    try {
      await submitThankYouNote(booking.id, thankYouInput);
      setThankYouInput('');
    } finally {
      setThankYouSending(false);
    }
  };

  const handleCopyConfirmLink = () => {
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${confirmPathWithToken}`
        : confirmPathWithToken;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedConfirmLink(true);
    setTimeout(() => setCopiedConfirmLink(false), 1800);
  };

  const zaloMessagePreview = zalo_template
    .replace('{mentee_name}', booking.mentee_name || 'Học sinh')
    .replace('{mentee_class}', booking.mentee_class || '')
    .replace('{topic_name}', topic.topic_name)
    .replace('{slot_label}', booking.slot_label || '')
    .replace('{booking_id}', booking.id)
    .replace('{confirm_token}', booking.confirm_token);

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          to={`/topics/${topic.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] hover:text-[#0F766E]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Quay lại bài học
        </Link>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
          <span>Mã đơn:</span>
          <strong className="text-[#1E3A5F]">{booking.id}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {booking.status === 'pending_payment' && (
            <>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-semibold text-[#0F766E]">
                      Bước 2 / 3 · Thanh toán & Giữ chỗ 15 phút
                    </p>
                    <h1 className="text-xl font-extrabold text-[#1E3A5F] mt-1">
                      Thanh toán buổi học 60 phút
                    </h1>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg tabular-nums ${
                      isHoldExpired
                        ? 'text-rose-800 bg-rose-50'
                        : 'text-amber-800 bg-amber-50'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {isHoldExpired ? 'Đã hết hạn giữ chỗ' : `Giữ chỗ: ${minutesLeft}:${secondsLeft}`}
                  </div>
                </div>

                {isHoldExpired && (
                  <div className="mt-4 bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-rose-800">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>
                        Khung giờ tạm khóa 15 phút đã hết hạn và tự động mở lại cho học sinh khác. Vui lòng quay lại bài học để chọn lại khung giờ trống.
                      </p>
                    </div>
                    <Link
                      to={`/topics/${topic.id}`}
                      className="px-3.5 py-2 text-xs font-bold text-white bg-[#1E3A5F] rounded-lg whitespace-nowrap shrink-0 text-center"
                    >
                      Chọn lại khung giờ
                    </Link>
                  </div>
                )}

                <div className="mt-5">
                  <label
                    htmlFor="voucher-code-input"
                    className="block text-xs font-semibold text-slate-700 mb-2"
                  >
                    Mã Voucher giảm {formatVnd(pricing_config.voucher_discount)} (active_voucher_code đổi từ {pricing_config.coins_per_voucher} Xu)
                  </label>

                  {booking.voucher_code ? (
                    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0F766E]/10 border border-[#0F766E]/30 rounded-xl text-sm">
                      <div className="flex items-center gap-2 text-[#0F766E] font-semibold">
                        <Tag className="w-4 h-4 shrink-0" />
                        <span>
                          Đang áp dụng <strong className="font-mono">{booking.voucher_code}</strong> (−
                          {formatVnd(pricing_config.voucher_discount)} · Phí Web = 0đ)
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={busyAction || isHoldExpired}
                        onClick={async () => {
                          await removeVoucherFromBooking(booking.id);
                          setVoucherFeedback(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Gỡ mã
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex gap-2">
                        <input
                          id="voucher-code-input"
                          type="text"
                          value={voucherInput}
                          disabled={isHoldExpired}
                          onChange={(e) => setVoucherInput(e.target.value)}
                          placeholder="Nhập active_voucher_code của bạn"
                          className="flex-1 h-11 px-3.5 text-sm font-mono uppercase bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F766E] disabled:opacity-60"
                        />
                        <button
                          type="button"
                          disabled={busyAction || isHoldExpired}
                          onClick={() => handleApplyVoucher()}
                          className="px-4 h-11 text-sm font-semibold text-[#1E3A5F] border border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          Áp dụng
                        </button>
                      </div>

                      {availableUserVoucher ? (
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200">
                          <span>
                            Mã khả dụng trong tài khoản:{' '}
                            <strong className="font-mono text-[#0F766E]">
                              {availableUserVoucher}
                            </strong>
                          </span>
                          <button
                            type="button"
                            disabled={busyAction || isHoldExpired}
                            onClick={() => handleApplyVoucher(availableUserVoucher)}
                            className="font-semibold text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Dùng ngay →
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          Chưa có Voucher?{' '}
                          <Link to="/study-corner" className="text-[#0F766E] font-semibold hover:underline">
                            Vào Góc Tự Học đổi {pricing_config.coins_per_voucher} Xu → giảm còn{' '}
                            {formatVnd(Math.max(0, pricing_config.single_price - pricing_config.voucher_discount))}
                          </Link>
                        </p>
                      )}
                    </div>
                  )}

                  {voucherFeedback && (
                    <p
                      className={`mt-2 text-xs font-medium ${
                        voucherFeedback.ok ? 'text-[#0F766E]' : 'text-rose-600'
                      }`}
                    >
                      {voucherFeedback.message}
                    </p>
                  )}
                </div>
              </div>

              <VietQRCard
                bankCode={pricing_config.bank_code}
                bankName={pricing_config.bank_name}
                bankAccount={pricing_config.bank_account}
                bankOwner={pricing_config.bank_owner}
                amount={booking.total_price}
                transferContent={booking.id}
              />

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <button
                  type="button"
                  disabled={busyAction || isHoldExpired}
                  onClick={handleConfirmQr}
                  className="w-full min-h-[48px] px-5 py-3 text-sm sm:text-base font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {busyAction
                    ? 'Đang cập nhật Firestore...'
                    : `Xác nhận đã thanh toán (${formatVnd(booking.total_price)})`}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink mx-3 text-xs text-slate-400">hoặc thanh toán bằng gói</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={handleUsePackage}
                  disabled={userCredits <= 0 || busyAction || isHoldExpired}
                  className={`w-full min-h-[48px] px-5 py-3 text-sm font-semibold rounded-xl border transition-colors flex items-center justify-center gap-2 ${
                    userCredits > 0 && !isHoldExpired
                      ? 'border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white cursor-pointer'
                      : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  Dùng 1 lượt Gói học (Bạn còn {userCredits} lượt)
                </button>

                {paymentFeedback && (
                  <p
                    className={`text-xs text-center font-medium ${
                      paymentFeedback.ok ? 'text-[#0F766E]' : 'text-rose-600'
                    }`}
                  >
                    {paymentFeedback.message}
                  </p>
                )}

                {userCredits === 0 && (
                  <p className="text-xs text-center text-slate-500">
                    Chưa có lượt gói?{' '}
                    <Link to="/packages" className="text-[#0F766E] font-semibold underline">
                      Mua Gói học tiết kiệm từ {formatVnd(minPkgUnitPrice)}/buổi
                    </Link>
                  </p>
                )}
              </div>
            </>
          )}

          {(booking.status === 'waiting_mentor' || booking.status === 'pending_admin_qr') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#0F766E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#0F766E]">
                    Đã ghi nhận thanh toán · Đang chờ Mentor phản hồi
                  </p>
                  <h1 className="text-xl font-extrabold text-[#1E3A5F] mt-1">
                    Đã gửi thông báo đặt lớp kèm mã xác thực tới Zalo của Mentor {mentor.full_name}
                  </h1>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Link phòng Zoom 60 phút đang được bảo vệ và sẽ mở khóa tự động ngay khi Mentor bấm “Đồng ý tham gia lớp học” qua đường dẫn có <code className="font-mono">confirm_token</code>.
                  </p>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A5F]">
                    <MessageSquare className="w-3.5 h-3.5 text-[#0F766E]" />
                    Nội dung tin nhắn gửi Zalo ({mentor.zalo_phone})
                  </span>
                  <span>{booking.zalo_notified_at || 'Chờ duyệt'}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-mono bg-white border border-slate-200 rounded-lg p-3 break-words">
                  {zaloMessagePreview}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="text-slate-500 font-mono truncate">
                    Token: {booking.confirm_token}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyConfirmLink}
                    className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedConfirmLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedConfirmLink ? 'Đã sao chép link Zalo' : 'Sao chép link xác nhận'}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <Link
                  to={confirmPathWithToken}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl transition-colors"
                >
                  Mở màn hình Xác nhận của Mentor
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/profile"
                  className="inline-flex items-center justify-center min-h-[46px] px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Xem trong Hồ sơ
                </Link>
              </div>
            </div>
          )}

          {(booking.status === 'confirmed' || booking.status === 'completed') && (
            <div className="space-y-5">
              <div className="bg-white border-2 border-[#0F766E] rounded-2xl p-6 space-y-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#0F766E] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F766E]">
                      {booking.status === 'completed'
                        ? 'Buổi học đã hoàn thành'
                        : 'Mentor đã đồng ý tham gia lớp học · Slot đã khóa cố định'}
                    </p>
                    <h1 className="text-xl font-extrabold text-[#1E3A5F] mt-1">
                      Phòng Zoom 60 phút đã mở khóa!
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Vào phòng đúng giờ <strong className="text-[#1E3A5F]">{booking.slot_label}</strong> để học cùng Mentor {mentor.full_name}.
                    </p>
                  </div>
                </div>

                <div className="bg-[#0F766E]/5 border border-[#0F766E]/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F766E] flex items-center gap-1.5">
                      <Video className="w-4 h-4" />
                      Đường dẫn phòng học Zoom
                    </p>
                    <p className="mt-1 text-sm font-mono font-semibold text-[#1E3A5F] truncate">
                      {mentor.zoom_link}
                    </p>
                  </div>
                  <a
                    href={mentor.zoom_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg whitespace-nowrap shrink-0"
                  >
                    Vào phòng Zoom
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Post-lesson Thank You Note -> Auto-published to /study-corner Gratitude Wall */}
              {!booking.thank_you_note ? (
                <form
                  onSubmit={handleSubmitThankYou}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3.5"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0F766E]">
                      Sau khi buổi học kết thúc
                    </p>
                    <h2 className="text-base font-bold text-[#1E3A5F] mt-0.5">
                      Gửi lời cảm ơn ngắn tới Mentor {mentor.full_name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Lời cảm ơn sẽ tự động hiển thị lên Bảng vàng Lời Cảm Ơn Mentor ở trang Góc Tự Học (<code className="font-mono">/study-corner</code>).
                    </p>
                  </div>

                  <textarea
                    rows={3}
                    maxLength={600}
                    required
                    value={thankYouInput}
                    onChange={(e) => setThankYouInput(e.target.value)}
                    placeholder={`Ví dụ: Cảm ơn Mentor ${mentor.full_name} đã giảng siêu dễ hiểu, giúp mình hiểu rõ toàn bộ bài ${topic.topic_name}!`}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:border-[#0F766E]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-400 tabular-nums">
                      {thankYouInput.length}/600 ký tự
                    </span>
                    <button
                      type="submit"
                      disabled={thankYouSending || !thankYouInput.trim()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-4 h-4" />
                      {thankYouSending ? 'Đang gửi lên Bảng vàng...' : 'Hoàn thành & Gửi lời cảm ơn'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-[#0F766E]/5 border border-[#0F766E]/30 rounded-2xl p-5 space-y-3">
                  <p className="text-xs font-bold text-[#0F766E]">
                    ✓ Lời cảm ơn của bạn đã tự động đăng lên Bảng vàng Góc Tự Học
                  </p>
                  <p className="text-sm text-slate-800 italic">“{booking.thank_you_note}”</p>
                  <Link
                    to="/study-corner#gratitude-wall"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A5F] hover:text-[#0F766E]"
                  >
                    Xem trên Bảng vàng ở /study-corner
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          {booking.status === 'rejected' && (
            <div className="bg-white border border-rose-200 rounded-2xl p-6 space-y-4">
              <h1 className="text-xl font-bold text-rose-800">
                Mentor đã báo bận cho khung giờ này
              </h1>
              <p className="text-sm text-slate-700 leading-relaxed">
                {booking.refund_notice ||
                  (booking.payment_type === 'package'
                    ? 'Hệ thống đã tự động mở lại khung giờ trống và hoàn lại +1 lượt Gói học vào ví của bạn.'
                    : `Hệ thống đã mở lại khung giờ trống và gửi thông báo hoàn tiền QR 100% (${formatVnd(booking.total_price)}) tới Ban quản trị.`)}
              </p>
              {booking.payment_type === 'package' && booking.credit_refunded && (
                <p className="text-xs font-semibold text-[#0F766E] bg-[#0F766E]/10 px-3.5 py-2 rounded-lg">
                  ✓ Đã cộng hoàn +1 lượt Gói học vào ví tài khoản của bạn.
                </p>
              )}
              <Link
                to={`/topics/${topic.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A5F] rounded-lg"
              >
                Chọn lại Mentor & Khung giờ khác
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-[#1E3A5F]">Tóm tắt buổi học</h2>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-md ${statusMeta.bgColor} ${statusMeta.textColor}`}
            >
              {statusMeta.label}
            </span>
          </div>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Bài học đã chọn</dt>
              <dd className="font-semibold text-[#1E3A5F] mt-0.5">{topic.topic_name}</dd>
              <dd className="text-xs text-slate-500">
                {topic.subject} · Lớp {topic.grade_level}
              </dd>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <dt className="text-xs text-slate-500">Gia sư (Mentor)</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{mentor.full_name}</dd>
              <dd className="text-xs text-slate-500">
                {mentor.school_name} · {mentor.province}
              </dd>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <dt className="text-xs text-slate-500">Khung giờ học (60 phút Zoom)</dt>
              <dd className="font-semibold text-[#0F766E] mt-0.5 tabular-nums">
                {booking.slot_label}
              </dd>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <dt className="text-xs text-slate-500">Học sinh</dt>
              <dd className="font-medium text-slate-900 mt-0.5">
                {booking.mentee_name} · Lớp {booking.mentee_class}
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-slate-200 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>Đơn giá buổi lẻ (60 phút)</span>
              <span>{formatVnd(pricing_config.single_price)}</span>
            </div>

            {booking.voucher_code && (
              <div className="flex justify-between text-[#0F766E] font-medium">
                <span>Voucher ({booking.voucher_code})</span>
                <span>−{formatVnd(pricing_config.voucher_discount)}</span>
              </div>
            )}

            {booking.payment_type === 'package' && (
              <div className="flex justify-between text-[#0F766E] font-medium">
                <span>Hình thức thanh toán</span>
                <span>Trừ 1 lượt Gói học</span>
              </div>
            )}

            <div className="pt-2.5 border-t border-slate-100 flex justify-between text-base font-extrabold text-[#1E3A5F]">
              <span>Tổng thanh toán</span>
              <span>
                {booking.payment_type === 'package' ? '1 lượt gói' : formatVnd(booking.total_price)}
              </span>
            </div>

            <p className="pt-2 text-xs text-slate-500 leading-relaxed">
              Minh bạch phân bổ: Mentor nhận đủ{' '}
              <strong className="text-slate-700">{formatVnd(booking.mentor_payout)}</strong> tiền công · Phí nền tảng Web:{' '}
              <strong className="text-slate-700">{formatVnd(booking.web_fee)}</strong>.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
