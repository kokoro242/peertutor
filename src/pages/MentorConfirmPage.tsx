import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  LogIn,
  ShieldAlert,
  Video,
  XCircle,
} from 'lucide-react';
import { db } from '../firebase';
import { usePeerTutor } from '../context/PeerTutorContext';
import { TutoringBooking } from '../types/peertutor';
import { formatVnd } from '../utils/format';

export const MentorConfirmPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const urlToken = (searchParams.get('token') || '').trim();

  const {
    store,
    firebaseUser,
    isAdmin,
    signInWithGoogle,
    mentorRespondBooking,
    markBookingCompleted,
  } = usePeerTutor();

  const [fetchedBooking, setFetchedBooking] = useState<TutoringBooking | null>(null);
  const [loadingBooking, setLoadingBooking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const storeBooking = store.bookings.find((b) => b.id === id);
  const booking = storeBooking || fetchedBooking;

  useEffect(() => {
    if (!firebaseUser || !id || storeBooking) return;
    let active = true;
    setLoadingBooking(true);
    getDoc(doc(db, 'tutoring_bookings', id))
      .then((snap) => {
        if (active && snap.exists()) {
          setFetchedBooking(snap.data() as TutoringBooking);
        }
      })
      .catch(() => {
        // Permission denied or missing doc handled cleanly in UI
      })
      .finally(() => {
        if (active) setLoadingBooking(false);
      });
    return () => {
      active = false;
    };
  }, [firebaseUser, id, storeBooking]);

  const topic = booking ? store.topics.find((t) => t.id === booking.topic_id) : undefined;
  const mentor = booking ? store.mentors.find((m) => m.id === booking.mentor_id) : undefined;

  if (!firebaseUser) {
    return (
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
        <p className="text-base font-extrabold text-[#1E3A5F]">
          Đăng nhập Mentor để xác nhận lớp học
        </p>
        <p className="text-xs text-slate-600 leading-relaxed">
          Đăng nhập tài khoản Google của Mentor để xác thực mã <code className="font-mono">confirm_token</code> và ghi trạng thái Đồng ý / Báo bận lên Cloud Firestore.
        </p>
        <button
          type="button"
          onClick={() => signInWithGoogle()}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Đăng nhập Google
        </button>
      </div>
    );
  }

  if (loadingBooking) {
    return (
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center">
        <p className="text-sm font-semibold text-[#1E3A5F]">Đang tải thông tin lớp học...</p>
      </div>
    );
  }

  if (!booking || !topic || !mentor) {
    return (
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
        <p className="text-base font-bold text-[#1E3A5F]">
          Không tìm thấy đơn đặt lịch hoặc bạn không có quyền xem
        </p>
        <p className="text-xs text-slate-500">
          Hãy chắc chắn bạn đã đăng nhập đúng tài khoản Mentor được đặt lịch.
        </p>
        <Link
          to="/"
          className="mt-2 inline-block px-4 py-2 text-sm font-semibold text-white bg-[#1E3A5F] rounded-lg"
        >
          Về trang chủ PeerTutor
        </Link>
      </div>
    );
  }

  const isTokenValid = Boolean(urlToken && urlToken === booking.confirm_token);
  const canActAsMentor = isAdmin || booking.mentor_user_id === firebaseUser.uid;

  if (!isTokenValid) {
    return (
      <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold text-rose-800">
            Mã xác thực confirm_token không hợp lệ
          </h1>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Đường dẫn xác nhận lớp học bắt buộc phải có tham số <code className="font-mono">?token=...</code> trùng khớp với <code className="font-mono">confirm_token</code> của đơn <strong className="font-mono">{booking.id}</strong> gửi qua Zalo.
          </p>
        </div>

        <div className="pt-2 flex flex-col gap-2">
          <Link
            to="/profile?tab=mentor"
            className="w-full py-2.5 text-xs font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl"
          >
            Mở link hợp lệ từ Hồ sơ Mentor
          </Link>
          <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-[#1E3A5F]">
            Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const isConfirmed = booking.status === 'confirmed' || booking.status === 'completed';
  const isRejected = booking.status === 'rejected';
  const isWaitingMentor =
    booking.status === 'waiting_mentor' || booking.status === 'pending_admin_qr';

  const handleRespond = async (accept: boolean) => {
    setSubmitting(true);
    setActionFeedback(null);
    try {
      const res = await mentorRespondBooking(booking.id, accept, urlToken);
      setActionFeedback(res);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteLesson = async () => {
    setSubmitting(true);
    try {
      await markBookingCompleted(booking.id);
      setActionFeedback({
        ok: true,
        message: 'Đã đánh dấu kết thúc buổi học. Học sinh có thể gửi lời cảm ơn lên Bảng vàng.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
        <Link to="/" className="text-base font-extrabold tracking-tight text-[#1E3A5F]">
          PeerTutor
        </Link>
        <span className="text-xs font-mono text-slate-500">Đơn {booking.id}</span>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-[#0F766E]">
          Xác thực Zalo hợp lệ · Mentor {mentor.full_name}
        </p>
        <h1 className="mt-1 text-xl font-extrabold text-[#1E3A5F]">
          {booking.status === 'completed'
            ? 'Buổi học đã hoàn thành'
            : isConfirmed
            ? 'Bạn đã nhận lớp học này'
            : isRejected
            ? 'Bạn đã báo bận lớp học này'
            : 'Xác nhận tham gia lớp học 60 phút'}
        </h1>
      </div>

      <div className="mt-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-3 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Học sinh</p>
            <p className="font-bold text-[#1E3A5F] mt-0.5">
              {booking.mentee_name} · Lớp {booking.mentee_class}
            </p>
            <p className="text-xs text-slate-500">
              {booking.mentee_school} ({booking.mentee_province})
            </p>
          </div>
          <GraduationCap className="w-5 h-5 text-[#1E3A5F]/60 shrink-0 mt-0.5" />
        </div>

        <div className="pt-2.5 border-t border-slate-200/80">
          <p className="text-xs text-slate-500">Bài học cần kèm</p>
          <p className="font-semibold text-slate-900 mt-0.5">{topic.topic_name}</p>
          <p className="text-xs text-slate-500">
            {topic.subject} · Lớp {topic.grade_level}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-500">Thời gian dạy qua Zoom</p>
            <p className="font-semibold text-[#1E3A5F] mt-0.5 inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-4 h-4 text-[#0F766E]" />
              {booking.slot_label} (60 phút)
            </p>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600">Tiền công Mentor nhận được</span>
          <span className="text-xl font-extrabold text-[#0F766E] tabular-nums">
            {formatVnd(booking.mentor_payout)}
          </span>
        </div>
      </div>

      {actionFeedback && (
        <div
          className={`mt-4 rounded-xl p-3 text-xs font-medium border ${
            actionFeedback.ok
              ? 'bg-[#0F766E]/10 border-[#0F766E]/30 text-[#0F766E]'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {actionFeedback.message}
        </div>
      )}

      {isWaitingMentor && (
        <div className="mt-5 space-y-2.5">
          {!canActAsMentor ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-800">
              Bạn đang đăng nhập bằng tài khoản học sinh ({firebaseUser.email}). Chỉ Mentor phụ trách ({mentor.full_name}) hoặc Admin mới có quyền bấm xác nhận lớp học này.
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleRespond(true)}
                className="w-full min-h-[52px] px-5 py-3.5 text-base font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-5 h-5" />
                {submitting ? 'Đang xác nhận...' : 'Đồng ý tham gia lớp học'}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleRespond(false)}
                className="w-full min-h-[50px] px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <XCircle className="w-4 h-4" />
                Báo bận / Từ chối
              </button>
            </>
          )}
        </div>
      )}

      {booking.status === 'pending_payment' && (
        <div className="mt-5 bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 leading-relaxed">
          Học sinh đang ở bước thanh toán VietQR (tạm giữ chỗ 15 phút). Nút xác nhận lớp học sẽ mở ngay sau khi học sinh hoàn tất thanh toán.
        </div>
      )}

      {isConfirmed && (
        <div className="mt-5 space-y-3">
          <div className="bg-[#0F766E]/10 border border-[#0F766E]/30 rounded-xl p-3.5 text-xs text-[#0F766E] font-medium flex items-start gap-2">
            <Video className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Đã mở khóa phòng Zoom cho học sinh và Mentor</p>
              <p className="font-mono mt-1 break-all text-[#1E3A5F]">{mentor.zoom_link}</p>
            </div>
          </div>

          <a
            href={mentor.zoom_link}
            target="_blank"
            rel="noreferrer"
            className="w-full min-h-[48px] px-4 py-3 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl flex items-center justify-center gap-2"
          >
            Mở phòng Zoom
            <ExternalLink className="w-4 h-4" />
          </a>

          {booking.status === 'confirmed' && canActAsMentor && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleCompleteLesson}
              className="w-full min-h-[44px] px-4 py-2.5 text-xs font-semibold text-[#0F766E] border border-[#0F766E]/40 hover:bg-[#0F766E]/5 rounded-xl cursor-pointer disabled:opacity-60"
            >
              Đánh dấu buổi học đã kết thúc
            </button>
          )}
        </div>
      )}

      {isRejected && (
        <div className="mt-5 bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800 leading-relaxed">
          {booking.refund_notice ||
            'Hệ thống đã mở lại khung giờ của bạn và tự động hoàn lượt / gửi thông báo hoàn tiền cho học sinh.'}
        </div>
      )}

      <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <Link to={`/booking/${booking.id}`} className="hover:text-[#1E3A5F] font-medium">
          ← Xem phía Học sinh
        </Link>
        <Link to="/profile?tab=mentor" className="hover:text-[#0F766E] font-medium">
          Quản lý lịch Mentor →
        </Link>
      </div>
    </div>
  );
};
