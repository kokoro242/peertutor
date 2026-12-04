import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Database,
  Headphones,
  LogIn,
  Plus,
  QrCode,
  Save,
  Settings,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { GRADES } from '../data/seedData';
import { DailyQuiz, GradeLevel, SiteSettings } from '../types/peertutor';
import { buildVietQrQuickLink, formatVnd, getBookingStatusMeta } from '../utils/format';

type AdminTab = 'mentors' | 'finance' | 'quiz' | 'cms';

export const AdminPage: React.FC = () => {
  const {
    store,
    firebaseUser,
    isAdmin,
    signInWithGoogle,
    setMentorApproval,
    adminConfirmBookingQr,
    adminConfirmPackageOrder,
    updateDailyQuiz,
    updateSiteSettings,
    seedSampleDataToFirestore,
  } = usePeerTutor();

  const [activeTab, setActiveTab] = useState<AdminTab>('mentors');

  // Seed Firestore state
  const [seeding, setSeeding] = useState(false);
  const [seedFeedback, setSeedFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Quiz editor state
  const [selectedQuizGrade, setSelectedQuizGrade] = useState<GradeLevel>(11);
  const currentQuizFromStore =
    store.dailyQuizzes.find((q) => q.grade_level === selectedQuizGrade) || store.dailyQuizzes[0];
  const [quizDraft, setQuizDraft] = useState<DailyQuiz | null>(currentQuizFromStore || null);
  const [quizSavedMsg, setQuizSavedMsg] = useState(false);

  // CMS draft state
  const [cmsDraft, setCmsDraft] = useState<SiteSettings>(store.siteSettings);
  const [cmsSavedMsg, setCmsSavedMsg] = useState(false);

  useEffect(() => {
    const found = store.dailyQuizzes.find((q) => q.grade_level === selectedQuizGrade) || store.dailyQuizzes[0];
    setQuizDraft(found || null);
  }, [store.dailyQuizzes, selectedQuizGrade]);

  useEffect(() => {
    setCmsDraft(store.siteSettings);
  }, [store.siteSettings]);

  const handleSelectQuizGrade = (grade: GradeLevel) => {
    setSelectedQuizGrade(grade);
    const found = store.dailyQuizzes.find((q) => q.grade_level === grade);
    if (found) setQuizDraft(found);
  };

  const handleSeedFirestore = async () => {
    setSeeding(true);
    setSeedFeedback(null);
    try {
      const result = await seedSampleDataToFirestore();
      setSeedFeedback(result);
    } catch (err) {
      setSeedFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'Khởi tạo dữ liệu thất bại.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const financeMetrics = useMemo(() => {
    const validBookings = store.bookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'completed' || b.status === 'waiting_mentor'
    );
    const totalSessions = validBookings.length;
    const totalStudentRevenue = validBookings.reduce((sum, b) => sum + b.total_price, 0);
    const totalMentorPayout = validBookings.reduce((sum, b) => sum + b.mentor_payout, 0);
    const totalWebNetFee = validBookings.reduce((sum, b) => sum + b.web_fee, 0);
    const voucherSessions = validBookings.filter((b) => Boolean(b.voucher_code)).length;
    return {
      validBookings,
      totalSessions,
      totalStudentRevenue,
      totalMentorPayout,
      totalWebNetFee,
      voucherSessions,
    };
  }, [store.bookings]);

  const pendingMentors = store.mentors.filter((m) => m.approval_status === 'pending');
  const approvedMentors = store.mentors.filter((m) => m.approval_status === 'approved');
  const pendingQrBookings = store.bookings.filter(
    (b) => b.status === 'pending_admin_qr' || b.status === 'pending_payment'
  );
  const pendingPkgOrders = store.packageOrders.filter((p) => p.status === 'pending_qr');

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizDraft) return;
    await updateDailyQuiz(quizDraft);
    setQuizSavedMsg(true);
    setTimeout(() => setQuizSavedMsg(false), 2200);
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    const sanitized: SiteSettings = {
      ...cmsDraft,
      peerchill_audio: cmsDraft.peerchill_audio
        .map((ch, idx) => ({
          id: ch.id.trim() || `channel-${idx + 1}`,
          name: ch.name.trim() || `Kênh ${idx + 1}`,
          description: ch.description.trim(),
          base_freq: Math.max(80, Math.min(880, Number(ch.base_freq) || 220)),
        }))
        .filter((ch) => ch.name.length > 0),
      goal_presets: cmsDraft.goal_presets.map((g) => g.trim()).filter(Boolean),
    };
    await updateSiteSettings(sanitized);
    setCmsDraft(sanitized);
    setCmsSavedMsg(true);
    setTimeout(() => setCmsSavedMsg(false), 2500);
  };

  const pricing = store.siteSettings.pricing_config;

  // Sign-In / Admin Gate
  if (!firebaseUser) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#1E3A5F]">
            Đăng nhập Quản trị viên (Admin)
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Đăng nhập bằng tài khoản Google quản trị để khởi tạo dữ liệu mẫu 11 collection lên Cloud Firestore, duyệt Mentor, đối soát {Math.round(pricing.mentor_payout / 1000)}k/{Math.round(pricing.web_fee / 1000)}k và chỉnh sửa CMS.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Đăng nhập Google Admin
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-3">
          <h1 className="text-xl font-extrabold text-[#1E3A5F]">
            Tài khoản chưa có quyền Quản trị (Admin)
          </h1>
          <p className="text-sm text-slate-600">
            Bạn đang đăng nhập bằng <strong>{firebaseUser.email}</strong>. Vui lòng sử dụng tài khoản quản trị dự án để thao tác trên trang /admin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header + 1-Click Firestore Seed Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#0F766E]">
            Bảng điều khiển Ban quản trị · Cloud Firestore (11 collections)
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E3A5F]">
            Quản trị & Đối soát (Admin)
          </h1>
        </div>

        <button
          type="button"
          disabled={seeding}
          onClick={handleSeedFirestore}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl transition-colors self-start md:self-auto whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          <Database className="w-4 h-4" />
          {seeding ? 'Đang khởi tạo lên Firestore...' : 'Khởi tạo dữ liệu mẫu'}
        </button>
      </div>

      {/* Seed Result Banner */}
      {seedFeedback && (
        <div
          className={`mt-5 rounded-xl p-4 text-sm font-medium border ${
            seedFeedback.ok
              ? 'bg-[#0F766E]/10 border-[#0F766E]/30 text-[#0F766E]'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {seedFeedback.message}
        </div>
      )}

      {/* Compact Live Firestore Collection Overview */}
      <div className="mt-5 bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 tabular-nums">
        <span className="font-semibold text-[#1E3A5F]">Trạng thái Firestore trực tiếp:</span>
        <span>topics: <strong>{store.topics.length}</strong></span>
        <span>mentor_profiles: <strong>{store.mentors.length}</strong></span>
        <span>mentor_topics: <strong>{store.mentorTopics.length}</strong></span>
        <span>mentor_availability: <strong>{store.slots.length}</strong></span>
        <span>tutoring_bookings: <strong>{store.bookings.length}</strong></span>
        <span>package_orders: <strong>{store.packageOrders.length}</strong></span>
        <span>daily_quizzes: <strong>{store.dailyQuizzes.length}</strong></span>
        <span>study_goals_feed: <strong>{store.studyGoalsFeed.length}</strong></span>
      </div>

      {/* 4 Admin Navigation Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-xl">
        <button
          type="button"
          onClick={() => setActiveTab('mentors')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'mentors'
              ? 'bg-white text-[#1E3A5F] shadow-sm'
              : 'text-slate-600 hover:text-[#1E3A5F]'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Duyệt Mentor ({pendingMentors.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'finance'
              ? 'bg-white text-[#1E3A5F] shadow-sm'
              : 'text-slate-600 hover:text-[#1E3A5F]'
          }`}
        >
          <QrCode className="w-4 h-4" />
          Xác nhận QR & Đối soát {Math.round(pricing.mentor_payout / 1000)}k/{Math.round(pricing.web_fee / 1000)}k
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('quiz')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'quiz'
              ? 'bg-white text-[#1E3A5F] shadow-sm'
              : 'text-slate-600 hover:text-[#1E3A5F]'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Bộ đề Mini-Quiz {store.siteSettings.quiz_open_hour}
        </button>

        <button
          type="button"
          onClick={() => {
            setCmsDraft(store.siteSettings);
            setActiveTab('cms');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'cms'
              ? 'bg-white text-[#1E3A5F] shadow-sm'
              : 'text-slate-600 hover:text-[#1E3A5F]'
          }`}
        >
          <Settings className="w-4 h-4" />
          Quản lý Nội dung & Cấu hình (CMS)
        </button>
      </div>

      {/* TAB 1: DUYỆT MENTOR */}
      {activeTab === 'mentors' && (
        <div className="mt-6 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#1E3A5F] pb-4 border-b border-slate-100">
              Hồ sơ Mentor chờ phê duyệt ({pendingMentors.length})
            </h2>

            {pendingMentors.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Hiện không có hồ sơ Mentor nào chờ duyệt.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {pendingMentors.map((mentor) => (
                  <div
                    key={mentor.id}
                    className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-base font-bold text-[#1E3A5F]">
                        {mentor.full_name} · Lớp {mentor.class_name} ({mentor.school_name})
                      </p>
                      <p className="text-xs font-semibold text-[#0F766E]">{mentor.achievements}</p>
                      <p className="text-xs text-slate-600">
                        Minh chứng: <span className="font-mono">{mentor.proof_image_url}</span> · Zalo:{' '}
                        <span className="font-mono">{mentor.zalo_phone}</span>
                      </p>
                      <p className="text-xs text-slate-500">{mentor.bio}</p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setMentorApproval(mentor.id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Phê duyệt
                      </button>
                      <button
                        type="button"
                        onClick={() => setMentorApproval(mentor.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        Từ chối
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-4 border-b border-slate-100">
              Danh sách Mentor đang hoạt động ({approvedMentors.length})
            </h2>
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Họ tên & Trường</th>
                    <th className="py-2.5 px-4 font-semibold">Zalo</th>
                    <th className="py-2.5 px-4 font-semibold">Bài đăng ký</th>
                    <th className="py-2.5 pl-4 font-semibold text-right">Buổi hoàn thành</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {approvedMentors.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#1E3A5F]">{m.full_name}</p>
                        <p className="text-xs text-slate-500">
                          {m.class_name} · {m.school_name}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">{m.zalo_phone}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{m.topic_ids.length} bài</td>
                      <td className="py-3 pl-4 text-right font-semibold text-[#0F766E]">
                        {m.sessions_completed} buổi
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: XÁC NHẬN QR & ĐỐI SOÁT 30K/10K */}
      {activeTab === 'finance' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Tổng buổi đã ghi nhận</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1E3A5F]">
                {financeMetrics.totalSessions} buổi
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Gồm {financeMetrics.voucherSessions} buổi áp dụng Voucher {formatVnd(pricing.voucher_discount)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Tổng thu học phí buổi học</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1E3A5F]">
                {formatVnd(financeMetrics.totalStudentRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Buổi lẻ QR & quy đổi Gói</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Tổng chi trả công Mentor</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0F766E]">
                {formatVnd(financeMetrics.totalMentorPayout)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {financeMetrics.totalSessions} × {formatVnd(pricing.mentor_payout)} (Giữ nguyên 100%)
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Doanh thu ròng nền tảng</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1E3A5F]">
                {formatVnd(financeMetrics.totalWebNetFee)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatVnd(pricing.web_fee)} buổi thường · 0đ buổi Voucher
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="text-base font-bold text-[#1E3A5F] pb-3 border-b border-slate-100">
                Giao dịch QR buổi lẻ chờ duyệt ({pendingQrBookings.length})
              </h2>
              {pendingQrBookings.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Không có giao dịch QR buổi lẻ nào đang chờ.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 mt-2">
                  {pendingQrBookings.map((b) => {
                    const topic = store.topics.find((t) => t.id === b.topic_id);
                    return (
                      <div key={b.id} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="text-xs">
                          <p className="font-mono font-bold text-[#1E3A5F]">
                            {b.id} · {formatVnd(b.total_price)}
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            {b.mentee_name} · {topic?.topic_name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => adminConfirmBookingQr(b.id)}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          Duyệt QR & Báo Zalo
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="text-base font-bold text-[#1E3A5F] pb-3 border-b border-slate-100">
                Đơn mua Gói học chờ duyệt QR ({pendingPkgOrders.length})
              </h2>
              {pendingPkgOrders.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Không có đơn mua gói nào đang chờ xác nhận.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 mt-2">
                  {pendingPkgOrders.map((order) => (
                    <div key={order.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <p className="font-mono font-bold text-[#1E3A5F]">
                          {order.payment_code} · {formatVnd(order.amount_paid)}
                        </p>
                        <p className="text-slate-600 mt-0.5">
                          {order.buyer_name} · {order.package_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => adminConfirmPackageOrder(order.id)}
                        className="px-3 py-1.5 text-xs font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        Duyệt & Cộng {order.credits_count} lượt
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-4 border-b border-slate-100">
              Bảng đối soát chi tiết {formatVnd(pricing.mentor_payout)} Mentor / {formatVnd(pricing.web_fee)} Nền tảng
            </h2>
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">Mã đơn</th>
                    <th className="py-2.5 px-3 font-semibold">Học sinh & Mentor</th>
                    <th className="py-2.5 px-3 font-semibold">Hình thức</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Thu HS</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Trả Mentor</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Phí Web</th>
                    <th className="py-2.5 pl-3 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {store.bookings.map((b) => {
                    const mentor = store.mentors.find((m) => m.id === b.mentor_id);
                    const meta = getBookingStatusMeta(b.status);
                    return (
                      <tr key={b.id}>
                        <td className="py-3 pr-3 font-mono font-semibold text-[#1E3A5F] whitespace-nowrap">
                          {b.id}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-medium text-slate-900">{b.mentee_name}</p>
                          <p className="text-xs text-slate-500">Mentor: {mentor?.full_name}</p>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">
                          {b.payment_type === 'package'
                            ? 'Lượt Gói học'
                            : b.voucher_code
                            ? `QR + ${b.voucher_code}`
                            : 'QR buổi lẻ'}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-slate-900">
                          {formatVnd(b.total_price)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[#0F766E]">
                          {formatVnd(b.mentor_payout)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[#1E3A5F]">
                          {formatVnd(b.web_fee)}
                        </td>
                        <td className="py-3 pl-3">
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded ${meta.bgColor} ${meta.textColor} whitespace-nowrap`}
                          >
                            {meta.label}
                          </span>
                          {b.status === 'rejected' && b.refund_notice && (
                            <p className="text-[11px] text-rose-700 mt-1 max-w-[240px]">
                              {b.refund_notice}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: BỘ ĐỀ MINI-QUIZ 21H */}
      {activeTab === 'quiz' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Tổng phút tự học Pomodoro</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1E3A5F]">
                {(store.studyStats.pomodoro_minutes + 1420).toLocaleString('vi-VN')} phút
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Số bộ đề đang lưu trên Firestore</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F766E]">
                {store.dailyQuizzes.length} bộ đề
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Lượt bấm từ Mini-Quiz sang Đặt Mentor</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1E3A5F]">
                {store.studyStats.quiz_to_booking_clicks || 0} lượt
              </p>
            </div>
          </div>

          {!quizDraft ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-[#1E3A5F]">
                Chưa có bộ đề Mini-Quiz trong collection <code className="font-mono">daily_quizzes</code>
              </p>
              <p className="text-xs text-slate-500">
                Bấm nút “Khởi tạo dữ liệu mẫu” ở góc trên bên phải để tạo sẵn bộ câu hỏi mẫu cho Khối 10, 11, 12.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSaveQuiz}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-[#1E3A5F]">
                    Quản lý Bộ 3 câu hỏi Mini-Quiz lúc {store.siteSettings.quiz_open_hour}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Lưu trực tiếp vào collection <code className="font-mono">daily_quizzes</code>.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleSelectQuizGrade(g)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer tabular-nums ${
                        selectedQuizGrade === g
                          ? 'bg-[#1E3A5F] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Khối {g}
                    </button>
                  ))}
                </div>
              </div>

              {quizDraft.questions.map((q, qIndex) => (
                <div
                  key={q.id}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <p className="text-xs font-bold text-[#0F766E]">{q.category_label}</p>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nội dung câu hỏi
                    </label>
                    <input
                      type="text"
                      value={q.question_text}
                      onChange={(e) => {
                        const nextQuestions = [...quizDraft.questions] as DailyQuiz['questions'];
                        nextQuestions[qIndex] = { ...q, question_text: e.target.value };
                        setQuizDraft({ ...quizDraft, questions: nextQuestions });
                      }}
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${q.id}`}
                          checked={q.correct_index === optIdx}
                          onChange={() => {
                            const nextQuestions = [...quizDraft.questions] as DailyQuiz['questions'];
                            nextQuestions[qIndex] = { ...q, correct_index: optIdx };
                            setQuizDraft({ ...quizDraft, questions: nextQuestions });
                          }}
                          aria-label={`Đáp án đúng ${String.fromCharCode(65 + optIdx)}`}
                          className="accent-[#0F766E] cursor-pointer"
                        />
                        <span className="text-xs font-bold text-slate-600 w-4">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOptions = [...q.options] as [string, string, string, string];
                            nextOptions[optIdx] = e.target.value;
                            const nextQuestions = [...quizDraft.questions] as DailyQuiz['questions'];
                            nextQuestions[qIndex] = { ...q, options: nextOptions };
                            setQuizDraft({ ...quizDraft, questions: nextQuestions });
                          }}
                          className="flex-1 h-9 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Giải thích ngắn (2 dòng sau khi nộp bài)
                      </label>
                      <input
                        type="text"
                        value={q.short_explanation}
                        onChange={(e) => {
                          const nextQuestions = [...quizDraft.questions] as DailyQuiz['questions'];
                          nextQuestions[qIndex] = { ...q, short_explanation: e.target.value };
                          setQuizDraft({ ...quizDraft, questions: nextQuestions });
                        }}
                        className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    {qIndex === 1 && (
                      <div>
                        <label className="block text-xs font-semibold text-[#0F766E] mb-1">
                          Bài học liên kết đề xuất Mentor (linked_topic_id)
                        </label>
                        <select
                          value={q.linked_topic_id || ''}
                          onChange={(e) => {
                            const nextQuestions = [...quizDraft.questions] as DailyQuiz['questions'];
                            nextQuestions[qIndex] = { ...q, linked_topic_id: e.target.value };
                            setQuizDraft({ ...quizDraft, questions: nextQuestions });
                          }}
                          className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-[#0F766E]/40 rounded-lg"
                        >
                          {store.topics.map((t) => (
                            <option key={t.id} value={t.id}>
                              [{t.subject} {t.grade_level}] {t.topic_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Lưu bộ đề Khối {selectedQuizGrade} lên Firestore
                </button>
                {quizSavedMsg && (
                  <span className="text-xs font-semibold text-[#0F766E]">
                    ✓ Đã lưu vào daily_quizzes
                  </span>
                )}
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 4: QUẢN LÝ NỘI DUNG & CẤU HÌNH (CMS) */}
      {activeTab === 'cms' && (
        <form onSubmit={handleSaveCms} className="mt-6 space-y-6">
          {/* 1. home_hero */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-3 border-b border-slate-100">
              1. Tiêu đề, Slogan, Banner Trang chủ & Chân trang (site_settings/home_hero)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiêu đề chính (Hero Headline)
                </label>
                <input
                  type="text"
                  value={cmsDraft.home_hero.title}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      home_hero: { ...cmsDraft.home_hero, title: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nhãn nút tìm kiếm chính (CTA)
                </label>
                <input
                  type="text"
                  value={cmsDraft.home_hero.primary_cta}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      home_hero: { ...cmsDraft.home_hero, primary_cta: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Slogan / Mô tả giới thiệu mô hình
              </label>
              <textarea
                rows={2}
                value={cmsDraft.home_hero.subtitle}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    home_hero: { ...cmsDraft.home_hero, subtitle: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:border-[#0F766E]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dải Banner thông báo đầu trang
                </label>
                <input
                  type="text"
                  value={cmsDraft.home_hero.announcement_banner}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      home_hero: { ...cmsDraft.home_hero, announcement_banner: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thông tin liên hệ chân trang
                </label>
                <input
                  type="text"
                  value={cmsDraft.home_hero.footer_contact}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      home_hero: { ...cmsDraft.home_hero, footer_contact: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </section>

          {/* 2. pricing_config & VietQR */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-3 border-b border-slate-100">
              2. Đơn giá buổi lẻ, Phân bổ tài chính & Tài khoản VietQR (site_settings/pricing_config)
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giá buổi lẻ (VNĐ)
                </label>
                <input
                  type="number"
                  value={cmsDraft.pricing_config.single_price}
                  onChange={(e) => {
                    const nextSingle = Number(e.target.value) || 0;
                    const nextWebFee = Math.max(0, nextSingle - cmsDraft.pricing_config.mentor_payout);
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: {
                        ...cmsDraft.pricing_config,
                        single_price: nextSingle,
                        web_fee: nextWebFee,
                      },
                    });
                  }}
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Công Mentor (VNĐ)
                </label>
                <input
                  type="number"
                  value={cmsDraft.pricing_config.mentor_payout}
                  onChange={(e) => {
                    const nextPayout = Number(e.target.value) || 0;
                    const nextWebFee = Math.max(0, cmsDraft.pricing_config.single_price - nextPayout);
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: {
                        ...cmsDraft.pricing_config,
                        mentor_payout: nextPayout,
                        web_fee: nextWebFee,
                      },
                    });
                  }}
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phí Web (VNĐ)
                </label>
                <input
                  type="number"
                  value={cmsDraft.pricing_config.web_fee}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: {
                        ...cmsDraft.pricing_config,
                        web_fee: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giảm Voucher (VNĐ)
                </label>
                <input
                  type="number"
                  value={cmsDraft.pricing_config.voucher_discount}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: {
                        ...cmsDraft.pricing_config,
                        voucher_discount: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Xu đổi 1 Voucher
                </label>
                <input
                  type="number"
                  value={cmsDraft.pricing_config.coins_per_voucher}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: {
                        ...cmsDraft.pricing_config,
                        coins_per_voucher: Number(e.target.value) || 100,
                      },
                    })
                  }
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã ngân hàng VietQR (VD: MB, VCB, TCB)
                </label>
                <input
                  type="text"
                  value={cmsDraft.pricing_config.bank_code || 'MB'}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: {
                        ...cmsDraft.pricing_config,
                        bank_code: e.target.value.toUpperCase(),
                      },
                    })
                  }
                  placeholder="MB"
                  className="w-full h-10 px-3 text-sm font-mono uppercase bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên ngân hàng hiển thị
                </label>
                <input
                  type="text"
                  value={cmsDraft.pricing_config.bank_name}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: { ...cmsDraft.pricing_config, bank_name: e.target.value },
                    })
                  }
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  value={cmsDraft.pricing_config.bank_account}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: { ...cmsDraft.pricing_config, bank_account: e.target.value },
                    })
                  }
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chủ tài khoản
                </label>
                <input
                  type="text"
                  value={cmsDraft.pricing_config.bank_owner}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      pricing_config: { ...cmsDraft.pricing_config, bank_owner: e.target.value },
                    })
                  }
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-600">
              <p className="font-semibold text-[#1E3A5F]">Xem trước VietQR Quick Link:</p>
              <p className="font-mono text-[11px] text-[#0F766E] break-all mt-1">
                {buildVietQrQuickLink({
                  bankCode: cmsDraft.pricing_config.bank_code || 'MB',
                  bankAccount: cmsDraft.pricing_config.bank_account,
                  bankOwner: cmsDraft.pricing_config.bank_owner,
                  amount: cmsDraft.pricing_config.single_price,
                  addInfo: 'PT-MAU001',
                })}
              </p>
            </div>
          </section>

          {/* 3. package_list */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-3 border-b border-slate-100">
              3. Cấu hình 3 Gói học (site_settings/package_list)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {cmsDraft.package_list.map((pkg, idx) => (
                <div
                  key={pkg.id}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500">Gói #{idx + 1}</span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F766E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(pkg.featured)}
                        onChange={(e) => {
                          const next = cmsDraft.package_list.map((p, i) => ({
                            ...p,
                            featured: i === idx ? e.target.checked : false,
                          }));
                          setCmsDraft({ ...cmsDraft, package_list: next });
                        }}
                        className="accent-[#0F766E]"
                      />
                      Gói nổi bật
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Tên gói học</label>
                    <input
                      type="text"
                      value={pkg.name}
                      onChange={(e) => {
                        const next = [...cmsDraft.package_list];
                        next[idx] = { ...pkg, name: e.target.value };
                        setCmsDraft({ ...cmsDraft, package_list: next });
                      }}
                      className="w-full h-9 px-2.5 text-sm font-bold text-[#1E3A5F] bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Số buổi</label>
                      <input
                        type="number"
                        min={1}
                        value={pkg.credits_count}
                        onChange={(e) => {
                          const next = [...cmsDraft.package_list];
                          next[idx] = { ...pkg, credits_count: Number(e.target.value) || 1 };
                          setCmsDraft({ ...cmsDraft, package_list: next });
                        }}
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Giá gói (VNĐ)</label>
                      <input
                        type="number"
                        min={0}
                        value={pkg.price}
                        onChange={(e) => {
                          const next = [...cmsDraft.package_list];
                          next[idx] = { ...pkg, price: Number(e.target.value) || 0 };
                          setCmsDraft({ ...cmsDraft, package_list: next });
                        }}
                        className="w-full h-9 px-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Đối tượng phù hợp</label>
                    <input
                      type="text"
                      value={pkg.audience}
                      onChange={(e) => {
                        const next = [...cmsDraft.package_list];
                        next[idx] = { ...pkg, audience: e.target.value };
                        setCmsDraft({ ...cmsDraft, package_list: next });
                      }}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Mô tả gói học</label>
                    <textarea
                      rows={2}
                      value={pkg.description}
                      onChange={(e) => {
                        const next = [...cmsDraft.package_list];
                        next[idx] = { ...pkg, description: e.target.value };
                        setCmsDraft({ ...cmsDraft, package_list: next });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. peerchill_audio */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#0F766E]" />
                <h2 className="text-base font-bold text-[#1E3A5F]">
                  4. Danh sách kênh âm thanh PeerChill (site_settings/peerchill_audio)
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    peerchill_audio: [
                      ...cmsDraft.peerchill_audio,
                      {
                        id: `channel-${Date.now().toString(36)}`,
                        name: 'Nhạc tập trung mới',
                        description: 'Âm thanh nhẹ nhàng không lời',
                        base_freq: 220,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] border border-[#0F766E] hover:bg-[#0F766E] hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm kênh âm thanh
              </button>
            </div>

            <div className="space-y-3">
              {cmsDraft.peerchill_audio.map((ch, idx) => (
                <div
                  key={`${ch.id}-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5"
                >
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Tên kênh hiển thị
                    </label>
                    <input
                      type="text"
                      value={ch.name}
                      onChange={(e) => {
                        const next = [...cmsDraft.peerchill_audio];
                        next[idx] = { ...ch, name: e.target.value };
                        setCmsDraft({ ...cmsDraft, peerchill_audio: next });
                      }}
                      className="w-full h-9 px-3 text-xs sm:text-sm font-semibold text-[#1E3A5F] bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Mô tả ngắn
                    </label>
                    <input
                      type="text"
                      value={ch.description}
                      onChange={(e) => {
                        const next = [...cmsDraft.peerchill_audio];
                        next[idx] = { ...ch, description: e.target.value };
                        setCmsDraft({ ...cmsDraft, peerchill_audio: next });
                      }}
                      className="w-full h-9 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Tần số nền (Hz)
                    </label>
                    <input
                      type="number"
                      min={80}
                      max={880}
                      value={ch.base_freq}
                      onChange={(e) => {
                        const next = [...cmsDraft.peerchill_audio];
                        next[idx] = { ...ch, base_freq: Number(e.target.value) || 220 };
                        setCmsDraft({ ...cmsDraft, peerchill_audio: next });
                      }}
                      className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={cmsDraft.peerchill_audio.length <= 1}
                      onClick={() =>
                        setCmsDraft({
                          ...cmsDraft,
                          peerchill_audio: cmsDraft.peerchill_audio.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label={`Xóa kênh ${ch.name}`}
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. goal_presets */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#1E3A5F]">
                5. Danh sách Mục tiêu mẫu PeerChill (site_settings/goal_presets)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setCmsDraft({
                    ...cmsDraft,
                    goal_presets: [...cmsDraft.goal_presets, 'Hoàn thành 5 bài tập ôn thi cuối kỳ'],
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] border border-[#0F766E] hover:bg-[#0F766E] hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm mục tiêu mẫu
              </button>
            </div>

            <div className="space-y-2.5">
              {cmsDraft.goal_presets.map((preset, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="text-xs font-mono text-slate-400 w-6 text-right tabular-nums">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={preset}
                    onChange={(e) => {
                      const next = [...cmsDraft.goal_presets];
                      next[idx] = e.target.value;
                      setCmsDraft({ ...cmsDraft, goal_presets: next });
                    }}
                    className="flex-1 h-10 px-3 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg focus:bg-white focus:border-[#0F766E]"
                  />
                  <button
                    type="button"
                    disabled={cmsDraft.goal_presets.length <= 1}
                    onClick={() =>
                      setCmsDraft({
                        ...cmsDraft,
                        goal_presets: cmsDraft.goal_presets.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label="Xóa mục tiêu mẫu"
                    className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 6. quiz_open_hour & zalo_template */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#1E3A5F] pb-3 border-b border-slate-100">
              6. Giờ mở Mini-Quiz & Mẫu tin nhắn Zalo (site_settings/quiz_open_hour · zalo_template)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giờ mở Mini-Quiz hằng ngày
                </label>
                <input
                  type="text"
                  value={cmsDraft.quiz_open_hour}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, quiz_open_hour: e.target.value })}
                  placeholder="21:00"
                  className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Hiển thị đồng bộ tại Trang chủ, Góc Tự Học & Quản trị.
                </p>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mẫu tin nhắn thông báo Zalo gửi Mentor
                </label>
                <textarea
                  rows={3}
                  value={cmsDraft.zalo_template}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, zalo_template: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Biến hỗ trợ:{' '}
                  <code className="font-mono">
                    {'{mentee_name}'} {'{mentee_class}'} {'{topic_name}'} {'{slot_label}'}{' '}
                    {'{booking_id}'} {'{confirm_token}'}
                  </code>
                </p>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Lưu lên Firestore & Áp dụng toàn trang
            </button>
            {cmsSavedMsg && (
              <span className="text-sm font-semibold text-[#0F766E]">
                ✓ Đã đồng bộ toàn bộ 7 mục cấu hình CMS vào collection site_settings!
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
};
