import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, LogIn, ShieldCheck, X } from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { VietQRCard } from '../components/VietQRCard';
import { PackagePlan } from '../types/peertutor';
import { formatVnd } from '../utils/format';

export const PackagesPage: React.FC = () => {
  const { store, firebaseUser, isAdmin, signInWithGoogle, createPackageOrder } = usePeerTutor();
  const { package_list, pricing_config } = store.siteSettings;

  const [selectedPkg, setSelectedPkg] = useState<PackagePlan | null>(null);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderNotice, setOrderNotice] = useState<{
    code: string;
    instant: boolean;
    credits: number;
    pkgName: string;
  } | null>(null);

  useEffect(() => {
    if (store.currentUser) {
      setBuyerName(`${store.currentUser.full_name} (${store.currentUser.class_name})`);
      setBuyerPhone(store.currentUser.phone || '');
    }
  }, [store.currentUser]);

  const previewCode = selectedPkg ? `PTGOI-${selectedPkg.credits_count}B` : '';

  const handleConfirmPurchase = async (instantApprove: boolean) => {
    if (!selectedPkg || !firebaseUser) return;
    setSubmitting(true);
    try {
      const code = await createPackageOrder(selectedPkg.id, buyerName, buyerPhone, instantApprove);
      setOrderNotice({
        code,
        instant: instantApprove && isAdmin,
        credits: selectedPkg.credits_count,
        pkgName: selectedPkg.name,
      });
      setSelectedPkg(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold text-[#0F766E]">
          Gói học tiết kiệm · Dành cho Học sinh & Phụ huynh
        </p>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E3A5F]">
          Mua 1 lần — Tự do chọn bài học & Mentor cả kỳ
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
          Quét mã VietQR một lần để nạp lượt học vào ví cá nhân. Mỗi khi cần ôn bài nào, học sinh chỉ cần chọn khung giờ và bấm “Dùng 1 lượt Gói học”.
        </p>
      </div>

      {/* Current User Credits Summary */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {store.currentUser ? (
          <>
            <div className="text-sm text-slate-700">
              Ví lượt học hiện tại của{' '}
              <strong className="text-[#1E3A5F]">{store.currentUser.full_name}</strong>:{' '}
              <strong className="text-lg text-[#0F766E] tabular-nums">
                {store.currentUser.package_credits} lượt Zoom 60 phút
              </strong>
            </div>
            <Link
              to="/topics"
              className="text-xs font-semibold text-[#0F766E] hover:text-[#0B5C56] whitespace-nowrap"
            >
              Dùng lượt để đặt lịch ngay →
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-600">
              Đăng nhập bằng Google để xem số dư lượt Gói học và tạo đơn mua gói lưu trên Firestore.
            </p>
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0F766E] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Đăng nhập Google
            </button>
          </>
        )}
      </div>

      {orderNotice && (
        <div className="mt-6 bg-[#0F766E]/10 border border-[#0F766E]/30 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-[#1E3A5F]">
                {orderNotice.instant
                  ? `Đã cộng +${orderNotice.credits} lượt từ ${orderNotice.pkgName} vào tài khoản!`
                  : `Đã lưu đơn mua ${orderNotice.pkgName} lên Firestore (Mã ${orderNotice.code})`}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {orderNotice.instant
                  ? 'Bạn có thể sang Danh mục Bài học và bấm “Dùng 1 lượt Gói học” ngay bây giờ.'
                  : 'Đơn mua gói đã được ghi vào collection package_orders để Admin duyệt QR và cộng lượt.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={orderNotice.instant ? '/topics' : '/admin'}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg whitespace-nowrap"
            >
              {orderNotice.instant ? 'Đặt lịch ngay' : 'Mở trang Quản trị duyệt'}
            </Link>
            <button
              type="button"
              onClick={() => setOrderNotice(null)}
              aria-label="Đóng thông báo"
              className="p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3 Packages Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {package_list.map((pkg) => {
          const isFeatured = Boolean(pkg.featured);
          const perSession = Math.round(pkg.price / pkg.credits_count);
          const savings = Math.max(0, pkg.credits_count * pricing_config.single_price - pkg.price);

          return (
            <article
              key={pkg.id}
              className={`rounded-2xl p-6 flex flex-col justify-between gap-6 ${
                isFeatured
                  ? 'bg-[#1E3A5F] text-white border-2 border-[#1E3A5F]'
                  : 'bg-white text-[#0F172A] border border-slate-200'
              }`}
            >
              <div>
                <p className={`text-xs font-semibold ${isFeatured ? 'text-teal-300' : 'text-[#0F766E]'}`}>
                  {isFeatured ? 'Phổ biến nhất' : pkg.audience}
                </p>

                <h2 className={`mt-1.5 text-xl font-extrabold ${isFeatured ? 'text-white' : 'text-[#1E3A5F]'}`}>
                  {pkg.name}
                </h2>

                <div className="mt-4 flex items-baseline gap-2 tabular-nums">
                  <span className="text-3xl font-extrabold">{formatVnd(pkg.price)}</span>
                  <span className={`text-xs ${isFeatured ? 'text-slate-300' : 'text-slate-500'}`}>
                    / {pkg.credits_count} buổi Zoom 60p
                  </span>
                </div>

                <p className={`mt-1.5 text-xs font-semibold tabular-nums ${isFeatured ? 'text-teal-200' : 'text-[#0F766E]'}`}>
                  Chỉ {formatVnd(perSession)}/buổi · Tiết kiệm {formatVnd(savings)}
                </p>

                <p className={`mt-4 text-sm leading-relaxed ${isFeatured ? 'text-slate-200' : 'text-slate-600'}`}>
                  {pkg.description}
                </p>

                <ul
                  className={`mt-5 pt-5 border-t space-y-2.5 text-xs ${
                    isFeatured ? 'border-white/15 text-slate-100' : 'border-slate-100 text-slate-600'
                  }`}
                >
                  <li className="flex items-start gap-2">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isFeatured ? 'text-teal-300' : 'text-[#0F766E]'}`} />
                    <span>Cộng ngay {pkg.credits_count} lượt chọn bài bất kỳ mọi môn</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isFeatured ? 'text-teal-300' : 'text-[#0F766E]'}`} />
                    <span>Tự động hoàn lượt nếu Mentor báo bận đột xuất</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isFeatured ? 'text-teal-300' : 'text-[#0F766E]'}`} />
                    <span>Mentor vẫn nhận đủ {formatVnd(pricing_config.mentor_payout)}/buổi</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={async () => {
                  if (!firebaseUser) {
                    await signInWithGoogle();
                    return;
                  }
                  setSelectedPkg(pkg);
                }}
                className={`w-full min-h-[46px] px-4 py-2.5 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                  isFeatured
                    ? 'bg-white text-[#1E3A5F] hover:bg-slate-100'
                    : 'bg-[#0F766E] text-white hover:bg-[#0B5C56]'
                }`}
              >
                Chọn mua gói này
              </button>
            </article>
          );
        })}
      </div>

      <div className="mt-8 bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3.5">
        <ShieldCheck className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700 leading-relaxed">
          <strong className="text-[#1E3A5F]">Cam kết phân bổ công Mentor minh bạch:</strong> Dù học sinh sử dụng lượt từ Gói học ưu đãi hay Voucher giảm giá từ Góc Tự Học, Mentor vẫn nhận đủ{' '}
          <strong className="tabular-nums">{formatVnd(pricing_config.mentor_payout)}/buổi</strong> tiền công giảng dạy. Toàn bộ phần chiết khấu gói được khấu trừ trực tiếp vào phí nền tảng.
        </div>
      </div>

      {selectedPkg && (
        <div className="mt-8 bg-white border-2 border-[#1E3A5F] rounded-2xl p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">Thanh toán VietQR mua gói</p>
              <h2 className="text-xl font-extrabold text-[#1E3A5F] mt-1">
                {selectedPkg.name} — {formatVnd(selectedPkg.price)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPkg(null)}
              aria-label="Đóng khung thanh toán gói"
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <VietQRCard
                bankCode={pricing_config.bank_code}
                bankName={pricing_config.bank_name}
                bankAccount={pricing_config.bank_account}
                bankOwner={pricing_config.bank_owner}
                amount={selectedPkg.price}
                transferContent={previewCode}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Họ tên Phụ huynh / Học sinh
                </label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Số điện thoại Zalo liên hệ
                </label>
                <input
                  type="text"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleConfirmPurchase(false)}
                  className="w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Đang gửi đơn...' : 'Xác nhận đã chuyển khoản (Gửi Admin duyệt QR)'}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleConfirmPurchase(true)}
                    className="w-full min-h-[44px] px-4 py-2 text-xs font-semibold text-[#1E3A5F] border border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white rounded-xl transition-colors cursor-pointer"
                  >
                    [Admin] Duyệt & Cộng +{selectedPkg.credits_count} lượt ngay
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
