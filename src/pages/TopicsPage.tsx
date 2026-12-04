import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, RotateCcw, Search } from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { GRADES, SUBJECTS } from '../data/seedData';
import { GradeLevel, SubjectName } from '../types/peertutor';
import { formatVnd } from '../utils/format';

export const TopicsPage: React.FC = () => {
  const { store, isLoadingData } = usePeerTutor();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSubject = (searchParams.get('subject') as SubjectName | null) || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [selectedSubject, setSelectedSubject] = useState<SubjectName | 'all'>(
    SUBJECTS.includes(initialSubject as SubjectName) ? (initialSubject as SubjectName) : 'all'
  );
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel | 'all'>('all');
  const [query, setQuery] = useState(initialQuery);

  const approvedMentors = useMemo(
    () => store.mentors.filter((m) => m.approval_status === 'approved'),
    [store.mentors]
  );

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.topics.filter((topic) => {
      if (selectedSubject !== 'all' && topic.subject !== selectedSubject) return false;
      if (selectedGrade !== 'all' && topic.grade_level !== selectedGrade) return false;
      if (
        q &&
        !topic.topic_name.toLowerCase().includes(q) &&
        !topic.description.toLowerCase().includes(q) &&
        !topic.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [store.topics, selectedSubject, selectedGrade, query]);

  const handleReset = () => {
    setSelectedSubject('all');
    setSelectedGrade('all');
    setQuery('');
    setSearchParams({});
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#0F766E]">
            Bước 1 / 3 · Chọn bài học cần ôn
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E3A5F]">
            Danh mục Bài học THPT
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Bấm vào đúng bài học bạn đang vướng để xem ngay các Mentor đã đăng ký dạy bài đó cùng các khung giờ 60 phút còn trống ({formatVnd(store.siteSettings.pricing_config.single_price)}/buổi).
          </p>
        </div>

        <div className="text-xs text-slate-500 tabular-nums shrink-0">
          Đang hiển thị <strong className="text-[#1E3A5F]">{filteredTopics.length}</strong> /{' '}
          {store.topics.length} bài học
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên bài học hoặc từ khóa chuyên đề..."
            aria-label="Tìm theo tên bài học"
            className="w-full h-11 pl-10 pr-4 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20"
          />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Subject Filter Segmented Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">Môn học:</span>
            <button
              type="button"
              onClick={() => setSelectedSubject('all')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedSubject === 'all'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả môn
            </button>
            {SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  selectedSubject === subj
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          {/* Grade Level Filter Segmented Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">Khối lớp:</span>
            <button
              type="button"
              onClick={() => setSelectedGrade('all')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedGrade === 'all'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả
            </button>
            {GRADES.map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => setSelectedGrade(grade)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  selectedGrade === grade
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Lớp {grade}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Topic Grid */}
      {isLoadingData ? (
        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Đang tải danh mục bài học từ Cloud Firestore...
        </div>
      ) : store.topics.length === 0 ? (
        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-bold text-[#1E3A5F]">
            Collection <code className="font-mono text-[#0F766E]">topics</code> trên Firestore chưa có dữ liệu
          </p>
          <p className="text-sm text-slate-500">
            Hãy vào trang Quản trị và bấm nút “Khởi tạo dữ liệu mẫu” để tự động nạp toàn bộ 11 bảng dữ liệu lên Firestore.
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg"
          >
            Đi tới trang Quản trị (/admin)
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-[#1E3A5F]">
            Chưa tìm thấy bài học phù hợp với bộ lọc hiện tại
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Thử đổi môn học, khối lớp hoặc xóa từ khóa tìm kiếm để xem toàn bộ danh mục.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTopics.map((topic) => {
            const topicMentors = approvedMentors.filter((m) => m.topic_ids.includes(topic.id));
            const openSlotsCount = store.slots.filter(
              (s) =>
                topicMentors.some((m) => m.id === s.mentor_id) &&
                s.is_available &&
                !s.is_booked
            ).length;

            return (
              <Link
                key={topic.id}
                to={`/topics/${topic.id}`}
                className="group bg-white border border-slate-200 hover:border-[#0F766E] rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0F766E]">{topic.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>Lớp {topic.grade_level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{topicMentors.length} Mentor</span>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-[#1E3A5F] group-hover:text-[#0F766E] transition-colors">
                    {topic.topic_name}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {topic.description}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-600 tabular-nums">
                    {openSlotsCount > 0 ? (
                      <span className="text-[#0F766E] font-semibold">
                        {openSlotsCount} khung giờ trống
                      </span>
                    ) : (
                      <span className="text-slate-400">Tạm kín lịch tuần này</span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1E3A5F] group-hover:text-[#0F766E] transition-colors whitespace-nowrap">
                    Xem lịch Mentor
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
