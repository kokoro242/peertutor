import {
  DailyQuiz,
  MentorProfileDoc,
  MentorSlot,
  MentorTopicMapping,
  PackageOrder,
  SiteSettingDoc,
  SiteSettings,
  StudyGoalFeedItem,
  SubjectName,
  Topic,
  TutoringBooking,
  UserAccount,
  UserStudyStats,
} from '../types/peertutor';

export const SUBJECTS: SubjectName[] = ['Toán', 'Lý', 'Hóa', 'Tiếng Anh', 'Ngữ văn'];
export const GRADES = [10, 11, 12] as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  home_hero: {
    title: 'Gia sư đồng trang lứa theo từng bài học — 40.000đ cho 60 phút Zoom',
    subtitle:
      'Học sinh chỉ cần chọn đúng bài đang vướng, khớp ngay lịch rảnh của Mentor học sinh giỏi và xác nhận tức thì qua Zalo. Không cần đóng học phí cả khóa dài hạn.',
    announcement_banner:
      'Mini-Quiz 60 Giây mở lúc 21h00 tối nay · Tích đủ 100 Xu đổi ngay Voucher giảm 10.000đ cho buổi học 1-1',
    primary_cta: 'Tìm bài học ngay',
    footer_contact:
      'CLB Dự án PeerTutor · Hotline hỗ trợ Zalo: 0912 345 678 · Email: hotro@peertutor.vn',
  },
  pricing_config: {
    single_price: 40000,
    mentor_payout: 30000,
    web_fee: 10000,
    voucher_discount: 10000,
    coins_per_voucher: 100,
    bank_code: 'MB',
    bank_name: 'MB Bank (Ngân hàng Quân Đội)',
    bank_account: '0888202640000',
    bank_owner: 'DU AN GIAO DUC PEERTUTOR',
  },
  package_list: [
    {
      id: 'pkg-5',
      name: 'Gói Khởi động (5 buổi)',
      credits_count: 5,
      price: 190000,
      price_per_session: 38000,
      savings: 10000,
      audience: 'Phù hợp ôn kiểm tra giữa kỳ & 15 phút',
      description: 'Quét mã VietQR 1 lần, nhận ngay 5 lượt đặt lịch bài học bất kỳ ở mọi môn.',
    },
    {
      id: 'pkg-10',
      name: 'Gói Bứt phá (10 buổi)',
      credits_count: 10,
      price: 360000,
      price_per_session: 36000,
      savings: 40000,
      audience: 'Lựa chọn phổ biến nhất của Học sinh & Phụ huynh',
      description:
        'Cộng 10 lượt chọn bài linh hoạt, tự do chọn Mentor theo lịch rảnh từng tuần.',
      featured: true,
    },
    {
      id: 'pkg-20',
      name: 'Gói Đồng hành (20 buổi)',
      credits_count: 20,
      price: 700000,
      price_per_session: 35000,
      savings: 100000,
      audience: 'Dành cho Phụ huynh đặt lịch ôn tập dài hạn cho con',
      description:
        'Tối ưu chi phí chỉ 35.000đ/buổi 60 phút, bảo lưu lượt học trọn năm học.',
    },
  ],
  peerchill_audio: [
    {
      id: 'lofi',
      name: 'Lo-fi Đêm khuya',
      description: 'Giai điệu êm dịu giúp duy trì nhịp tập trung ổn định',
      base_freq: 220,
    },
    {
      id: 'rain',
      name: 'Tiếng mưa rơi',
      description: 'Âm thanh mưa nhẹ trên mái hiên giảm tiếng ồn xung quanh',
      base_freq: 174,
    },
    {
      id: 'cafe',
      name: 'Quán cà phê yên tĩnh',
      description: 'Không gian học tập nhẹ nhàng như góc thư viện',
      base_freq: 261,
    },
    {
      id: 'ocean',
      name: 'Sóng biển đêm',
      description: 'Nhịp sóng chậm rãi thư giãn tinh thần khi giải bài khó',
      base_freq: 146,
    },
  ],
  goal_presets: [
    'Làm xong 15 câu trắc nghiệm Phương trình lượng giác',
    'Ôn trọn công thức Este – Lipit & làm 10 câu vận dụng',
    'Hoàn thành 20 câu bài tập Câu bị động Tiếng Anh',
    'Giải 1 đề kiểm tra 15 phút Dao động điều hòa',
    'Viết xong dàn ý Nghị luận xã hội 200 chữ',
  ],
  quiz_open_hour: '21:00',
  zalo_template:
    '[PeerTutor] Bạn có lịch dạy mới! Học sinh: {mentee_name} ({mentee_class}) · Bài học: {topic_name} · Giờ học: {slot_label} (Zoom 60p) · Tiền công: 30.000đ. Bấm xác nhận ngay: /mentor/confirm/{booking_id}?token={confirm_token}',
};

export function siteSettingsToDocs(
  settings: SiteSettings,
  updatedBy: string
): SiteSettingDoc[] {
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  return [
    {
      id: 'home_hero',
      section_key: 'home_hero',
      content_data: settings.home_hero as unknown as Record<string, unknown>,
      updated_by: updatedBy,
      updated_at: now,
    },
    {
      id: 'pricing_config',
      section_key: 'pricing_config',
      content_data: settings.pricing_config as unknown as Record<string, unknown>,
      updated_by: updatedBy,
      updated_at: now,
    },
    {
      id: 'package_list',
      section_key: 'package_list',
      content_data: { items: settings.package_list },
      updated_by: updatedBy,
      updated_at: now,
    },
    {
      id: 'peerchill_audio',
      section_key: 'peerchill_audio',
      content_data: { items: settings.peerchill_audio },
      updated_by: updatedBy,
      updated_at: now,
    },
    {
      id: 'goal_presets',
      section_key: 'goal_presets',
      content_data: { items: settings.goal_presets },
      updated_by: updatedBy,
      updated_at: now,
    },
    {
      id: 'quiz_open_hour',
      section_key: 'quiz_open_hour',
      content_data: { value: settings.quiz_open_hour },
      updated_by: updatedBy,
      updated_at: now,
    },
    {
      id: 'zalo_template',
      section_key: 'zalo_template',
      content_data: { value: settings.zalo_template },
      updated_by: updatedBy,
      updated_at: now,
    },
  ];
}

export function docsToSiteSettings(docs: SiteSettingDoc[]): SiteSettings {
  const next: SiteSettings = {
    home_hero: { ...DEFAULT_SITE_SETTINGS.home_hero },
    pricing_config: { ...DEFAULT_SITE_SETTINGS.pricing_config },
    package_list: [...DEFAULT_SITE_SETTINGS.package_list],
    peerchill_audio: [...DEFAULT_SITE_SETTINGS.peerchill_audio],
    goal_presets: [...DEFAULT_SITE_SETTINGS.goal_presets],
    quiz_open_hour: DEFAULT_SITE_SETTINGS.quiz_open_hour,
    zalo_template: DEFAULT_SITE_SETTINGS.zalo_template,
  };

  for (const item of docs) {
    const data = item.content_data || {};
    if (item.section_key === 'home_hero') {
      next.home_hero = { ...next.home_hero, ...(data as SiteSettings['home_hero']) };
    } else if (item.section_key === 'pricing_config') {
      next.pricing_config = {
        ...next.pricing_config,
        ...(data as SiteSettings['pricing_config']),
      };
    } else if (item.section_key === 'package_list' && Array.isArray(data.items)) {
      next.package_list = data.items as SiteSettings['package_list'];
    } else if (item.section_key === 'peerchill_audio' && Array.isArray(data.items)) {
      next.peerchill_audio = data.items as SiteSettings['peerchill_audio'];
    } else if (item.section_key === 'goal_presets' && Array.isArray(data.items)) {
      next.goal_presets = data.items as string[];
    } else if (item.section_key === 'quiz_open_hour' && typeof data.value === 'string') {
      next.quiz_open_hour = data.value;
    } else if (item.section_key === 'zalo_template' && typeof data.value === 'string') {
      next.zalo_template = data.value;
    }
  }

  return next;
}

export function buildSeedPayload(adminUid: string, adminEmail: string, adminDisplayName: string) {
  const today = new Date().toISOString().slice(0, 10);
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const users: UserAccount[] = [
    {
      id: adminUid,
      full_name: adminDisplayName || 'Nguyễn Minh Anh',
      email: adminEmail,
      account_type: 'admin',
      school_name: 'THPT Chuyên Lê Hồng Phong',
      class_name: '11A2',
      province: 'Nam Định',
      phone: '0912345678',
      is_mentor: true,
      package_credits: 2,
    },
  ];

  const topics: Topic[] = [
    {
      id: 'toan-10-ham-so-bac-hai',
      subject: 'Toán',
      grade_level: 10,
      topic_name: 'Hàm số bậc hai & Parabol',
      description:
        'Xác định đỉnh, trục đối xứng, bảng biến thiên và bài toán tương giao parabol với đường thẳng.',
    },
    {
      id: 'toan-10-dinh-ly-cosin',
      subject: 'Toán',
      grade_level: 10,
      topic_name: 'Định lý Cô-sin & Hệ thức lượng tam giác',
      description:
        'Vận dụng định lý Cô-sin, định lý Sin và các công thức diện tích giải tam giác nhanh.',
    },
    {
      id: 'toan-11-pt-luong-giac',
      subject: 'Toán',
      grade_level: 11,
      topic_name: 'Phương trình lượng giác cơ bản',
      description:
        'Xử lý bẫy điều kiện xác định, gộp nghiệm trên đường tròn lượng giác và các dạng thường gặp.',
    },
    {
      id: 'toan-11-cap-so-cong',
      subject: 'Toán',
      grade_level: 11,
      topic_name: 'Cấp số cộng & Cấp số nhân',
      description:
        'Công thức số hạng tổng quát, tính tổng n số hạng đầu và bài toán thực tế lãi suất.',
    },
    {
      id: 'toan-11-xac-suat',
      subject: 'Toán',
      grade_level: 11,
      topic_name: 'Quy tắc đếm & Xác suất cổ điển',
      description:
        'Phân biệt chỉnh hợp – tổ hợp, đếm bằng phần bù và tránh trùng lặp biến cố.',
    },
    {
      id: 'toan-12-cuc-tri-ham-so',
      subject: 'Toán',
      grade_level: 12,
      topic_name: 'Cực trị & Đơn điệu hàm số (chứa tham số m)',
      description:
        'Kỹ thuật cô lập tham số m, xét dấu đạo hàm nhanh và biện luận cực trị hàm bậc 3, hàm hợp.',
    },
    {
      id: 'toan-12-tich-phan',
      subject: 'Toán',
      grade_level: 12,
      topic_name: 'Nguyên hàm – Tích phân & Ứng dụng diện tích',
      description:
        'Đổi biến số, tích phân từng phần bằng sơ đồ đường chéo và tính thể tích khối tròn xoay.',
    },
    {
      id: 'ly-10-chuyen-dong-bien-doi',
      subject: 'Lý',
      grade_level: 10,
      topic_name: 'Chuyển động thẳng biến đổi đều',
      description: 'Đọc đồ thị v–t, thiết lập phương trình chuyển động và bài toán hai xe gặp nhau.',
    },
    {
      id: 'ly-11-dao-dong-dieu-hoa',
      subject: 'Lý',
      grade_level: 11,
      topic_name: 'Dao động điều hòa & Vòng tròn lượng giác',
      description:
        'Sử dụng vòng tròn pha tìm thời gian ngắn nhất, quãng đường cực đại và độ lệch pha.',
    },
    {
      id: 'ly-12-mach-rlc',
      subject: 'Lý',
      grade_level: 12,
      topic_name: 'Mạch điện xoay chiều RLC & Cộng hưởng',
      description:
        'Giản đồ vectơ Fresnel, bài toán biến thiên C/L/ω đạt công suất cực đại.',
    },
    {
      id: 'hoa-10-lien-ket-hoa-hoc',
      subject: 'Hóa',
      grade_level: 10,
      topic_name: 'Cấu hình electron & Liên kết hóa học',
      description:
        'Viết nhanh cấu hình e nguyên tử/ion, xác định vị trí bảng tuần hoàn và liên kết cộng hóa trị.',
    },
    {
      id: 'hoa-11-can-bang-ph',
      subject: 'Hóa',
      grade_level: 11,
      topic_name: 'Cân bằng hóa học & Tính pH dung dịch',
      description:
        'Chuyển dịch cân bằng Le Chatelier, bảo toàn điện tích và trộn dung dịch axit – bazơ.',
    },
    {
      id: 'hoa-12-este-lipit',
      subject: 'Hóa',
      grade_level: 12,
      topic_name: 'Este – Lipit & Thủy phân trong môi trường kiềm',
      description:
        'Xử lý bẫy este của phenol, bảo toàn khối lượng và kỹ thuật quy đổi chất béo.',
    },
    {
      id: 'anh-10-cau-bi-dong',
      subject: 'Tiếng Anh',
      grade_level: 10,
      topic_name: 'Câu bị động (Passive Voice) & Các dạng đặc biệt',
      description:
        'Chuyển đổi bị động theo 8 thì thông dụng, bị động kép (It is said that) và bị động nhờ vả.',
    },
    {
      id: 'anh-11-menh-de-quan-he',
      subject: 'Tiếng Anh',
      grade_level: 11,
      topic_name: 'Mệnh đề quan hệ & Rút gọn mệnh đề quan hệ',
      description:
        'Phân biệt V-ing / V3-ed / To-V khi rút gọn và lỗi sai kinh điển về dấu phẩy trước that.',
    },
    {
      id: 'anh-12-dao-ngu-dieu-kien',
      subject: 'Tiếng Anh',
      grade_level: 12,
      topic_name: 'Câu điều kiện hỗn hợp & Cấu trúc đảo ngữ',
      description:
        'Đảo ngữ với Should / Were / Had, cấu trúc Not only... but also và bài tập viết lại câu.',
    },
    {
      id: 'van-11-nghi-luan-xa-hoi',
      subject: 'Ngữ văn',
      grade_level: 11,
      topic_name: 'Lập dàn ý & Viết đoạn Nghị luận xã hội 200 chữ',
      description:
        'Cấu trúc 5 bước mạch lạc, chọn dẫn chứng thời sự sắc bén và tránh diễn xuôi sáo rỗng.',
    },
    {
      id: 'van-12-phan-tich-tho',
      subject: 'Ngữ văn',
      grade_level: 12,
      topic_name: 'Kỹ thuật phân tích hình tượng & Mở bài ấn tượng',
      description:
        'Triển khai luận điểm so sánh liên hệ, phân tích nghệ thuật ngôn từ ăn điểm tuyệt đối.',
    },
  ];

  const mentorProfiles: MentorProfileDoc[] = [
    {
      id: 'mentor-1',
      user_id: adminUid,
      full_name: adminDisplayName || 'Nguyễn Minh Anh',
      school_name: 'THPT Chuyên Lê Hồng Phong',
      class_name: '11A2',
      province: 'Nam Định',
      bio: 'Giải Nhì HSG Toán tỉnh Nam Định, thích giảng chậm từng bước bằng bảng vẽ trực quan để bạn mất gốc cũng hiểu ngay.',
      achievements: 'Giải Nhì HSG Toán cấp Tỉnh · GPA 9.6',
      zalo_phone: '0912345678',
      zoom_link: 'https://zoom.us/j/89412035678',
      proof_image_url: 'https://peertutor.vn/proofs/hsg-toan-minh-anh.jpg',
      approval_status: 'approved',
      rating_avg: 4.9,
      sessions_completed: 28,
    },
    {
      id: 'mentor-2',
      user_id: 'user-m2',
      full_name: 'Trần Quốc Bảo',
      school_name: 'THPT Chuyên Hà Nội – Amsterdam',
      class_name: '12 Toán 1',
      province: 'Hà Nội',
      bio: 'Chuyên gỡ rối Hàm số, Tích phân và Lượng giác bằng sơ đồ tư duy ngắn gọn, tặng kèm bộ 15 câu chống sai ngu sau buổi học.',
      achievements: '9.8 Toán thử THPTQG · Huy chương Bạc Olympic Toán',
      zalo_phone: '0987654321',
      zoom_link: 'https://zoom.us/j/84520193344',
      proof_image_url: 'https://peertutor.vn/proofs/olympic-toan-bao.jpg',
      approval_status: 'approved',
      rating_avg: 5.0,
      sessions_completed: 42,
    },
    {
      id: 'mentor-3',
      user_id: 'user-m3',
      full_name: 'Lê Hoàng Phúc',
      school_name: 'THPT Nguyễn Thượng Hiền',
      class_name: '12A1',
      province: 'TP.HCM',
      bio: 'Dạy Vật lý theo trực giác hình học (vòng tròn lượng giác & giản đồ vectơ), không học vẹt công thức.',
      achievements: 'Giải Nhất HSG Vật lý TP.HCM · 9.5 Lý',
      zalo_phone: '0903456112',
      zoom_link: 'https://zoom.us/j/81192837465',
      proof_image_url: 'https://peertutor.vn/proofs/hsg-ly-phuc.jpg',
      approval_status: 'approved',
      rating_avg: 4.9,
      sessions_completed: 31,
    },
    {
      id: 'mentor-4',
      user_id: 'user-m4',
      full_name: 'Phạm Khánh Linh',
      school_name: 'THPT Chuyên Phan Bội Châu',
      class_name: '12 Hóa',
      province: 'Nghệ An',
      bio: 'Bóc tách các bài toán Este – Lipit và pH dung dịch theo tư duy bảo toàn 3 dòng, giúp tăng tốc giải trắc nghiệm gấp đôi.',
      achievements: 'Giải Ba HSG Quốc gia môn Hóa · GPA 9.5',
      zalo_phone: '0938112299',
      zoom_link: 'https://zoom.us/j/86654321987',
      proof_image_url: 'https://peertutor.vn/proofs/hsg-hoa-linh.jpg',
      approval_status: 'approved',
      rating_avg: 4.9,
      sessions_completed: 24,
    },
    {
      id: 'mentor-5',
      user_id: 'user-m5',
      full_name: 'Vũ Ngọc Thảo',
      school_name: 'THPT Chuyên Ngoại Ngữ',
      class_name: '12D1',
      province: 'Hà Nội',
      bio: 'IELTS 8.0, hướng dẫn ngữ pháp & luyện đề đọc hiểu sát chuẩn THPTQG, giải thích dễ hiểu như bạn cùng bàn.',
      achievements: 'IELTS 8.0 · Giải Nhất Tiếng Anh cấp Quận',
      zalo_phone: '0977223344',
      zoom_link: 'https://zoom.us/j/82233445566',
      proof_image_url: 'https://peertutor.vn/proofs/ielts-8-thao.jpg',
      approval_status: 'approved',
      rating_avg: 5.0,
      sessions_completed: 36,
    },
    {
      id: 'mentor-6',
      user_id: 'user-m6',
      full_name: 'Đỗ Thanh Hà',
      school_name: 'THPT Chuyên Lê Quý Đôn',
      class_name: '12 Văn',
      province: 'Đà Nẵng',
      bio: 'Chấm chữa trực tiếp từng câu văn trên màn hình Zoom, giúp bạn xây bộ dẫn chứng nghị luận xã hội sắc sảo và mạch lạc.',
      achievements: 'Giải Nhì HSG Ngữ văn TP Đà Nẵng · 9.25 Văn',
      zalo_phone: '0905887766',
      zoom_link: 'https://zoom.us/j/87766554433',
      proof_image_url: 'https://peertutor.vn/proofs/hsg-van-ha.jpg',
      approval_status: 'approved',
      rating_avg: 4.8,
      sessions_completed: 19,
    },
    {
      id: 'mentor-pending-1',
      user_id: 'user-p1',
      full_name: 'Bùi Đức Mạnh',
      school_name: 'THPT Chuyên Trần Phú',
      class_name: '11 Lý',
      province: 'Hải Phòng',
      bio: 'Muốn kèm các bạn khối 10–11 môn Toán và Vật lý, có bảng vẽ điện tử Wacom dạy qua Zoom rõ nét.',
      achievements: 'Giải Nhì HSG Vật lý Hải Phòng · GPA 9.4',
      zalo_phone: '0918445566',
      zoom_link: 'https://zoom.us/j/83456789012',
      proof_image_url: 'https://peertutor.vn/proofs/bang-diem-manh.jpg',
      approval_status: 'pending',
      rating_avg: 5.0,
      sessions_completed: 0,
    },
    {
      id: 'mentor-pending-2',
      user_id: 'user-p2',
      full_name: 'Hoàng Mai Chi',
      school_name: 'THPT Chu Văn An',
      class_name: '12A4',
      province: 'Hà Nội',
      bio: 'Yêu thích Hóa hữu cơ và Tiếng Anh giao tiếp học thuật, sẵn sàng kèm buổi tối từ 20h.',
      achievements: 'IELTS 7.5 · Điểm tổng kết Hóa 9.5',
      zalo_phone: '0966778899',
      zoom_link: 'https://zoom.us/j/89988776655',
      proof_image_url: 'https://peertutor.vn/proofs/ielts-chi.jpg',
      approval_status: 'pending',
      rating_avg: 5.0,
      sessions_completed: 0,
    },
  ];

  const mentorTopicsRaw: Array<[string, string[]]> = [
    [
      'mentor-1',
      [
        'toan-10-ham-so-bac-hai',
        'toan-11-pt-luong-giac',
        'toan-11-cap-so-cong',
        'toan-11-xac-suat',
      ],
    ],
    [
      'mentor-2',
      [
        'toan-10-dinh-ly-cosin',
        'toan-11-pt-luong-giac',
        'toan-11-xac-suat',
        'toan-12-cuc-tri-ham-so',
        'toan-12-tich-phan',
      ],
    ],
    [
      'mentor-3',
      [
        'ly-10-chuyen-dong-bien-doi',
        'ly-11-dao-dong-dieu-hoa',
        'ly-12-mach-rlc',
        'toan-12-tich-phan',
      ],
    ],
    ['mentor-4', ['hoa-10-lien-ket-hoa-hoc', 'hoa-11-can-bang-ph', 'hoa-12-este-lipit']],
    ['mentor-5', ['anh-10-cau-bi-dong', 'anh-11-menh-de-quan-he', 'anh-12-dao-ngu-dieu-kien']],
    ['mentor-6', ['van-11-nghi-luan-xa-hoi', 'van-12-phan-tich-tho']],
    [
      'mentor-pending-1',
      ['ly-10-chuyen-dong-bien-doi', 'ly-11-dao-dong-dieu-hoa', 'toan-11-pt-luong-giac'],
    ],
    ['mentor-pending-2', ['hoa-12-este-lipit', 'anh-12-dao-ngu-dieu-kien']],
  ];

  const mentorTopics: MentorTopicMapping[] = mentorTopicsRaw.flatMap(([mentorId, topicIds]) =>
    topicIds.map((topicId) => ({
      id: `${mentorId}__${topicId}`,
      mentor_id: mentorId,
      topic_id: topicId,
    }))
  );

  const slots: MentorSlot[] = [
    { id: 'slot-m1-1', mentor_id: 'mentor-1', session_date: '2026-12-08', day_label: 'T3', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: false },
    { id: 'slot-m1-2', mentor_id: 'mentor-1', session_date: '2026-12-10', day_label: 'T5', start_time: '20:00', end_time: '21:00', is_available: true, is_booked: true },
    { id: 'slot-m1-3', mentor_id: 'mentor-1', session_date: '2026-12-12', day_label: 'T7', start_time: '14:00', end_time: '15:00', is_available: true, is_booked: false },
    { id: 'slot-m1-4', mentor_id: 'mentor-1', session_date: '2026-12-13', day_label: 'CN', start_time: '09:00', end_time: '10:00', is_available: true, is_booked: false },

    { id: 'slot-m2-1', mentor_id: 'mentor-2', session_date: '2026-12-07', day_label: 'T2', start_time: '20:00', end_time: '21:00', is_available: true, is_booked: false },
    { id: 'slot-m2-2', mentor_id: 'mentor-2', session_date: '2026-12-09', day_label: 'T4', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: true },
    { id: 'slot-m2-3', mentor_id: 'mentor-2', session_date: '2026-12-11', day_label: 'T6', start_time: '20:30', end_time: '21:30', is_available: true, is_booked: false },
    { id: 'slot-m2-4', mentor_id: 'mentor-2', session_date: '2026-12-12', day_label: 'T7', start_time: '15:30', end_time: '16:30', is_available: true, is_booked: false },
    { id: 'slot-m2-5', mentor_id: 'mentor-2', session_date: '2026-12-13', day_label: 'CN', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: false },

    { id: 'slot-m3-1', mentor_id: 'mentor-3', session_date: '2026-12-08', day_label: 'T3', start_time: '20:00', end_time: '21:00', is_available: true, is_booked: false },
    { id: 'slot-m3-2', mentor_id: 'mentor-3', session_date: '2026-12-10', day_label: 'T5', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: false },
    { id: 'slot-m3-3', mentor_id: 'mentor-3', session_date: '2026-12-12', day_label: 'T7', start_time: '09:30', end_time: '10:30', is_available: true, is_booked: true },
    { id: 'slot-m3-4', mentor_id: 'mentor-3', session_date: '2026-12-13', day_label: 'CN', start_time: '15:00', end_time: '16:00', is_available: true, is_booked: false },

    { id: 'slot-m4-1', mentor_id: 'mentor-4', session_date: '2026-12-07', day_label: 'T2', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: false },
    { id: 'slot-m4-2', mentor_id: 'mentor-4', session_date: '2026-12-09', day_label: 'T4', start_time: '20:30', end_time: '21:30', is_available: true, is_booked: false },
    { id: 'slot-m4-3', mentor_id: 'mentor-4', session_date: '2026-12-12', day_label: 'T7', start_time: '14:00', end_time: '15:00', is_available: true, is_booked: false },
    { id: 'slot-m4-4', mentor_id: 'mentor-4', session_date: '2026-12-13', day_label: 'CN', start_time: '20:00', end_time: '21:00', is_available: true, is_booked: true },

    { id: 'slot-m5-1', mentor_id: 'mentor-5', session_date: '2026-12-08', day_label: 'T3', start_time: '20:30', end_time: '21:30', is_available: true, is_booked: false },
    { id: 'slot-m5-2', mentor_id: 'mentor-5', session_date: '2026-12-11', day_label: 'T6', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: false },
    { id: 'slot-m5-3', mentor_id: 'mentor-5', session_date: '2026-12-12', day_label: 'T7', start_time: '10:00', end_time: '11:00', is_available: true, is_booked: false },
    { id: 'slot-m5-4', mentor_id: 'mentor-5', session_date: '2026-12-13', day_label: 'CN', start_time: '16:00', end_time: '17:00', is_available: true, is_booked: false },

    { id: 'slot-m6-1', mentor_id: 'mentor-6', session_date: '2026-12-09', day_label: 'T4', start_time: '20:00', end_time: '21:00', is_available: true, is_booked: false },
    { id: 'slot-m6-2', mentor_id: 'mentor-6', session_date: '2026-12-12', day_label: 'T7', start_time: '19:30', end_time: '20:30', is_available: true, is_booked: false },
    { id: 'slot-m6-3', mentor_id: 'mentor-6', session_date: '2026-12-13', day_label: 'CN', start_time: '14:00', end_time: '15:00', is_available: true, is_booked: false },

    // Historical archived slots (keep referential integrity for completed gratitude bookings)
    { id: 'slot-hist-1', mentor_id: 'mentor-1', session_date: '2026-11-30', day_label: 'T7', start_time: '14:00', end_time: '15:00', is_available: false, is_booked: true },
    { id: 'slot-hist-2', mentor_id: 'mentor-2', session_date: '2026-11-29', day_label: 'CN', start_time: '19:30', end_time: '20:30', is_available: false, is_booked: true },
    { id: 'slot-hist-3', mentor_id: 'mentor-5', session_date: '2026-11-28', day_label: 'T6', start_time: '19:30', end_time: '20:30', is_available: false, is_booked: true },
    { id: 'slot-hist-4', mentor_id: 'mentor-4', session_date: '2026-11-27', day_label: 'T5', start_time: '20:00', end_time: '21:00', is_available: false, is_booked: true },
  ];

  const bookings: TutoringBooking[] = [
    {
      id: 'PT-1202-01',
      topic_id: 'toan-11-pt-luong-giac',
      mentor_id: 'mentor-2',
      mentor_user_id: 'user-m2',
      mentee_id: adminUid,
      mentee_name: adminDisplayName || 'Nguyễn Minh Anh',
      mentee_class: '11A2',
      mentee_school: 'THPT Chuyên Lê Hồng Phong',
      mentee_province: 'Nam Định',
      slot_id: 'slot-m2-2',
      slot_label: 'T4 · 19:30–20:30',
      payment_type: 'qr_single',
      voucher_code: '',
      total_price: 40000,
      mentor_payout: 30000,
      web_fee: 10000,
      zalo_notified_at: nowStr,
      confirm_token: 'tok-pt120201',
      status: 'confirmed',
      thank_you_note: '',
      created_at: nowStr,
    },
    {
      id: 'PT-1202-02',
      topic_id: 'hoa-12-este-lipit',
      mentor_id: 'mentor-4',
      mentor_user_id: 'user-m4',
      mentee_id: adminUid,
      mentee_name: adminDisplayName || 'Nguyễn Minh Anh',
      mentee_class: '11A2',
      mentee_school: 'THPT Chuyên Lê Hồng Phong',
      mentee_province: 'Nam Định',
      slot_id: 'slot-m4-4',
      slot_label: 'CN · 20:00–21:00',
      payment_type: 'qr_single',
      voucher_code: 'PT-XU10K-419',
      total_price: 30000,
      mentor_payout: 30000,
      web_fee: 0,
      zalo_notified_at: nowStr,
      confirm_token: 'tok-pt120202',
      status: 'waiting_mentor',
      thank_you_note: '',
      created_at: nowStr,
    },
    {
      id: 'PT-1202-03',
      topic_id: 'toan-11-xac-suat',
      mentor_id: 'mentor-1',
      mentor_user_id: adminUid,
      mentee_id: 'user-stu-2',
      mentee_name: 'Phạm Gia Huy',
      mentee_class: '11A5',
      mentee_school: 'THPT Giao Thủy A',
      mentee_province: 'Nam Định',
      slot_id: 'slot-m1-2',
      slot_label: 'T5 · 20:00–21:00',
      payment_type: 'qr_single',
      voucher_code: '',
      total_price: 40000,
      mentor_payout: 30000,
      web_fee: 10000,
      zalo_notified_at: nowStr,
      confirm_token: 'tok-pt120203',
      status: 'waiting_mentor',
      thank_you_note: '',
      created_at: nowStr,
    },
    {
      id: 'PT-1201-09',
      topic_id: 'ly-11-dao-dong-dieu-hoa',
      mentor_id: 'mentor-3',
      mentor_user_id: 'user-m3',
      mentee_id: 'user-stu-3',
      mentee_name: 'Trần Bảo Ngọc',
      mentee_class: '11B1',
      mentee_school: 'THPT Nguyễn Khuyến',
      mentee_province: 'TP.HCM',
      slot_id: 'slot-m3-3',
      slot_label: 'T7 · 09:30–10:30',
      payment_type: 'qr_single',
      voucher_code: '',
      total_price: 40000,
      mentor_payout: 30000,
      web_fee: 10000,
      zalo_notified_at: '',
      confirm_token: 'tok-pt120109',
      status: 'pending_admin_qr',
      thank_you_note: '',
      created_at: nowStr,
    },
    {
      id: 'PT-1130-14',
      topic_id: 'toan-11-xac-suat',
      mentor_id: 'mentor-1',
      mentor_user_id: adminUid,
      mentee_id: 'user-stu-4',
      mentee_name: 'Đặng Thu Trang',
      mentee_class: '11A2',
      mentee_school: 'THPT Trần Hưng Đạo',
      mentee_province: 'Nam Định',
      slot_id: 'slot-hist-1',
      slot_label: 'T7 · 14:00–15:00',
      payment_type: 'qr_single',
      voucher_code: '',
      total_price: 40000,
      mentor_payout: 30000,
      web_fee: 10000,
      zalo_notified_at: '2026-11-29 19:05',
      confirm_token: 'tok-hist1',
      status: 'completed',
      thank_you_note:
        'Mentor giảng bài Xác suất cực dễ hiểu, chỉ rõ mẹo dùng biến cố đối giúp mình đạt 9.25 bài kiểm tra 15 phút sáng nay!',
      thank_you_created_at: '2026-11-30',
      created_at: '2026-11-29 19:00',
    },
    {
      id: 'PT-1129-08',
      topic_id: 'toan-12-cuc-tri-ham-so',
      mentor_id: 'mentor-2',
      mentor_user_id: 'user-m2',
      mentee_id: 'user-stu-5',
      mentee_name: 'Lê Quang Minh',
      mentee_class: '12A1',
      mentee_school: 'THPT Yên Hòa',
      mentee_province: 'Hà Nội',
      slot_id: 'slot-hist-2',
      slot_label: 'CN · 19:30–20:30',
      payment_type: 'package',
      voucher_code: '',
      total_price: 36000,
      mentor_payout: 30000,
      web_fee: 6000,
      zalo_notified_at: '2026-11-28 20:20',
      confirm_token: 'tok-hist2',
      status: 'completed',
      thank_you_note:
        'Cảm ơn anh Quốc Bảo đã hệ thống lại cách cô lập tham số m chỉ trong 60 phút, đỡ sợ hẳn các câu vận dụng cao hàm hợp.',
      thank_you_created_at: '2026-11-29',
      created_at: '2026-11-28 20:15',
    },
    {
      id: 'PT-1128-11',
      topic_id: 'anh-11-menh-de-quan-he',
      mentor_id: 'mentor-5',
      mentor_user_id: 'user-m5',
      mentee_id: 'user-stu-6',
      mentee_name: 'Nguyễn Thảo Vy',
      mentee_class: '11D2',
      mentee_school: 'THPT Phan Châu Trinh',
      mentee_province: 'Đà Nẵng',
      slot_id: 'slot-hist-3',
      slot_label: 'T6 · 19:30–20:30',
      payment_type: 'qr_single',
      voucher_code: 'PT-XU10K-105',
      total_price: 30000,
      mentor_payout: 30000,
      web_fee: 0,
      zalo_notified_at: '2026-11-27 21:10',
      confirm_token: 'tok-hist3',
      status: 'completed',
      thank_you_note:
        'Dùng voucher đổi từ 100 Xu học với chị Ngọc Thảo chỉ tốn 30k mà hiểu trọn vẹn rút gọn mệnh đề quan hệ. Chị siêu kiên nhẫn!',
      thank_you_created_at: '2026-11-28',
      created_at: '2026-11-27 21:05',
    },
    {
      id: 'PT-1127-05',
      topic_id: 'hoa-12-este-lipit',
      mentor_id: 'mentor-4',
      mentor_user_id: 'user-m4',
      mentee_id: 'user-stu-7',
      mentee_name: 'Võ Đức Anh',
      mentee_class: '12A3',
      mentee_school: 'THPT Huỳnh Thúc Kháng',
      mentee_province: 'Nghệ An',
      slot_id: 'slot-hist-4',
      slot_label: 'T5 · 20:00–21:00',
      payment_type: 'qr_single',
      voucher_code: '',
      total_price: 40000,
      mentor_payout: 30000,
      web_fee: 10000,
      zalo_notified_at: '2026-11-26 19:50',
      confirm_token: 'tok-hist4',
      status: 'completed',
      thank_you_note:
        'Trước mình toàn mắc bẫy este của phenol, học 1 buổi cùng Khánh Linh xong giờ bấm máy 30 giây ra đáp án.',
      thank_you_created_at: '2026-11-27',
      created_at: '2026-11-26 19:45',
    },
  ];

  const packageOrders: PackageOrder[] = [
    {
      id: 'PKG-1202-01',
      buyer_id: 'user-parent-1',
      buyer_name: 'Phụ huynh Trần Thị Lan (HS 11A3)',
      buyer_phone: '0913554221',
      package_id: 'pkg-10',
      package_name: 'Gói Bứt phá (10 buổi)',
      credits_count: 10,
      amount_paid: 360000,
      payment_code: 'PTGOI-1202-01',
      status: 'pending_qr',
      created_at: nowStr,
    },
    {
      id: 'PKG-1129-04',
      buyer_id: adminUid,
      buyer_name: adminDisplayName || 'Nguyễn Minh Anh',
      buyer_phone: '0912345678',
      package_id: 'pkg-5',
      package_name: 'Gói Khởi động (5 buổi)',
      credits_count: 5,
      amount_paid: 190000,
      payment_code: 'PTGOI-1129-04',
      status: 'confirmed',
      created_at: '2026-11-29 20:10',
    },
  ];

  const dailyQuizzes: DailyQuiz[] = [
    {
      id: 'quiz-10',
      quiz_date: today,
      grade_level: 10,
      questions: [
        {
          id: 'q10-1',
          category_label: 'Câu 1 · Khởi động tư duy',
          question_text: 'Tính nhẩm nhanh: 99 × 47 bằng bao nhiêu?',
          options: ['4.653', '4.643', '4.753', '4.553'],
          correct_index: 0,
          short_explanation: 'Lấy 100 × 47 − 47 = 4.700 − 47 = 4.653.',
        },
        {
          id: 'q10-2',
          category_label: 'Câu 2 · Bẫy kiến thức kinh điển',
          question_text:
            'Parabol y = −2x² + 4x + 1 đạt giá trị lớn nhất bằng bao nhiêu và tại x bằng mấy?',
          options: ['Max = 3 tại x = 1', 'Max = 1 tại x = 1', 'Max = 3 tại x = −1', 'Max = 5 tại x = 2'],
          correct_index: 0,
          short_explanation:
            'Hoành độ đỉnh x = −b/(2a) = −4/(−4) = 1. Thay x = 1 vào hàm số được y = −2 + 4 + 1 = 3.',
          linked_topic_id: 'toan-10-ham-so-bac-hai',
        },
        {
          id: 'q10-3',
          category_label: 'Câu 3 · Tiếng Anh Gen Z',
          question_text: 'Thành ngữ "hit the books" trong ngữ cảnh ôn thi mang nghĩa nào sau đây?',
          options: ['Bắt đầu học tập chăm chỉ', 'Gấp sách lại đi ngủ', 'Mua thêm sách mới', 'Làm rơi sách vở'],
          correct_index: 0,
          short_explanation:
            '"Hit the books" là thành ngữ rất phổ biến trong đề ĐGNL, nghĩa là tập trung học bài nghiêm túc.',
        },
      ],
    },
    {
      id: 'quiz-11',
      quiz_date: today,
      grade_level: 11,
      questions: [
        {
          id: 'q11-1',
          category_label: 'Câu 1 · Khởi động tư duy',
          question_text: 'Một dãy số có quy luật: 2, 6, 12, 20, 30, ... Số tiếp theo là bao nhiêu?',
          options: ['40', '42', '44', '46'],
          correct_index: 1,
          short_explanation: 'Hiệu liên tiếp tăng đều: +4, +6, +8, +10, nên tiếp theo là 30 + 12 = 42.',
        },
        {
          id: 'q11-2',
          category_label: 'Câu 2 · Bẫy kiến thức kinh điển',
          question_text: 'Số nghiệm của phương trình tan(x) = 1 trên đoạn [0; 2π] là bao nhiêu?',
          options: ['1 nghiệm', '2 nghiệm', '3 nghiệm', '4 nghiệm'],
          correct_index: 1,
          short_explanation:
            'tan(x) = 1 ⇔ x = π/4 + kπ. Trên [0; 2π] có đúng 2 nghiệm là π/4 và 5π/4.',
          linked_topic_id: 'toan-11-pt-luong-giac',
        },
        {
          id: 'q11-3',
          category_label: 'Câu 3 · Tiếng Anh Gen Z',
          question_text: 'Chọn nghĩa đúng của thành ngữ "burn the midnight oil":',
          options: [
            'Thức khuya học bài hoặc làm việc',
            'Tắt đèn đi ngủ sớm',
            'Lãng phí thời gian vô ích',
            'Nấu ăn lúc nửa đêm',
          ],
          correct_index: 0,
          short_explanation:
            '"Burn the midnight oil" mô tả việc thức đêm miệt mài ôn tập hoặc làm việc.',
        },
      ],
    },
    {
      id: 'quiz-12',
      quiz_date: today,
      grade_level: 12,
      questions: [
        {
          id: 'q12-1',
          category_label: 'Câu 1 · Khởi động tư duy',
          question_text:
            'Nếu 3 máy in in 3 đề thi trong 3 phút, thì 9 máy in in 9 đề thi mất bao lâu?',
          options: ['1 phút', '3 phút', '6 phút', '9 phút'],
          correct_index: 1,
          short_explanation:
            'Mỗi máy in mất đúng 3 phút cho 1 đề thi, nên 9 máy chạy song song vẫn mất đúng 3 phút.',
        },
        {
          id: 'q12-2',
          category_label: 'Câu 2 · Bẫy kiến thức kinh điển',
          question_text:
            'Thủy phân hoàn toàn 1 mol phenyl axetat (CH₃COOC₆H₅) trong dung dịch NaOH dư cần tối đa bao nhiêu mol NaOH?',
          options: ['1 mol', '2 mol', '3 mol', '0,5 mol'],
          correct_index: 1,
          short_explanation:
            'Este của phenol khi thủy phân tạo CH₃COONa + C₆H₅ONa + H₂O nên tiêu tốn đúng 2 mol NaOH.',
          linked_topic_id: 'hoa-12-este-lipit',
        },
        {
          id: 'q12-3',
          category_label: 'Câu 3 · Tiếng Anh Gen Z',
          question_text: 'Trong đề thi THPTQG, "pass with flying colors" có nghĩa là gì?',
          options: [
            'Đỗ kỳ thi với điểm số xuất sắc',
            'Vừa đủ điểm qua môn',
            'Bỏ lỡ kỳ thi quan trọng',
            'Vẽ tranh đạt giải cao',
          ],
          correct_index: 0,
          short_explanation:
            '"Pass with flying colors" = vượt qua kỳ thi một cách rực rỡ, đạt thành tích rất cao.',
        },
      ],
    },
  ];

  const studyStats: UserStudyStats = {
    user_id: adminUid,
    school_name: 'THPT Chuyên Lê Hồng Phong',
    province: 'Nam Định',
    current_streak: 7,
    longest_streak: 12,
    study_coins: 125,
    pomodoro_minutes: 340,
    last_quiz_date: '2026-12-01',
    active_voucher_code: 'PT-XU10K-882',
    voucher_used: false,
    quiz_to_booking_clicks: 18,
  };

  const studyGoalsFeed: StudyGoalFeedItem[] = [
    {
      id: 'goal-1',
      user_id: adminUid,
      display_label: 'Học sinh 11A2 · Nam Định',
      goal_preset: 'Làm xong 15 câu trắc nghiệm Phương trình lượng giác',
      created_at: nowStr,
    },
    {
      id: 'goal-2',
      user_id: 'user-m2',
      display_label: 'Học sinh 12A1 · Hà Nội',
      goal_preset: 'Ôn trọn công thức Este – Lipit & làm 10 câu vận dụng',
      created_at: nowStr,
    },
    {
      id: 'goal-3',
      user_id: 'user-m6',
      display_label: 'Học sinh 10A4 · Đà Nẵng',
      goal_preset: 'Hoàn thành 20 câu bài tập Câu bị động Tiếng Anh',
      created_at: nowStr,
    },
    {
      id: 'goal-4',
      user_id: 'user-m3',
      display_label: 'Học sinh 12B3 · TP.HCM',
      goal_preset: 'Giải 1 đề kiểm tra 15 phút Dao động điều hòa',
      created_at: nowStr,
    },
    {
      id: 'goal-5',
      user_id: 'user-m4',
      display_label: 'Học sinh 11D1 · Nghệ An',
      goal_preset: 'Viết xong dàn ý Nghị luận xã hội 200 chữ',
      created_at: nowStr,
    },
  ];

  const siteSettingDocs = siteSettingsToDocs(DEFAULT_SITE_SETTINGS, adminEmail);

  return {
    users,
    topics,
    mentorProfiles,
    mentorTopics,
    slots,
    bookings,
    packageOrders,
    dailyQuizzes,
    studyStats,
    studyGoalsFeed,
    siteSettingDocs,
  };
}
