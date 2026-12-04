import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';

interface GratitudeWallProps {
  title?: string;
  subtitle?: string;
  limit?: number;
}

export const GratitudeWall: React.FC<GratitudeWallProps> = ({
  title = 'Bảng vàng Lời Cảm Ơn Mentor',
  subtitle = 'Ghi nhận tự động từ nhận xét tích cực của học sinh ngay sau mỗi buổi học Zoom 60 phút.',
  limit = 4,
}) => {
  const { store } = usePeerTutor();

  const gratitudeItems = [...store.bookings]
    .filter((b) => b.status === 'completed' && Boolean(b.thank_you_note?.trim()))
    .sort((a, b) =>
      (b.thank_you_created_at || b.created_at || '').localeCompare(
        a.thank_you_created_at || a.created_at || ''
      )
    )
    .slice(0, limit);

  if (gratitudeItems.length === 0) {
    return null;
  }

  return (
    <section id="gratitude-wall" aria-labelledby="gratitude-wall-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 id="gratitude-wall-heading" className="text-2xl font-bold tracking-tight text-[#1E3A5F]">
            {title}
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">{subtitle}</p>
        </div>
        <Link
          to="/topics"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:text-[#0B5C56] transition-colors whitespace-nowrap shrink-0"
        >
          Xem tất cả bài học
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {gratitudeItems.map((booking) => {
          const mentor = store.mentors.find((m) => m.id === booking.mentor_id);
          const topic = store.topics.find((t) => t.id === booking.topic_id);
          if (!mentor || !topic) return null;

          return (
            <article
              key={booking.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    Học sinh {booking.mentee_class}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{booking.mentee_province}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {topic.subject} {topic.grade_level}
                  </span>
                </div>

                <p className="mt-3 text-[15px] leading-relaxed text-slate-800">
                  “{booking.thank_you_note}”
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-[#1E3A5F]">Mentor {mentor.full_name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{topic.topic_name}</span>
                </div>

                <Link
                  to={`/topics/${topic.id}?mentor=${mentor.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0B5C56] transition-colors whitespace-nowrap shrink-0"
                >
                  Học cùng Mentor này
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
