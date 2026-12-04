import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, LogIn, Star } from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { formatVnd, getInitials, getRemainingHoldSeconds, isSlotHeld } from '../utils/format';

export const TopicDetailPage: React.FC = () => {
  const { topicId } = useParams<{ topicId: string }>();
  const [searchParams] = useSearchParams();
  const highlightedMentorId = searchParams.get('mentor');
  const navigate = useNavigate();
  const { store, firebaseUser, signInWithGoogle, createBooking } = usePeerTutor();

  const [bookingSlotId, setBookingSlotId] = useState<string | null>(null);
  const [authPrompt, setAuthPrompt] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const topic = store.topics.find((t) => t.id === topicId);

  const topicMentors = useMemo(() => {
    if (!topic) return [];
    const list = store.mentors.filter(
      (m) => m.approval_status === 'approved' && m.topic_ids.includes(topic.id)
    );
    if (!highlightedMentorId) return list;
    return [...list].sort((a, b) =>
      a.id === highlightedMentorId ? -1 : b.id === highlightedMentorId ? 1 : 0
    );
  }, [store.mentors, topic, highlightedMentorId]);

  if (!topic) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#1E3A5F]">Không tìm thấy bài học</h1>
        <p className="text-sm text-slate-600 mt-2">
          Bài học này có thể chưa được khởi tạo trên Firestore hoặc không tồn tại.
        </p>
        <Link
          to="/topics"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A5F] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại Danh mục bài học
        </Link>
      </div>
    );
  }

  const handleSelectSlot = async (mentorId: string, slotId: string) => {
    if (!firebaseUser) {
      setAuthPrompt(true);
      return;
    }
    setBookingSlotId(slotId);
    try {
      const booking = await createBooking(topic.id, mentorId, slotId);
      if (booking) {
        navigate(`/booking/${booking.id}`);
      }
    } finally {
      setBookingSlotId(null);
    }
  };

  const { single_price, voucher_discount } = store.siteSettings.pricing_config;

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/topics"
          className="inline-flex items-center gap-1 text-[#1E3A5F] font-semibold hover:text-[#0F766E]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Danh mục bài học
        </Link>
        <span aria-hidden="true">/</span>
        <span>{topic.subject}</span>
        <span aria-hidden="true">·</span>
        <span>Lớp {topic.grade_level}</span>
      </div>

      {/* Sign-in Prompt if guest clicks a slot */}
      {authPrompt && !firebaseUser && (
        <div className="mt-4 bg-[#1E3A5F] text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm">
            Vui lòng đăng nhập bằng tài khoản Google để giữ chỗ khung giờ học và lưu đơn đặt lịch lên Cloud Firestore.
          </p>
          <button
            type="button"
            onClick={async () => {
              await signInWithGoogle();
              setAuthPrompt(false);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E3A5F] bg-white hover:bg-slate-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Đăng nhập Google ngay
          </button>
        </div>
      )}

      {/* Topic Header Card */}
      <div className="mt-4 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#0F766E]">
              {topic.subject} · Lớp {topic.grade_level} · Học 1-1 qua Zoom 60 phút
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E3A5F]">
              {topic.topic_name}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              {topic.description}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 shrink-0 md:min-w-[230px]">
            <p className="text-xs text-slate-500">Học phí cố định</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#1E3A5F] tabular-nums">
              {formatVnd(single_price)}
              <span className="text-xs font-medium text-slate-500"> / 60 phút</span>
            </p>
            <p className="mt-1.5 text-xs text-[#0F766E] font-medium">
              Chỉ còn {formatVnd(Math.max(0, single_price - voucher_discount))} khi dùng Voucher{' '}
              {store.siteSettings.pricing_config.coins_per_voucher} Xu
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {store.currentUser
                ? `Bạn đang có ${store.currentUser.package_credits} lượt Gói học`
                : 'Đăng nhập để dùng lượt Gói học & Voucher'}
            </p>
          </div>
        </div>

        {/* Slot Legend */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
          <span className="font-semibold text-[#1E3A5F]">Hướng dẫn chọn giờ (2 chạm):</span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded bg-[#0F766E]" />
            Nút xanh: Khung giờ còn trống — bấm giữ chỗ 15 phút
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded bg-amber-300 border border-amber-400" />
            Nút vàng: Đang tạm khóa chờ thanh toán / xác nhận
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded bg-slate-200 border border-slate-300" />
            Nút xám: Khung giờ đã kín
          </span>
        </div>
      </div>

      {/* Mentor List */}
      <div className="mt-8 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1E3A5F] tabular-nums">
            Danh sách Mentor dạy bài này ({topicMentors.length})
          </h2>
        </div>

        {topicMentors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-base font-semibold text-[#1E3A5F]">
              Hiện chưa có Mentor nào mở lịch cho bài học này
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Bạn có thể vào Hồ sơ → Tab Mentor để tích chọn dạy bài này, hoặc chọn bài học khác.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link
                to="/topics"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#1E3A5F] rounded-lg"
              >
                Chọn bài học khác
              </Link>
              <Link
                to="/profile?tab=mentor"
                className="px-4 py-2 text-sm font-semibold text-[#0F766E] border border-[#0F766E] rounded-lg"
              >
                Thiết lập bài dạy (Mentor)
              </Link>
            </div>
          </div>
        ) : (
          topicMentors.map((mentor) => {
            const mentorSlots = store.slots.filter(
              (s) => s.mentor_id === mentor.id && s.is_available
            );
            const isHighlighted = mentor.id === highlightedMentorId;

            return (
              <article
                key={mentor.id}
                className={`bg-white rounded-2xl p-6 transition-colors ${
                  isHighlighted ? 'border-2 border-[#0F766E]' : 'border border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#1E3A5F] text-white font-bold text-base flex items-center justify-center shrink-0">
                    {getInitials(mentor.full_name)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-[#1E3A5F]">
                          {mentor.full_name}
                          {isHighlighted && (
                            <span className="ml-2 text-xs font-semibold text-[#0F766E]">
                              · Mentor bạn chọn từ Bảng vàng
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Lớp {mentor.class_name} · {mentor.school_name} · {mentor.province}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1E3A5F]">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {mentor.rating_avg.toFixed(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{mentor.sessions_completed} buổi đã dạy</span>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs font-medium text-[#0F766E] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {mentor.achievements}
                    </p>

                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{mentor.bio}</p>

                    {/* Availability Chips */}
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-3">
                        <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
                        Khung giờ rảnh 60 phút của {mentor.full_name} (bấm vào ô xanh để đặt ngay):
                      </p>

                      {mentorSlots.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Mentor tạm thời chưa mở khung giờ tuần này.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2.5">
                          {mentorSlots.map((slot) => {
                            const booked = slot.is_booked;
                            const held = !booked && isSlotHeld(slot, nowMs);
                            const holdMins = held
                              ? Math.max(1, Math.ceil(getRemainingHoldSeconds(slot.held_until, nowMs) / 60))
                              : 0;
                            const unavailable = booked || held;
                            const isCreating = bookingSlotId === slot.id;
                            const labelPrefix = slot.day_label || slot.session_date;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                disabled={unavailable || isCreating}
                                onClick={() => handleSelectSlot(mentor.id, slot.id)}
                                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap tabular-nums flex items-center gap-2 ${
                                  booked
                                    ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                                    : held
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200 cursor-not-allowed'
                                    : 'bg-[#0F766E]/10 text-[#0F766E] border border-[#0F766E]/35 hover:bg-[#0F766E] hover:text-white cursor-pointer'
                                }`}
                              >
                                <span className={booked ? 'line-through' : ''}>
                                  {labelPrefix} · {slot.start_time}–{slot.end_time}
                                </span>
                                <span className="text-[11px] font-medium opacity-90">
                                  {isCreating
                                    ? '(Đang giữ chỗ...)'
                                    : booked
                                    ? '(Đã kín)'
                                    : held
                                    ? holdMins <= 15
                                      ? `(Đang giữ ${holdMins}p)`
                                      : '(Chờ Mentor duyệt)'
                                    : '(Còn trống)'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
