import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  Flame,
  LogIn,
  LogOut,
  Package,
  Plus,
  Send,
  Tag,
  Video,
} from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { GRADES, SUBJECTS } from '../data/seedData';
import { formatVnd, getBookingStatusMeta, getInitials, isSlotHeld } from '../utils/format';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const ProfilePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'mentor' ? 'mentor' : 'student';
  const [activeTab, setActiveTab] = useState<'student' | 'mentor'>(initialTab);

  const {
    store,
    firebaseUser,
    signInWithGoogle,
    signOutUser,
    redeemVoucher,
    markBookingCompleted,
    submitThankYouNote,
    registerAsMentor,
    updateMyMentorProfile,
    toggleMyMentorTopic,
    toggleMySlotAvailability,
    addMyMentorSlot,
  } = usePeerTutor();

  const currentUser = store.currentUser;
  const myMentor = useMemo(
    () => (firebaseUser ? store.mentors.find((m) => m.user_id === firebaseUser.uid) : undefined),
    [store.mentors, firebaseUser]
  );

  const mySlots = useMemo(
    () => (myMentor ? store.slots.filter((s) => s.mentor_id === myMentor.id) : []),
    [store.slots, myMentor]
  );

  const myStudentBookings = useMemo(
    () => (firebaseUser ? store.bookings.filter((b) => b.mentee_id === firebaseUser.uid) : []),
    [store.bookings, firebaseUser]
  );

  const myIncomingMentorBookings = useMemo(
    () => (myMentor ? store.bookings.filter((b) => b.mentor_id === myMentor.id) : []),
    [store.bookings, myMentor]
  );

  const [copiedVoucher, setCopiedVoucher] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<string | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});

  // Mentor Edit / Registration state
  const [zaloPhone, setZaloPhone] = useState('');
  const [zoomLink, setZoomLink] = useState('');
  const [bio, setBio] = useState('');
  const [proofUrl, setProofUrl] = useState('https://peertutor.vn/proofs/bang-diem.jpg');
  const [achievements, setAchievements] = useState('Học sinh Giỏi cấp Tỉnh · GPA 9.5');
  const [profileSaved, setProfileSaved] = useState(false);

  const [newDay, setNewDay] = useState('T6');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newStart, setNewStart] = useState('19:30');
  const [newEnd, setNewEnd] = useState('20:30');
  const [topicSubjectFilter, setTopicSubjectFilter] = useState<string>('Toán');

  useEffect(() => {
    if (myMentor) {
      setZaloPhone(myMentor.zalo_phone || '');
      setZoomLink(myMentor.zoom_link || '');
      setBio(myMentor.bio || '');
    }
  }, [myMentor]);

  const switchTab = (tab: 'student' | 'mentor') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (!firebaseUser || !currentUser) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#1E3A5F]">
            Đăng nhập để quản lý Hồ sơ Học sinh & Mentor
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sử dụng tài khoản Google để xem lịch học Zoom, số lượt Gói học, Xu & Voucher, hoặc cấu hình danh sách bài dạy và khung giờ rảnh Mentor trên Cloud Firestore.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Đăng nhập bằng Google
          </button>
        </div>
      </div>
    );
  }

  const handleSaveMentorContact = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateMyMentorProfile({ zalo_phone: zaloPhone, zoom_link: zoomLink, bio });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleRegisterMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    await registerAsMentor(zaloPhone, zoomLink, proofUrl, bio, achievements);
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    await addMyMentorSlot(newDay, newDate, newStart, newEnd);
  };

  const activeVoucher =
    store.studyStats.active_voucher_code && !store.studyStats.voucher_used
      ? store.studyStats.active_voucher_code
      : null;

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* User Identity Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1E3A5F] text-white font-bold text-lg flex items-center justify-center shrink-0">
            {getInitials(currentUser.full_name)}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E3A5F]">
              {currentUser.full_name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {currentUser.email} · Lớp {currentUser.class_name} · {currentUser.school_name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => switchTab('student')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'student'
                  ? 'bg-white text-[#1E3A5F] shadow-sm'
                  : 'text-slate-600 hover:text-[#1E3A5F]'
              }`}
            >
              Tab Học sinh
            </button>
            <button
              type="button"
              onClick={() => switchTab('mentor')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'mentor'
                  ? 'bg-white text-[#0F766E] shadow-sm'
                  : 'text-slate-600 hover:text-[#1E3A5F]'
              }`}
            >
              Tab Mentor
            </button>
          </div>

          <button
            type="button"
            onClick={() => signOutUser()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>
      </div>

      {/* TAB HỌC SINH */}
      {activeTab === 'student' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Lượt Gói học</span>
                <Package className="w-4 h-4 text-[#1E3A5F]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#1E3A5F] tabular-nums">
                {currentUser.package_credits} lượt
              </p>
              <Link to="/packages" className="mt-1 inline-block text-xs font-semibold text-[#0F766E] hover:underline">
                Mua thêm gói →
              </Link>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Số Xu tích lũy</span>
                <Coins className="w-4 h-4 text-[#0F766E]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0F766E] tabular-nums">
                {store.studyStats.study_coins} Xu
              </p>
              <button
                type="button"
                onClick={async () => {
                  const res = await redeemVoucher();
                  setRedeemFeedback(res.message);
                }}
                className="mt-1 text-xs font-semibold text-[#1E3A5F] hover:text-[#0F766E] hover:underline cursor-pointer"
              >
                Đổi {store.siteSettings.pricing_config.coins_per_voucher} Xu → Voucher{' '}
                {formatVnd(store.siteSettings.pricing_config.voucher_discount)}
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Chuỗi Streak</span>
                <Flame className="w-4 h-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#1E3A5F] tabular-nums">
                {store.studyStats.current_streak} ngày
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Kỷ lục: {store.studyStats.longest_streak} ngày · {store.studyStats.pomodoro_minutes}p học
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Voucher {formatVnd(store.siteSettings.pricing_config.voucher_discount)}</span>
                <Tag className="w-4 h-4 text-[#0F766E]" />
              </div>
              {activeVoucher ? (
                <>
                  <p className="mt-2 text-base font-mono font-bold text-[#0F766E] truncate">
                    {activeVoucher}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeVoucher).catch(() => {});
                      setCopiedVoucher(true);
                      setTimeout(() => setCopiedVoucher(false), 1800);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:text-[#0F766E] cursor-pointer"
                  >
                    {copiedVoucher ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedVoucher ? 'Đã sao chép mã' : 'Sao chép mã'}
                  </button>
                </>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  Chưa có mã khả dụng. Tích đủ {store.siteSettings.pricing_config.coins_per_voucher} Xu để đổi ngay.
                </p>
              )}
            </div>
          </div>

          {redeemFeedback && (
            <p className="text-xs font-semibold text-[#0F766E] bg-[#0F766E]/10 border border-[#0F766E]/25 rounded-lg px-4 py-2.5">
              {redeemFeedback}
            </p>
          )}

          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-[#1E3A5F]">Lịch học Zoom của tôi</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đồng bộ trực tiếp từ collection <code className="font-mono">tutoring_bookings</code>.
                </p>
              </div>
              <Link
                to="/topics"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg whitespace-nowrap"
              >
                + Đặt lịch bài mới
              </Link>
            </div>

            {myStudentBookings.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Bạn chưa có lịch học nào. Hãy chọn một bài học để bắt đầu!
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {myStudentBookings.map((booking) => {
                  const topic = store.topics.find((t) => t.id === booking.topic_id);
                  const mentor = store.mentors.find((m) => m.id === booking.mentor_id);
                  if (!topic || !mentor) return null;
                  const meta = getBookingStatusMeta(booking.status);

                  return (
                    <div key={booking.id} className="py-5 first:pt-2 last:pb-0 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-[#1E3A5F]">{booking.id}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {topic.subject} {topic.grade_level}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums font-medium text-slate-700">
                              {booking.slot_label}
                            </span>
                          </div>
                          <h3 className="mt-1 text-base font-bold text-[#1E3A5F]">
                            {topic.topic_name}
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Mentor: <strong>{mentor.full_name}</strong> ({mentor.school_name}) ·{' '}
                            {booking.payment_type === 'package'
                              ? 'Dùng 1 lượt Gói học'
                              : formatVnd(booking.total_price)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-md ${meta.bgColor} ${meta.textColor}`}
                          >
                            {meta.label}
                          </span>

                          {booking.status === 'pending_payment' && (
                            <Link
                              to={`/booking/${booking.id}`}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg"
                            >
                              Thanh toán QR
                            </Link>
                          )}

                          {booking.status === 'waiting_mentor' && (
                            <Link
                              to={`/mentor/confirm/${booking.id}?token=${encodeURIComponent(
                                booking.confirm_token
                              )}`}
                              className="px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] border border-[#1E3A5F] rounded-lg hover:bg-[#1E3A5F] hover:text-white transition-colors"
                            >
                              Mở link xác nhận Mentor
                            </Link>
                          )}

                          {booking.status === 'confirmed' && (
                            <a
                              href={mentor.zoom_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Vào Zoom
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      {(booking.status === 'confirmed' || booking.status === 'completed') &&
                        !booking.thank_you_note && (
                          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row gap-2.5">
                            <input
                              type="text"
                              value={noteInputs[booking.id] || ''}
                              onChange={(e) =>
                                setNoteInputs((prev) => ({
                                  ...prev,
                                  [booking.id]: e.target.value,
                                }))
                              }
                              placeholder={`Gửi lời cảm ơn tới Mentor ${mentor.full_name} (hiển thị lên Bảng vàng)...`}
                              className="flex-1 h-10 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const text = noteInputs[booking.id];
                                if (text?.trim()) {
                                  await submitThankYouNote(booking.id, text);
                                  setNoteInputs((prev) => ({ ...prev, [booking.id]: '' }));
                                }
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-4 h-10 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Gửi lời cảm ơn
                            </button>
                          </div>
                        )}

                      {booking.status === 'rejected' && booking.refund_notice && (
                        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2">
                          {booking.refund_notice}
                        </p>
                      )}

                      {booking.thank_you_note && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#0F766E] bg-[#0F766E]/5 border border-[#0F766E]/20 rounded-lg px-3.5 py-2">
                          <p>
                            <strong>Lời cảm ơn đã gửi lên Bảng vàng:</strong> “{booking.thank_you_note}”
                          </p>
                          <Link
                            to="/study-corner#gratitude-wall"
                            className="font-bold text-[#1E3A5F] hover:text-[#0F766E] whitespace-nowrap"
                          >
                            Xem trên Bảng vàng →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB MENTOR */}
      {activeTab === 'mentor' && !myMentor && (
        <form
          onSubmit={handleRegisterMentor}
          className="mt-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">Đăng ký trở thành Mentor PeerTutor</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Điền số Zalo, link phòng Zoom và minh chứng điểm số. Hồ sơ sẽ lưu lên collection{' '}
              <code className="font-mono">mentor_profiles</code> để Admin phê duyệt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại Zalo</label>
              <input
                type="text"
                required
                value={zaloPhone}
                onChange={(e) => setZaloPhone(e.target.value)}
                placeholder="0912345678"
                className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Link phòng Zoom cá nhân</label>
              <input
                type="url"
                required
                value={zoomLink}
                onChange={(e) => setZoomLink(e.target.value)}
                placeholder="https://zoom.us/j/..."
                className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thành tích nổi bật</label>
              <input
                type="text"
                value={achievements}
                onChange={(e) => setAchievements(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Đường dẫn ảnh minh chứng (proof_image_url)</label>
              <input
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Giới thiệu ngắn phong cách dạy</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl cursor-pointer"
          >
            Gửi hồ sơ đăng ký Mentor
          </button>
        </form>
      )}

      {activeTab === 'mentor' && myMentor && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleSaveMentorContact}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-[#1E3A5F]">
                  Thông tin liên hệ Zalo & Phòng Zoom cá nhân
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lưu trực tiếp lên collection <code className="font-mono">mentor_profiles</code>.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                <CheckCircle2 className="w-4 h-4" />
                {myMentor.approval_status === 'approved'
                  ? 'Hồ sơ Mentor đã được Admin duyệt'
                  : myMentor.approval_status === 'pending'
                  ? 'Hồ sơ đang chờ Admin duyệt'
                  : 'Hồ sơ bị từ chối'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Số điện thoại Zalo nhận thông báo đặt lớp
                </label>
                <input
                  type="text"
                  value={zaloPhone}
                  onChange={(e) => setZaloPhone(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Link phòng Zoom cá nhân (mở khóa tự động khi bạn Đồng ý)
                </label>
                <input
                  type="url"
                  value={zoomLink}
                  onChange={(e) => setZoomLink(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Giới thiệu ngắn phong cách giảng dạy
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl transition-colors cursor-pointer"
              >
                Lưu thiết lập Zalo & Zoom
              </button>
              {profileSaved && (
                <span className="text-xs font-semibold text-[#0F766E]">
                  ✓ Đã cập nhật lên Cloud Firestore
                </span>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#1E3A5F]">
                  Tích chọn bài học có thể dạy ({myMentor.topic_ids.length} bài đã chọn)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mỗi lựa chọn ghi/xóa trực tiếp trong collection <code className="font-mono">mentor_topics</code>.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SUBJECTS.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setTopicSubjectFilter(subj)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      topicSubjectFilter === subj
                        ? 'bg-[#1E3A5F] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>

              <div className="space-y-4 pt-1">
                {GRADES.map((grade) => {
                  const gradeTopics = store.topics.filter(
                    (t) => t.subject === topicSubjectFilter && t.grade_level === grade
                  );
                  if (gradeTopics.length === 0) return null;

                  return (
                    <div key={grade} className="space-y-2">
                      <p className="text-xs font-bold text-slate-500">
                        {topicSubjectFilter} · Lớp {grade}
                      </p>
                      <div className="space-y-2">
                        {gradeTopics.map((topic) => {
                          const checked = myMentor.topic_ids.includes(topic.id);
                          return (
                            <label
                              key={topic.id}
                              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-[#0F766E]/5 border-[#0F766E]/40'
                                  : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleMyMentorTopic(topic.id)}
                                className="mt-0.5 w-4 h-4 accent-[#0F766E] rounded cursor-pointer"
                              />
                              <div className="text-sm">
                                <p className="font-semibold text-[#1E3A5F]">{topic.topic_name}</p>
                                <p className="text-xs text-slate-500 mt-0.5">{topic.description}</p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#1E3A5F]">Khung giờ rảnh 60 phút</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đồng bộ trực tiếp với collection <code className="font-mono">mentor_availability</code>.
                </p>
              </div>

              <div className="space-y-2.5">
                {mySlots.map((slot) => {
                  const held = isSlotHeld(slot);
                  const locked = slot.is_booked || held;
                  return (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 bg-[#F8FAFC]"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#1E3A5F] tabular-nums">
                          {slot.day_label || slot.session_date} · {slot.start_time}–{slot.end_time}
                        </p>
                        <p className="text-xs text-slate-500">
                          {slot.session_date} ·{' '}
                          {slot.is_booked
                            ? 'Đã xác nhận có học sinh đặt'
                            : held
                            ? 'Đang tạm khóa giữ chỗ (chờ thanh toán / xác nhận)'
                            : slot.is_available
                            ? 'Đang mở nhận học sinh'
                            : 'Đang tạm ẩn'}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => toggleMySlotAvailability(slot.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          slot.is_booked
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : held
                            ? 'bg-amber-100 text-amber-800 cursor-not-allowed'
                            : slot.is_available
                            ? 'bg-[#0F766E] text-white hover:bg-[#0B5C56] cursor-pointer'
                            : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 cursor-pointer'
                        }`}
                      >
                        {slot.is_booked
                          ? 'Đã kín'
                          : held
                          ? 'Đang giữ chỗ'
                          : slot.is_available
                          ? 'Đang mở'
                          : 'Đã tắt'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddSlot} className="pt-4 border-t border-slate-100 space-y-3">
                <p className="text-xs font-semibold text-slate-700">Thêm khung giờ rảnh mới</p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value)}
                    className="h-10 px-2.5 text-xs font-semibold bg-[#F8FAFC] border border-slate-300 rounded-lg"
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="h-10 px-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="time"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="h-10 px-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                  />
                  <input
                    type="time"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="h-10 px-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Thêm khung giờ rảnh
                </button>
              </form>
            </section>
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-4 border-b border-slate-100">
              Lịch dạy được học sinh đặt ({myIncomingMentorBookings.length})
            </h2>
            <div className="divide-y divide-slate-100 mt-2">
              {myIncomingMentorBookings.map((booking) => {
                const topic = store.topics.find((t) => t.id === booking.topic_id);
                const meta = getBookingStatusMeta(booking.status);
                return (
                  <div
                    key={booking.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#1E3A5F]">
                        {topic?.topic_name} · {booking.slot_label}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Học sinh: <strong>{booking.mentee_name}</strong> ({booking.mentee_class} ·{' '}
                        {booking.mentee_school}) · Tiền công:{' '}
                        <strong className="text-[#0F766E] tabular-nums">
                          {formatVnd(booking.mentor_payout)}
                        </strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md ${meta.bgColor} ${meta.textColor}`}
                      >
                        {meta.label}
                      </span>
                      {booking.status === 'confirmed' && (
                        <>
                          <a
                            href={myMentor.zoom_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg whitespace-nowrap"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Vào Zoom
                          </a>
                          <button
                            type="button"
                            onClick={() => markBookingCompleted(booking.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#0F766E] border border-[#0F766E]/40 hover:bg-[#0F766E]/5 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            Kết thúc buổi
                          </button>
                        </>
                      )}
                      <Link
                        to={`/mentor/confirm/${booking.id}?token=${encodeURIComponent(
                          booking.confirm_token
                        )}`}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg whitespace-nowrap"
                      >
                        Mở trang xác nhận
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
