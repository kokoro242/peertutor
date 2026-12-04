import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Headphones, Package, Search } from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { SUBJECTS } from '../data/seedData';
import { GratitudeWall } from '../components/GratitudeWall';
import { formatVnd } from '../utils/format';

export const HomePage: React.FC = () => {
  const { store } = usePeerTutor();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const { home_hero, pricing_config, package_list, quiz_open_hour } = store.siteSettings;
  const minPackageUnitPrice = useMemo(() => {
    if (!package_list.length) return pricing_config.single_price;
    return Math.min(
      ...package_list.map((p) => Math.round(p.price / Math.max(1, p.credits_count)))
    );
  }, [package_list, pricing_config.single_price]);

  const approvedMentors = useMemo(
    () => store.mentors.filter((m) => m.approval_status === 'approved'),
    [store.mentors]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return store.topics
      .filter(
        (t) =>
          t.topic_name.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          `lớp ${t.grade_level}`.includes(q) ||
          t.description.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, store.topics]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length === 1) {
      navigate(`/topics/${searchResults[0].id}`);
      return;
    }
    navigate(`/topics?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const featuredTopic = store.topics.find((t) => t.id === 'toan-11-pt-luong-giac') || store.topics[0];
  const featuredMentorCount = featuredTopic
    ? approvedMentors.filter((m) => m.topic_ids.includes(featuredTopic.id)).length
    : 0;
  const featuredFreeSlots = featuredTopic
    ? store.slots.filter(
        (s) =>
          approvedMentors.some((m) => m.id === s.mentor_id && m.topic_ids.includes(featuredTopic.id)) &&
          s.is_available &&
          !s.is_booked
      ).length
    : 0;

  return (
    <div>
      {/* Optional CMS Announcement Strip */}
      {home_hero.announcement_banner && (
        <div className="bg-[#1E3A5F] text-white">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs sm:text-sm">
            <p className="text-slate-100">{home_hero.announcement_banner}</p>
            <Link
              to="/study-corner"
              className="font-semibold text-teal-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Mở Góc Tự Học →
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section: 2-Column Split + Quick Search */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Headline, Description, Quick Topic Search */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-sm font-semibold text-[#0F766E]">
                Học kèm 1-1 qua Zoom · Học sinh THPT toàn quốc
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#1E3A5F] leading-[1.16]">
                {home_hero.title}
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                {home_hero.subtitle}
              </p>
            </div>

            {/* Quick Search Box */}
            <div className="relative">
              <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm nhanh bài học (VD: Phương trình lượng giác, Este, Câu bị động...)"
                    aria-label="Tìm nhanh bài học"
                    className="w-full h-12 pl-11 pr-4 text-sm sm:text-base bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 px-6 bg-[#1E3A5F] hover:bg-[#152A45] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {home_hero.primary_cta}
                </button>
              </form>

              {/* Live Instant Autocomplete Results */}
              {searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-20 overflow-hidden">
                  {searchResults.length > 0 ? (
                    <ul className="divide-y divide-slate-100">
                      {searchResults.map((topic) => (
                        <li key={topic.id}>
                          <Link
                            to={`/topics/${topic.id}`}
                            className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1E3A5F] truncate">
                                {topic.topic_name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {topic.subject} · Lớp {topic.grade_level}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-[#0F766E] whitespace-nowrap shrink-0">
                              Chọn Mentor →
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-4 py-3 text-sm text-slate-500">
                      Không thấy bài học khớp “{searchQuery}”.{' '}
                      <Link to="/topics" className="text-[#0F766E] font-semibold underline">
                        Xem toàn bộ danh mục
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Subject Quick Filter Links */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 mr-1">Môn phổ biến:</span>
                {SUBJECTS.map((subj) => (
                  <Link
                    key={subj}
                    to={`/topics?subject=${encodeURIComponent(subj)}`}
                    className="px-3 py-1.5 text-xs font-medium text-[#1E3A5F] bg-white border border-slate-200 rounded-lg hover:border-[#0F766E] hover:text-[#0F766E] transition-colors whitespace-nowrap"
                  >
                    {subj}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Live Flow Card */}
          <div className="lg:col-span-5">
            <div className="h-full bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold text-[#0F766E]">
                  Quy trình đặt lịch 2 chạm · Không nhắn tin hỏi qua lại
                </p>
                <h2 className="mt-1.5 text-lg font-bold text-[#1E3A5F]">
                  Chọn bài trước — Khớp lịch Mentor ngay
                </h2>

                <ol className="mt-5 space-y-3.5 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#1E3A5F] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      1
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">Chọn đúng bài học đang vướng</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Hệ thống tự lọc Mentor dạy bài đó kèm khung giờ 60 phút còn trống.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#1E3A5F] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      2
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">
                        Quét VietQR {formatVnd(pricing_config.single_price)} hoặc trừ 1 lượt Gói học
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Áp dụng Voucher từ Góc Tự Học chỉ còn{' '}
                        {formatVnd(pricing_config.single_price - pricing_config.voucher_discount)}.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#0F766E] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      3
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">
                        Mentor xác nhận qua Zalo & mở phòng Zoom
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Học trực tiếp 1-1 trong 60 phút. Hoàn 100% lượt nếu Mentor báo bận.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                {featuredTopic ? (
                  <>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 truncate">
                        Bài nổi bật: {featuredTopic.topic_name}
                      </p>
                      <p className="text-xs font-semibold text-[#0F766E] mt-0.5 tabular-nums">
                        {featuredMentorCount} Mentor · {featuredFreeSlots} khung giờ trống tuần này
                      </p>
                    </div>
                    <Link
                      to={`/topics/${featuredTopic.id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Đặt thử
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">Chưa có bài học trên Firestore</p>
                      <p className="text-xs font-semibold text-[#1E3A5F] mt-0.5">
                        Vào trang Quản trị để bấm “Khởi tạo dữ liệu mẫu”
                      </p>
                    </div>
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Mở /admin
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Transparent Economics Strip */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Học phí chuẩn 1 buổi</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1E3A5F] tabular-nums">
              {formatVnd(pricing_config.single_price)}
            </p>
            <p className="mt-1 text-xs text-slate-600">60 phút kèm 1-1 qua Zoom</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Tiền công trả Mentor</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F766E] tabular-nums">
              {formatVnd(pricing_config.mentor_payout)}
            </p>
            <p className="mt-1 text-xs text-slate-600">Giữ nguyên 100% mọi buổi dạy</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Phí vận hành nền tảng</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1E3A5F] tabular-nums">
              {formatVnd(pricing_config.web_fee)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Giảm về 0đ khi dùng Voucher {pricing_config.coins_per_voucher} Xu
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Góc Tự Học buổi tối</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F766E] tabular-nums">0đ</p>
            <p className="mt-1 text-xs text-slate-600">
              PeerChill & Mini-Quiz {quiz_open_hour} miễn phí
            </p>
          </div>
        </div>
      </section>

      {/* Shortcuts to Gói học (/packages) & Góc Tự Học (/study-corner) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Gói học Shortcut */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A5F]">
                <Package className="w-4 h-4 text-[#0F766E]" />
                <span>Dành cho Học sinh & Phụ huynh</span>
              </div>
              <h2 className="mt-2.5 text-xl font-bold text-[#1E3A5F]">
                Gói học tiết kiệm — Chỉ từ {formatVnd(minPackageUnitPrice)}/buổi
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Quét VietQR 1 lần cho các gói buổi học linh hoạt. Học sinh tự do dùng lượt đặt bất kỳ bài học nào cần ôn mà không phải chuyển khoản lại từng buổi.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums">
                {package_list.map((pkg) => (
                  <span key={pkg.id}>
                    <strong className="text-[#1E3A5F]">{pkg.credits_count} buổi:</strong>{' '}
                    {formatVnd(pkg.price)}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <Link
                to="/packages"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg transition-colors whitespace-nowrap"
              >
                Xem bảng giá Gói học
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Góc Tự Học Shortcut */}
          <div className="bg-[#1E3A5F] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                <Headphones className="w-4 h-4" />
                <span>Miễn phí 0đ · Mở mỗi tối toàn quốc</span>
              </div>
              <h2 className="mt-2.5 text-xl font-bold text-white">
                Góc Tự Học PeerChill & Thử Thách 60 Giây lúc {quiz_open_hour}
              </h2>
              <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                Bật nhạc tập trung Lo-fi, chạy đồng hồ Pomodoro cùng hàng trăm bạn THPT và làm 3 câu Mini-Quiz mỗi tối để tích Xu đổi Voucher giảm {formatVnd(pricing_config.voucher_discount)}.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-teal-200 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Pomodoro 25p–5p (+5 Xu)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  {pricing_config.coins_per_voucher} Xu = Voucher {formatVnd(pricing_config.voucher_discount)}
                </span>
              </div>
            </div>

            <div>
              <Link
                to="/study-corner"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#1E3A5F] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                Vào Góc Tự Học ngay
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Wall of Mentor Gratitude (synced with /study-corner) */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-6">
        <GratitudeWall
          title="Lời cảm ơn Mentor từ các buổi học gần đây"
          subtitle="Hiển thị đồng bộ từ Bảng vàng Góc Tự Học — 100% ghi nhận thực tế sau khi hoàn thành 60 phút qua Zoom."
          limit={4}
        />
      </div>
    </div>
  );
};
