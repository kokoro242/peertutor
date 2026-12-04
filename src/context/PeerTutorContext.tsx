import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  buildSeedPayload,
  DEFAULT_SITE_SETTINGS,
  docsToSiteSettings,
  siteSettingsToDocs,
} from '../data/seedData';
import {
  ApprovalStatus,
  DailyQuiz,
  GradeLevel,
  LeaderboardEntry,
  MentorProfile,
  MentorProfileDoc,
  MentorSlot,
  MentorTopicMapping,
  PackageOrder,
  PeerTutorStore,
  SiteSettingDoc,
  SiteSettings,
  StudyGoalFeedItem,
  Topic,
  TutoringBooking,
  UserAccount,
  UserStudyStats,
} from '../types/peertutor';
import { formatVnd, generateConfirmToken, isSlotHeld } from '../utils/format';

const EMPTY_STUDY_STATS: UserStudyStats = {
  user_id: '',
  school_name: '',
  province: '',
  current_streak: 0,
  longest_streak: 0,
  study_coins: 0,
  pomodoro_minutes: 0,
  last_quiz_date: '',
  active_voucher_code: '',
  voucher_used: false,
  quiz_to_booking_clicks: 0,
};

interface PeerTutorContextValue {
  store: PeerTutorStore;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isLoadingData: boolean;
  isAdmin: boolean;
  firestoreError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  // Booking flow
  createBooking: (topicId: string, mentorId: string, slotId: string) => Promise<TutoringBooking | null>;
  applyVoucherToBooking: (bookingId: string, code: string) => Promise<{ ok: boolean; message: string }>;
  removeVoucherFromBooking: (bookingId: string) => Promise<void>;
  confirmQrPayment: (bookingId: string) => Promise<{ ok: boolean; message: string }>;
  payWithPackageCredit: (bookingId: string) => Promise<{ ok: boolean; message: string }>;
  mentorRespondBooking: (
    bookingId: string,
    accept: boolean,
    providedToken: string
  ) => Promise<{ ok: boolean; message: string }>;
  markBookingCompleted: (bookingId: string) => Promise<void>;
  submitThankYouNote: (bookingId: string, note: string) => Promise<void>;
  // Package flow
  createPackageOrder: (
    packageId: string,
    buyerName?: string,
    buyerPhone?: string,
    instantApprove?: boolean
  ) => Promise<string>;
  // Study corner & coins
  completePomodoroSession: (minutes: number, goalText?: string, gradeLevel?: GradeLevel) => Promise<void>;
  publishStudyGoal: (goalText: string, gradeLevel?: GradeLevel) => Promise<void>;
  completeDailyQuiz: (grade: GradeLevel, correctCount: number) => Promise<void>;
  redeemVoucher: () => Promise<{ ok: boolean; message: string; code?: string }>;
  trackQuizToBookingClick: () => Promise<void>;
  // Persistent ambient audio (PeerChill)
  activeChannelId: string | null;
  isAudioPlaying: boolean;
  audioVolume: number;
  setAudioVolume: (volume: number) => void;
  toggleAmbientChannel: (channelId: string) => void;
  stopAmbientAudio: () => void;
  // User / Mentor Profile settings
  updateMyUserProfile: (updates: Partial<Pick<UserAccount, 'full_name' | 'school_name' | 'class_name' | 'province' | 'phone'>>) => Promise<void>;
  registerAsMentor: (zaloPhone: string, zoomLink: string, proofUrl: string, bio: string, achievements: string) => Promise<void>;
  updateMyMentorProfile: (updates: { zalo_phone?: string; zoom_link?: string; bio?: string }) => Promise<void>;
  toggleMyMentorTopic: (topicId: string) => Promise<void>;
  toggleMySlotAvailability: (slotId: string) => Promise<void>;
  addMyMentorSlot: (dayLabel: string, sessionDate: string, startTime: string, endTime: string) => Promise<void>;
  // Admin actions
  setMentorApproval: (mentorId: string, status: ApprovalStatus) => Promise<void>;
  adminConfirmBookingQr: (bookingId: string) => Promise<void>;
  adminConfirmPackageOrder: (orderId: string) => Promise<void>;
  updateDailyQuiz: (quiz: DailyQuiz) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings) => Promise<void>;
  seedSampleDataToFirestore: () => Promise<{ ok: boolean; message: string }>;
}

const PeerTutorContext = createContext<PeerTutorContextValue | null>(null);

function nowTimestampStr(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export const PeerTutorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Raw Firestore collection states
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [approvedMentorsRaw, setApprovedMentorsRaw] = useState<MentorProfileDoc[]>([]);
  const [ownMentorsRaw, setOwnMentorsRaw] = useState<MentorProfileDoc[]>([]);
  const [adminMentorsRaw, setAdminMentorsRaw] = useState<MentorProfileDoc[]>([]);
  const [mentorTopics, setMentorTopics] = useState<MentorTopicMapping[]>([]);
  const [slots, setSlots] = useState<MentorSlot[]>([]);

  const [completedBookings, setCompletedBookings] = useState<TutoringBooking[]>([]);
  const [menteeBookings, setMenteeBookings] = useState<TutoringBooking[]>([]);
  const [mentorBookings, setMentorBookings] = useState<TutoringBooking[]>([]);
  const [adminBookings, setAdminBookings] = useState<TutoringBooking[]>([]);

  const [packageOrders, setPackageOrders] = useState<PackageOrder[]>([]);
  const [dailyQuizzes, setDailyQuizzes] = useState<DailyQuiz[]>([]);
  const [studyStats, setStudyStats] = useState<UserStudyStats>(EMPTY_STUDY_STATS);
  const [studyGoalsFeed, setStudyGoalsFeed] = useState<StudyGoalFeedItem[]>([]);
  const [siteSettingDocs, setSiteSettingDocs] = useState<SiteSettingDoc[]>([]);

  // Ambient Audio state
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioVolume, setAudioVolumeState] = useState<number>(0.55);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodesRef = useRef<AudioScheduledSourceNode[]>([]);
  const claimingRefundIdsRef = useRef<Set<string>>(new Set());

  const isAdmin = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    return (
      firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL ||
      currentUser?.account_type === 'admin'
    );
  }, [firebaseUser, currentUser]);

  // 1. Firebase Auth listener & automatic user/stats initialization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCurrentUser(null);
        setStudyStats(EMPTY_STUDY_STATS);
        setOwnMentorsRaw([]);
        setAdminMentorsRaw([]);
        setMenteeBookings([]);
        setMentorBookings([]);
        setAdminBookings([]);
        setPackageOrders([]);
        setAuthReady(true);
        return;
      }

      // Ensure user profile & study stats exist in Firestore on first login
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          const isBootAdmin =
            user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
          const newUserDoc: UserAccount = {
            id: user.uid,
            full_name: (user.displayName || user.email?.split('@')[0] || 'Học sinh PeerTutor').slice(0, 120),
            email: user.email || '',
            account_type: isBootAdmin ? 'admin' : 'student',
            school_name: 'THPT Chuyên Lê Hồng Phong',
            class_name: '11A2',
            province: 'Nam Định',
            phone: '',
            is_mentor: isBootAdmin,
            package_credits: isBootAdmin ? 2 : 0,
          };
          await setDoc(userRef, newUserDoc);
        }

        const statsRef = doc(db, 'user_study_stats', user.uid);
        const statsSnap = await getDoc(statsRef);
        if (!statsSnap.exists()) {
          const initStats: UserStudyStats = {
            user_id: user.uid,
            school_name: 'THPT Chuyên Lê Hồng Phong',
            province: 'Nam Định',
            current_streak: 0,
            longest_streak: 0,
            study_coins: 0,
            pomodoro_minutes: 0,
            last_quiz_date: '',
            active_voucher_code: '',
            voucher_used: false,
            quiz_to_booking_clicks: 0,
          };
          await setDoc(statsRef, initStats);
        }
      } catch (err) {
        console.error('Failed bootstrapping user profile:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Public Firestore collection listeners (once authReady)
  useEffect(() => {
    if (!authReady) return;
    setIsLoadingData(true);
    setFirestoreError(null);

    const onListenError = (path: string) => (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      setFirestoreError(`Không thể đọc dữ liệu tại ${path}: ${msg}`);
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Logged structured error info; avoid crashing background listener
      }
    };

    const unsubTopics = onSnapshot(
      collection(db, 'topics'),
      (snap) => {
        setTopics(snap.docs.map((d) => d.data() as Topic));
        setIsLoadingData(false);
      },
      onListenError('topics')
    );

    const unsubSettings = onSnapshot(
      collection(db, 'site_settings'),
      (snap) => {
        setSiteSettingDocs(snap.docs.map((d) => d.data() as SiteSettingDoc));
      },
      onListenError('site_settings')
    );

    const unsubQuizzes = onSnapshot(
      collection(db, 'daily_quizzes'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DailyQuiz);
        list.sort((a, b) => a.grade_level - b.grade_level);
        setDailyQuizzes(list);
      },
      onListenError('daily_quizzes')
    );

    const unsubGoals = onSnapshot(
      collection(db, 'study_goals_feed'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as StudyGoalFeedItem);
        list.sort((a, b) => b.created_at.localeCompare(a.created_at));
        setStudyGoalsFeed(list);
      },
      onListenError('study_goals_feed')
    );

    const unsubMentorTopics = onSnapshot(
      collection(db, 'mentor_topics'),
      (snap) => {
        setMentorTopics(snap.docs.map((d) => d.data() as MentorTopicMapping));
      },
      onListenError('mentor_topics')
    );

    const unsubSlots = onSnapshot(
      collection(db, 'mentor_availability'),
      (snap) => {
        setSlots(snap.docs.map((d) => d.data() as MentorSlot));
      },
      onListenError('mentor_availability')
    );

    const unsubApprovedMentors = onSnapshot(
      query(collection(db, 'mentor_profiles'), where('approval_status', '==', 'approved')),
      (snap) => {
        setApprovedMentorsRaw(snap.docs.map((d) => d.data() as MentorProfileDoc));
      },
      onListenError('mentor_profiles')
    );

    const unsubCompletedBookings = onSnapshot(
      query(collection(db, 'tutoring_bookings'), where('status', '==', 'completed')),
      (snap) => {
        setCompletedBookings(snap.docs.map((d) => d.data() as TutoringBooking));
      },
      onListenError('tutoring_bookings')
    );

    return () => {
      unsubTopics();
      unsubSettings();
      unsubQuizzes();
      unsubGoals();
      unsubMentorTopics();
      unsubSlots();
      unsubApprovedMentors();
      unsubCompletedBookings();
    };
  }, [authReady]);

  // 3. Authenticated private collection listeners
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const onListenError = (path: string, op: OperationType = OperationType.GET) => (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      setFirestoreError(`Lỗi truy cập ${path}: ${msg}`);
      try {
        handleFirestoreError(err, op, path);
      } catch {
        // Logged structured error info
      }
    };

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setCurrentUser(snap.data() as UserAccount);
        }
      },
      onListenError(`users/${uid}`, OperationType.GET)
    );

    const unsubStats = onSnapshot(
      doc(db, 'user_study_stats', uid),
      (snap) => {
        if (snap.exists()) {
          setStudyStats(snap.data() as UserStudyStats);
        }
      },
      onListenError(`user_study_stats/${uid}`, OperationType.GET)
    );

    const unsubOwnMentors = onSnapshot(
      query(collection(db, 'mentor_profiles'), where('user_id', '==', uid)),
      (snap) => {
        setOwnMentorsRaw(snap.docs.map((d) => d.data() as MentorProfileDoc));
      },
      onListenError('mentor_profiles', OperationType.LIST)
    );

    const unsubMenteeBookings = onSnapshot(
      query(collection(db, 'tutoring_bookings'), where('mentee_id', '==', uid)),
      (snap) => {
        setMenteeBookings(snap.docs.map((d) => d.data() as TutoringBooking));
      },
      onListenError('tutoring_bookings', OperationType.LIST)
    );

    const unsubMentorBookings = onSnapshot(
      query(collection(db, 'tutoring_bookings'), where('mentor_user_id', '==', uid)),
      (snap) => {
        setMentorBookings(snap.docs.map((d) => d.data() as TutoringBooking));
      },
      onListenError('tutoring_bookings', OperationType.LIST)
    );

    const unsubOwnPackages = onSnapshot(
      query(collection(db, 'package_orders'), where('buyer_id', '==', uid)),
      (snap) => {
        if (!isAdmin) {
          setPackageOrders(snap.docs.map((d) => d.data() as PackageOrder));
        }
      },
      onListenError('package_orders', OperationType.LIST)
    );

    return () => {
      unsubUser();
      unsubStats();
      unsubOwnMentors();
      unsubMenteeBookings();
      unsubMentorBookings();
      unsubOwnPackages();
    };
  }, [authReady, firebaseUser, isAdmin]);

  // 4. Admin-wide collection listeners (only when verified Admin)
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) return;

    const onListenError = (path: string) => (err: unknown) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Logged
      }
    };

    const unsubAllMentors = onSnapshot(
      collection(db, 'mentor_profiles'),
      (snap) => {
        setAdminMentorsRaw(snap.docs.map((d) => d.data() as MentorProfileDoc));
      },
      onListenError('mentor_profiles')
    );

    const unsubAllBookings = onSnapshot(
      collection(db, 'tutoring_bookings'),
      (snap) => {
        setAdminBookings(snap.docs.map((d) => d.data() as TutoringBooking));
      },
      onListenError('tutoring_bookings')
    );

    const unsubAllPackages = onSnapshot(
      collection(db, 'package_orders'),
      (snap) => {
        setPackageOrders(snap.docs.map((d) => d.data() as PackageOrder));
      },
      onListenError('package_orders')
    );

    return () => {
      unsubAllMentors();
      unsubAllBookings();
      unsubAllPackages();
    };
  }, [authReady, firebaseUser, isAdmin]);

  // 5. Automatic atomic refund claim when Mentor rejects a student's package booking
  useEffect(() => {
    if (!authReady || !firebaseUser || !currentUser) return;
    const pendingRefund = menteeBookings.find(
      (b) =>
        b.status === 'rejected' &&
        b.payment_type === 'package' &&
        b.credit_refunded === false &&
        !claimingRefundIdsRef.current.has(b.id)
    );
    if (!pendingRefund) return;

    claimingRefundIdsRef.current.add(pendingRefund.id);
    const runRefund = async () => {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', firebaseUser.uid), {
          package_credits: currentUser.package_credits + 1,
          last_refunded_booking_id: pendingRefund.id,
        });
        batch.update(doc(db, 'tutoring_bookings', pendingRefund.id), {
          credit_refunded: true,
        });
        await batch.commit();
      } catch (err) {
        claimingRefundIdsRef.current.delete(pendingRefund.id);
        console.error('Failed claiming automatic package refund:', err);
      }
    };
    runRefund();
  }, [authReady, firebaseUser, currentUser, menteeBookings]);

  // Hydrate unified view models from the 11 normalized collections
  const siteSettings: SiteSettings = useMemo(
    () => (siteSettingDocs.length > 0 ? docsToSiteSettings(siteSettingDocs) : DEFAULT_SITE_SETTINGS),
    [siteSettingDocs]
  );

  const mentors: MentorProfile[] = useMemo(() => {
    const map = new Map<string, MentorProfileDoc>();
    const sourceList = isAdmin ? adminMentorsRaw : [...approvedMentorsRaw, ...ownMentorsRaw];
    for (const m of sourceList) {
      map.set(m.id, m);
    }

    const topicMap = new Map<string, string[]>();
    for (const mt of mentorTopics) {
      const existingList = topicMap.get(mt.mentor_id) || [];
      existingList.push(mt.topic_id);
      topicMap.set(mt.mentor_id, existingList);
    }

    return Array.from(map.values()).map((m) => ({
      ...m,
      full_name: m.full_name || 'Mentor PeerTutor',
      school_name: m.school_name || 'THPT Toàn quốc',
      class_name: m.class_name || '12A1',
      province: m.province || 'Việt Nam',
      bio: m.bio || '',
      achievements: m.achievements || 'Mentor đã được kiểm duyệt',
      sessions_completed: m.sessions_completed ?? 0,
      topic_ids: topicMap.get(m.id) || [],
    }));
  }, [isAdmin, adminMentorsRaw, approvedMentorsRaw, ownMentorsRaw, mentorTopics]);

  const bookings: TutoringBooking[] = useMemo(() => {
    const map = new Map<string, TutoringBooking>();
    const sourceList = isAdmin
      ? adminBookings
      : [...completedBookings, ...menteeBookings, ...mentorBookings];
    for (const b of sourceList) {
      map.set(b.id, b);
    }
    return Array.from(map.values()).sort((a, b) =>
      (b.created_at || '').localeCompare(a.created_at || '')
    );
  }, [isAdmin, adminBookings, completedBookings, menteeBookings, mentorBookings]);

  const leaderboard: LeaderboardEntry[] = useMemo(() => {
    const userSchool =
      studyStats.school_name || currentUser?.school_name || 'THPT Chuyên Lê Hồng Phong';
    const userProvince = studyStats.province || currentUser?.province || 'Nam Định';

    const base: LeaderboardEntry[] = [
      { id: 'lb-1', student_label: 'Trần Khánh Vy · 12A1', school_name: userSchool, province: userProvince, streak: 19, coins: 265 },
      { id: 'lb-2', student_label: 'Lê Minh Quân · 11A3', school_name: 'THPT Yên Hòa', province: 'Hà Nội', streak: 15, coins: 210 },
      { id: 'lb-3', student_label: 'Nguyễn Gia Huy · 11A1', school_name: userSchool, province: userProvince, streak: 13, coins: 185 },
      { id: 'lb-4', student_label: 'Phạm Hoàng Nam · 12B2', school_name: 'THPT Nguyễn Thượng Hiền', province: 'TP.HCM', streak: 11, coins: 170 },
      { id: 'lb-5', student_label: 'Vũ Thảo Linh · 10A4', school_name: userSchool, province: userProvince, streak: 8, coins: 120 },
      { id: 'lb-6', student_label: 'Đỗ Ngọc Hà · 10D1', school_name: 'THPT Phan Châu Trinh', province: 'Đà Nẵng', streak: 6, coins: 95 },
    ];
    if (currentUser) {
      base.push({
        id: currentUser.id,
        student_label: `${currentUser.full_name} · ${currentUser.class_name} (Bạn)`,
        school_name: userSchool,
        province: userProvince,
        streak: studyStats.current_streak,
        coins: studyStats.study_coins,
        is_current_user: true,
      });
    }
    return base.sort((a, b) => (b.coins !== a.coins ? b.coins - a.coins : b.streak - a.streak));
  }, [currentUser, studyStats]);

  const store: PeerTutorStore = useMemo(
    () => ({
      currentUser,
      topics,
      mentors,
      mentorTopics,
      slots,
      bookings,
      packageOrders,
      dailyQuizzes,
      studyStats,
      leaderboard,
      studyGoalsFeed,
      siteSettings,
    }),
    [
      currentUser,
      topics,
      mentors,
      mentorTopics,
      slots,
      bookings,
      packageOrders,
      dailyQuizzes,
      studyStats,
      leaderboard,
      studyGoalsFeed,
      siteSettings,
    ]
  );

  // Ambient Web Audio helpers (persists across route changes at App Provider level)
  const setAudioVolume = (volume: number) => {
    const clamped = Math.max(0.05, Math.min(1, volume));
    setAudioVolumeState(clamped);
    if (gainNodeRef.current && audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      gainNodeRef.current.gain.setTargetAtTime(clamped * 0.14, audioCtxRef.current.currentTime, 0.08);
    }
  };

  const stopAmbientAudio = () => {
    sourceNodesRef.current.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // ignore
      }
    });
    sourceNodesRef.current = [];
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    gainNodeRef.current = null;
    setIsAudioPlaying(false);
    setActiveChannelId(null);
  };

  const createNoiseBuffer = (ctx: AudioContext, brownian: boolean): AudioBuffer => {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (brownian) {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      } else {
        // Soft pink-ish noise
        lastOut = 0.92 * lastOut + 0.08 * white;
        data[i] = lastOut * 2.2;
      }
    }
    return buffer;
  };

  const toggleAmbientChannel = (channelId: string) => {
    if (activeChannelId === channelId && isAudioPlaying) {
      stopAmbientAudio();
      return;
    }

    stopAmbientAudio();
    const channel = siteSettings.peerchill_audio.find((c) => c.id === channelId);
    const baseFreq = channel?.base_freq ?? 220;
    const channelHint = `${channelId} ${channel?.name || ''}`.toLowerCase();

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(audioVolume * 0.14, ctx.currentTime);
        masterGain.connect(ctx.destination);

        const startedNodes: AudioScheduledSourceNode[] = [];

        if (channelHint.includes('rain') || channelHint.includes('mưa')) {
          // Gentle rainfall: filtered noise + light mid shimmer
          const noiseSrc = ctx.createBufferSource();
          noiseSrc.buffer = createNoiseBuffer(ctx, false);
          noiseSrc.loop = true;

          const lowpass = ctx.createBiquadFilter();
          lowpass.type = 'lowpass';
          lowpass.frequency.setValueAtTime(900, ctx.currentTime);

          const bandpass = ctx.createBiquadFilter();
          bandpass.type = 'bandpass';
          bandpass.frequency.setValueAtTime(1600, ctx.currentTime);
          bandpass.Q.setValueAtTime(0.6, ctx.currentTime);

          const g1 = ctx.createGain();
          g1.gain.setValueAtTime(0.75, ctx.currentTime);
          const g2 = ctx.createGain();
          g2.gain.setValueAtTime(0.25, ctx.currentTime);

          noiseSrc.connect(lowpass).connect(g1).connect(masterGain);
          noiseSrc.connect(bandpass).connect(g2).connect(masterGain);
          noiseSrc.start();
          startedNodes.push(noiseSrc);
        } else if (channelHint.includes('ocean') || channelHint.includes('sóng') || channelHint.includes('biển')) {
          // Slow ocean waves: brown noise with 0.12Hz LFO filter sweep
          const noiseSrc = ctx.createBufferSource();
          noiseSrc.buffer = createNoiseBuffer(ctx, true);
          noiseSrc.loop = true;

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(340, ctx.currentTime);

          const lfo = ctx.createOscillator();
          lfo.frequency.setValueAtTime(0.12, ctx.currentTime);
          const lfoGain = ctx.createGain();
          lfoGain.gain.setValueAtTime(190, ctx.currentTime);
          lfo.connect(lfoGain).connect(filter.frequency);

          noiseSrc.connect(filter).connect(masterGain);
          noiseSrc.start();
          lfo.start();
          startedNodes.push(noiseSrc, lfo);
        } else if (channelHint.includes('cafe') || channelHint.includes('cà phê') || channelHint.includes('thư viện')) {
          // Cozy cafe ambiance: warm low-mid room murmur + soft acoustic pad
          const noiseSrc = ctx.createBufferSource();
          noiseSrc.buffer = createNoiseBuffer(ctx, true);
          noiseSrc.loop = true;

          const band = ctx.createBiquadFilter();
          band.type = 'bandpass';
          band.frequency.setValueAtTime(520, ctx.currentTime);
          band.Q.setValueAtTime(0.7, ctx.currentTime);

          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.7, ctx.currentTime);
          noiseSrc.connect(band).connect(nGain).connect(masterGain);
          noiseSrc.start();
          startedNodes.push(noiseSrc);

          const pad = ctx.createOscillator();
          pad.type = 'sine';
          pad.frequency.setValueAtTime(baseFreq, ctx.currentTime);
          const padGain = ctx.createGain();
          padGain.gain.setValueAtTime(0.12, ctx.currentTime);
          pad.connect(padGain).connect(masterGain);
          pad.start();
          startedNodes.push(pad);
        } else {
          // Warm Lo-fi focus chord pad + faint vinyl warmth
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(680, ctx.currentTime);
          filter.connect(masterGain);

          const freqs = [baseFreq, baseFreq * 1.25, baseFreq * 1.5, baseFreq * 1.875];
          freqs.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(f, ctx.currentTime);
            const individualGain = ctx.createGain();
            individualGain.gain.setValueAtTime(idx === 0 ? 0.32 : 0.14, ctx.currentTime);
            osc.connect(individualGain).connect(filter);
            osc.start();
            startedNodes.push(osc);
          });

          const vinyl = ctx.createBufferSource();
          vinyl.buffer = createNoiseBuffer(ctx, false);
          vinyl.loop = true;
          const vGain = ctx.createGain();
          vGain.gain.setValueAtTime(0.08, ctx.currentTime);
          vinyl.connect(vGain).connect(masterGain);
          vinyl.start();
          startedNodes.push(vinyl);
        }

        audioCtxRef.current = ctx;
        gainNodeRef.current = masterGain;
        sourceNodesRef.current = startedNodes;
      }
    } catch {
      // Blocked by browser autoplay policy
    }

    setActiveChannelId(channelId);
    setIsAudioPlaying(true);
  };

  useEffect(() => {
    return () => stopAmbientAudio();
  }, []);

  // Auth actions
  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  // Firestore Mutations
  const createBooking = async (
    topicId: string,
    mentorId: string,
    slotId: string
  ): Promise<TutoringBooking | null> => {
    if (!firebaseUser || !currentUser) return null;
    const slot = slots.find((s) => s.id === slotId);
    const mentor = mentors.find((m) => m.id === mentorId);
    if (!slot || !mentor || !slot.is_available || slot.is_booked || isSlotHeld(slot)) {
      return null;
    }

    const id = `PT-${Date.now().toString().slice(-6)}`;
    const singlePrice = siteSettings.pricing_config.single_price;
    const mentorPayout = siteSettings.pricing_config.mentor_payout;
    const webFee = Math.max(0, singlePrice - mentorPayout);
    const confirmToken = generateConfirmToken();
    const holdExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const newBooking: TutoringBooking = {
      id,
      topic_id: topicId,
      mentor_id: mentorId,
      mentor_user_id: mentor.user_id,
      mentee_id: firebaseUser.uid,
      mentee_name: currentUser.full_name,
      mentee_class: currentUser.class_name,
      mentee_school: currentUser.school_name,
      mentee_province: currentUser.province || 'Việt Nam',
      slot_id: slotId,
      slot_label: `${slot.day_label || slot.session_date} · ${slot.start_time}–${slot.end_time}`,
      payment_type: 'qr_single',
      voucher_code: '',
      total_price: singlePrice,
      mentor_payout: mentorPayout,
      web_fee: webFee,
      zalo_notified_at: '',
      confirm_token: confirmToken,
      status: 'pending_payment',
      thank_you_note: '',
      hold_expires_at: holdExpiresAt,
      created_at: nowTimestampStr(),
    };

    try {
      // Atomically create booking with random confirm_token & temporarily lock slot for 15 minutes
      const batch = writeBatch(db);
      batch.set(doc(db, 'tutoring_bookings', id), newBooking);
      batch.update(doc(db, 'mentor_availability', slotId), {
        held_until: holdExpiresAt,
        held_by_booking_id: id,
      });
      await batch.commit();
      return newBooking;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `tutoring_bookings/${id}`);
    }
  };

  const applyVoucherToBooking = async (
    bookingId: string,
    rawCode: string
  ): Promise<{ ok: boolean; message: string }> => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, message: 'Vui lòng nhập mã Voucher.' };

    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status !== 'pending_payment') {
      return { ok: false, message: 'Chỉ có thể áp dụng Voucher khi đơn đang chờ thanh toán.' };
    }

    const activeUserCode =
      studyStats.active_voucher_code && !studyStats.voucher_used
        ? studyStats.active_voucher_code.trim().toUpperCase()
        : null;

    if (!activeUserCode) {
      return {
        ok: false,
        message:
          'Bạn chưa có mã Voucher khả dụng trong ví (active_voucher_code). Hãy vào Góc Tự Học đổi 100 Xu để nhận mã giảm 10.000đ.',
      };
    }

    if (code !== activeUserCode) {
      return {
        ok: false,
        message: `Mã Voucher không khớp với mã đang hoạt động trong tài khoản của bạn (${activeUserCode}).`,
      };
    }

    const discount = siteSettings.pricing_config.voucher_discount;
    const basePrice = siteSettings.pricing_config.single_price;
    const mentorPayout = siteSettings.pricing_config.mentor_payout;
    const discountedPrice = Math.max(mentorPayout, basePrice - discount);
    const webFee = 0;

    try {
      await updateDoc(doc(db, 'tutoring_bookings', bookingId), {
        voucher_code: code,
        total_price: discountedPrice,
        web_fee: webFee,
      });
      return {
        ok: true,
        message: `Đã áp dụng mã ${code} — giảm từ ${formatVnd(basePrice)} xuống ${formatVnd(discountedPrice)} (Phí nền tảng = 0đ, tiền công Mentor giữ nguyên ${formatVnd(mentorPayout)}).`,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const removeVoucherFromBooking = async (bookingId: string) => {
    const basePrice = siteSettings.pricing_config.single_price;
    const mentorPayout = siteSettings.pricing_config.mentor_payout;
    const webFee = Math.max(0, basePrice - mentorPayout);

    try {
      await updateDoc(doc(db, 'tutoring_bookings', bookingId), {
        voucher_code: '',
        total_price: basePrice,
        web_fee: webFee,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const confirmQrPayment = async (
    bookingId: string
  ): Promise<{ ok: boolean; message: string }> => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status !== 'pending_payment') {
      return { ok: false, message: 'Đơn học không ở trạng thái chờ thanh toán.' };
    }
    if (target.hold_expires_at && Date.parse(target.hold_expires_at) <= Date.now()) {
      return {
        ok: false,
        message: 'Thời gian giữ chỗ 15 phút đã hết hạn. Vui lòng quay lại chọn khung giờ mới.',
      };
    }

    const usedOwnVoucher =
      firebaseUser &&
      target.voucher_code &&
      studyStats.active_voucher_code &&
      target.voucher_code.toUpperCase() === studyStats.active_voucher_code.toUpperCase();

    const extendedHold = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'tutoring_bookings', bookingId), {
        payment_type: 'qr_single',
        status: 'waiting_mentor',
        zalo_notified_at: nowTimestampStr(),
      });
      batch.update(doc(db, 'mentor_availability', target.slot_id), {
        held_until: extendedHold,
        held_by_booking_id: bookingId,
      });
      if (usedOwnVoucher && firebaseUser) {
        batch.update(doc(db, 'user_study_stats', firebaseUser.uid), {
          voucher_used: true,
        });
      }
      await batch.commit();
      return { ok: true, message: 'Đã xác nhận thanh toán QR và gửi link xác nhận tới Mentor!' };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const payWithPackageCredit = async (
    bookingId: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser || !currentUser) {
      return { ok: false, message: 'Vui lòng đăng nhập để dùng lượt Gói học.' };
    }
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.status !== 'pending_payment') {
      return { ok: false, message: 'Đơn học không ở trạng thái chờ thanh toán.' };
    }
    if (target.hold_expires_at && Date.parse(target.hold_expires_at) <= Date.now()) {
      return {
        ok: false,
        message: 'Thời gian giữ chỗ 15 phút đã hết hạn. Vui lòng chọn lại khung giờ mới.',
      };
    }
    if (currentUser.package_credits <= 0) {
      return {
        ok: false,
        message: 'Bạn đã hết lượt Gói học. Vui lòng mua thêm gói hoặc thanh toán QR.',
      };
    }

    const mentorPayout = siteSettings.pricing_config.mentor_payout;
    const extendedHold = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', firebaseUser.uid), {
        package_credits: currentUser.package_credits - 1,
      });
      batch.update(doc(db, 'tutoring_bookings', bookingId), {
        payment_type: 'package',
        voucher_code: '',
        total_price: 36000,
        web_fee: Math.max(0, 36000 - mentorPayout),
        status: 'waiting_mentor',
        zalo_notified_at: nowTimestampStr(),
      });
      batch.update(doc(db, 'mentor_availability', target.slot_id), {
        held_until: extendedHold,
        held_by_booking_id: bookingId,
      });
      await batch.commit();
      return { ok: true, message: 'Đã trừ 1 lượt Gói học và gửi thông báo Zalo tới Mentor!' };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const mentorRespondBooking = async (
    bookingId: string,
    accept: boolean,
    providedToken: string
  ): Promise<{ ok: boolean; message: string }> => {
    let target = bookings.find((b) => b.id === bookingId);
    if (!target) {
      const snap = await getDoc(doc(db, 'tutoring_bookings', bookingId));
      if (snap.exists()) {
        target = snap.data() as TutoringBooking;
      }
    }
    if (!target) {
      return { ok: false, message: 'Không tìm thấy đơn đặt lịch này trên hệ thống.' };
    }
    if (!providedToken || providedToken.trim() !== target.confirm_token) {
      return {
        ok: false,
        message: 'Mã xác thực confirm_token trên URL không hợp lệ hoặc không khớp với đơn học.',
      };
    }
    if (target.status !== 'waiting_mentor' && target.status !== 'pending_admin_qr') {
      return { ok: false, message: 'Đơn đặt lịch này đã được xử lý trước đó.' };
    }

    try {
      const batch = writeBatch(db);
      if (accept) {
        batch.update(doc(db, 'tutoring_bookings', bookingId), {
          status: 'confirmed',
        });
        batch.update(doc(db, 'mentor_availability', target.slot_id), {
          is_booked: true,
          held_until: '',
          held_by_booking_id: '',
        });
        await batch.commit();
        return {
          ok: true,
          message:
            'Đã xác nhận tham gia lớp học! Khung giờ đã được khóa và phòng Zoom đã mở khóa cho cả học sinh và Mentor.',
        };
      }

      // Mentor rejects: reopen slot and refund package credit / record QR refund notice
      batch.update(doc(db, 'mentor_availability', target.slot_id), {
        is_booked: false,
        held_until: '',
        held_by_booking_id: '',
      });

      if (target.payment_type === 'package') {
        let refundedImmediately = false;
        if (isAdmin) {
          const menteeRef = doc(db, 'users', target.mentee_id);
          const menteeSnap = await getDoc(menteeRef);
          if (menteeSnap.exists()) {
            const menteeData = menteeSnap.data() as UserAccount;
            batch.update(menteeRef, {
              package_credits: (menteeData.package_credits || 0) + 1,
            });
            refundedImmediately = true;
          }
        }
        batch.update(doc(db, 'tutoring_bookings', bookingId), {
          status: 'rejected',
          credit_refunded: refundedImmediately,
          refund_notice:
            'Mentor báo bận — Đã mở lại khung giờ trống và tự động hoàn +1 lượt Gói học vào ví học sinh.',
        });
        await batch.commit();
        return {
          ok: true,
          message:
            'Đã báo bận thành công. Hệ thống đã mở lại khung giờ trống và hoàn lại 1 lượt Gói học cho học sinh.',
        };
      }

      batch.update(doc(db, 'tutoring_bookings', bookingId), {
        status: 'rejected',
        credit_refunded: false,
        refund_notice: `Mentor báo bận — Đã mở lại khung giờ trống và gửi thông báo hoàn tiền QR 100% (${formatVnd(target.total_price)}) tới Ban quản trị.`,
      });
      await batch.commit();
      return {
        ok: true,
        message: `Đã báo bận thành công. Hệ thống đã mở lại khung giờ trống và tạo yêu cầu hoàn tiền ${formatVnd(target.total_price)} cho học sinh.`,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const markBookingCompleted = async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'tutoring_bookings', bookingId), {
        status: 'completed',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const submitThankYouNote = async (bookingId: string, note: string) => {
    const clean = note.trim().slice(0, 600);
    if (!clean) return;
    try {
      await updateDoc(doc(db, 'tutoring_bookings', bookingId), {
        status: 'completed',
        thank_you_note: clean,
        thank_you_created_at: nowTimestampStr(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const createPackageOrder = async (
    packageId: string,
    buyerName?: string,
    buyerPhone?: string,
    instantApprove = false
  ): Promise<string> => {
    if (!firebaseUser || !currentUser) return '';
    const pkg = siteSettings.package_list.find((p) => p.id === packageId);
    if (!pkg) return '';

    const suffix = Date.now().toString().slice(-6);
    const orderId = `PKG-${suffix}`;
    const paymentCode = `PTGOI-${suffix}`;
    const canInstantApprove = instantApprove && isAdmin;

    const newOrder: PackageOrder = {
      id: orderId,
      buyer_id: firebaseUser.uid,
      buyer_name: (buyerName?.trim() || `${currentUser.full_name} (${currentUser.class_name})`).slice(0, 120),
      buyer_phone: (buyerPhone?.trim() || currentUser.phone || '').slice(0, 30),
      package_id: pkg.id,
      package_name: pkg.name,
      credits_count: pkg.credits_count,
      amount_paid: pkg.price,
      payment_code: paymentCode,
      status: canInstantApprove ? 'confirmed' : 'pending_qr',
      created_at: nowTimestampStr(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'package_orders', orderId), newOrder);
      if (canInstantApprove) {
        batch.update(doc(db, 'users', firebaseUser.uid), {
          package_credits: currentUser.package_credits + pkg.credits_count,
        });
      }
      await batch.commit();
      return paymentCode;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `package_orders/${orderId}`);
    }
  };

  const publishStudyGoal = async (goalText: string, gradeLevel?: GradeLevel) => {
    if (!firebaseUser || !currentUser) return;
    const trimmed = goalText.trim();
    if (!trimmed) return;
    try {
      const goalId = `goal-${Date.now().toString(36)}`;
      const gradeLabel = gradeLevel ? `Lớp ${gradeLevel}` : currentUser.class_name || 'THPT';
      const goalDoc: StudyGoalFeedItem = {
        id: goalId,
        user_id: firebaseUser.uid,
        display_label: `Học sinh ${gradeLabel} · ${currentUser.province || 'Việt Nam'}`.slice(0, 120),
        goal_preset: trimmed.slice(0, 240),
        created_at: nowTimestampStr(),
      };
      await setDoc(doc(db, 'study_goals_feed', goalId), goalDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'study_goals_feed');
    }
  };

  const completePomodoroSession = async (
    minutes: number,
    goalText?: string,
    gradeLevel?: GradeLevel
  ) => {
    if (!firebaseUser || !currentUser) return;
    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'user_study_stats', firebaseUser.uid),
        {
          ...studyStats,
          user_id: firebaseUser.uid,
          school_name: studyStats.school_name || currentUser.school_name,
          province: studyStats.province || currentUser.province || 'Việt Nam',
          study_coins: studyStats.study_coins + 5,
          pomodoro_minutes: studyStats.pomodoro_minutes + minutes,
        },
        { merge: true }
      );
      if (goalText && goalText.trim()) {
        const goalId = `goal-${Date.now().toString(36)}`;
        const gradeLabel = gradeLevel ? `Lớp ${gradeLevel}` : currentUser.class_name || 'THPT';
        const goalDoc: StudyGoalFeedItem = {
          id: goalId,
          user_id: firebaseUser.uid,
          display_label: `Học sinh ${gradeLabel} · ${currentUser.province || 'Việt Nam'}`.slice(0, 120),
          goal_preset: goalText.trim().slice(0, 240),
          created_at: nowTimestampStr(),
        };
        batch.set(doc(db, 'study_goals_feed', goalId), goalDoc);
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `user_study_stats/${firebaseUser.uid}`);
    }
  };

  const completeDailyQuiz = async (_grade: GradeLevel, correctCount: number) => {
    if (!firebaseUser || !currentUser) return;
    const coinsEarned = correctCount * 5 + 5;
    const today = todayDateStr();
    const nextStreak =
      studyStats.last_quiz_date === today
        ? studyStats.current_streak
        : studyStats.current_streak + 1;

    try {
      await setDoc(
        doc(db, 'user_study_stats', firebaseUser.uid),
        {
          ...studyStats,
          user_id: firebaseUser.uid,
          school_name: studyStats.school_name || currentUser.school_name,
          province: studyStats.province || currentUser.province || 'Việt Nam',
          study_coins: studyStats.study_coins + coinsEarned,
          current_streak: nextStreak,
          longest_streak: Math.max(studyStats.longest_streak, nextStreak),
          last_quiz_date: today,
        },
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `user_study_stats/${firebaseUser.uid}`);
    }
  };

  const redeemVoucher = async (): Promise<{ ok: boolean; message: string; code?: string }> => {
    if (!firebaseUser || !currentUser) {
      return { ok: false, message: 'Vui lòng đăng nhập Google để đổi Voucher từ Xu học tập.' };
    }
    const cost = siteSettings.pricing_config.coins_per_voucher;
    const discountLabel = formatVnd(siteSettings.pricing_config.voucher_discount);
    if (studyStats.study_coins < cost) {
      return {
        ok: false,
        message: `Bạn cần ít nhất ${cost} Xu để đổi Voucher giảm ${discountLabel} (hiện có ${studyStats.study_coins} Xu).`,
      };
    }
    const newCode = `PT-XU10K-${Math.floor(100 + Math.random() * 899)}`;
    try {
      await updateDoc(doc(db, 'user_study_stats', firebaseUser.uid), {
        study_coins: studyStats.study_coins - cost,
        active_voucher_code: newCode,
        voucher_used: false,
      });
      return { ok: true, message: `Đổi thành công mã ${newCode} giảm ${discountLabel}!`, code: newCode };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `user_study_stats/${firebaseUser.uid}`);
    }
  };

  const trackQuizToBookingClick = async () => {
    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'user_study_stats', firebaseUser.uid), {
        quiz_to_booking_clicks: (studyStats.quiz_to_booking_clicks || 0) + 1,
      });
    } catch {
      // Non-blocking analytics increment
    }
  };

  const updateMyUserProfile = async (
    updates: Partial<Pick<UserAccount, 'full_name' | 'school_name' | 'class_name' | 'province' | 'phone'>>
  ) => {
    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const registerAsMentor = async (
    zaloPhone: string,
    zoomLink: string,
    proofUrl: string,
    bio: string,
    achievements: string
  ) => {
    if (!firebaseUser || !currentUser) return;
    const mentorId = `mentor-${firebaseUser.uid.slice(0, 12)}`;
    const newMentor: MentorProfileDoc = {
      id: mentorId,
      user_id: firebaseUser.uid,
      full_name: currentUser.full_name,
      school_name: currentUser.school_name,
      class_name: currentUser.class_name,
      province: currentUser.province || 'Việt Nam',
      bio: bio.slice(0, 600),
      achievements: achievements.slice(0, 300),
      zalo_phone: zaloPhone.slice(0, 30),
      zoom_link: zoomLink.slice(0, 300),
      proof_image_url: proofUrl.slice(0, 500),
      approval_status: isAdmin ? 'approved' : 'pending',
      rating_avg: 5,
      sessions_completed: 0,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'mentor_profiles', mentorId), newMentor);
      batch.update(doc(db, 'users', firebaseUser.uid), { is_mentor: true });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `mentor_profiles/${mentorId}`);
    }
  };

  const updateMyMentorProfile = async (updates: {
    zalo_phone?: string;
    zoom_link?: string;
    bio?: string;
  }) => {
    if (!firebaseUser) return;
    const myMentor = mentors.find((m) => m.user_id === firebaseUser.uid);
    if (!myMentor) return;
    try {
      await updateDoc(doc(db, 'mentor_profiles', myMentor.id), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `mentor_profiles/${myMentor.id}`);
    }
  };

  const toggleMyMentorTopic = async (topicId: string) => {
    if (!firebaseUser) return;
    const myMentor = mentors.find((m) => m.user_id === firebaseUser.uid);
    if (!myMentor) return;

    const existingMapping = mentorTopics.find(
      (mt) => mt.mentor_id === myMentor.id && mt.topic_id === topicId
    );

    try {
      if (existingMapping) {
        await deleteDoc(doc(db, 'mentor_topics', existingMapping.id));
      } else {
        const mappingId = `${myMentor.id}__${topicId}`;
        const docData: MentorTopicMapping = {
          id: mappingId,
          mentor_id: myMentor.id,
          topic_id: topicId,
        };
        await setDoc(doc(db, 'mentor_topics', mappingId), docData);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'mentor_topics');
    }
  };

  const toggleMySlotAvailability = async (slotId: string) => {
    const slot = slots.find((s) => s.id === slotId);
    if (!slot || slot.is_booked) return;
    try {
      await updateDoc(doc(db, 'mentor_availability', slotId), {
        is_available: !slot.is_available,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `mentor_availability/${slotId}`);
    }
  };

  const addMyMentorSlot = async (
    dayLabel: string,
    sessionDate: string,
    startTime: string,
    endTime: string
  ) => {
    if (!firebaseUser) return;
    const myMentor = mentors.find((m) => m.user_id === firebaseUser.uid);
    if (!myMentor) return;

    const slotId = `slot-${Date.now().toString(36)}`;
    const newSlot: MentorSlot = {
      id: slotId,
      mentor_id: myMentor.id,
      session_date: sessionDate || todayDateStr(),
      day_label: dayLabel,
      start_time: startTime,
      end_time: endTime,
      is_available: true,
      is_booked: false,
    };

    try {
      await setDoc(doc(db, 'mentor_availability', slotId), newSlot);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `mentor_availability/${slotId}`);
    }
  };

  // Admin Actions
  const setMentorApproval = async (mentorId: string, status: ApprovalStatus) => {
    try {
      await updateDoc(doc(db, 'mentor_profiles', mentorId), {
        approval_status: status,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `mentor_profiles/${mentorId}`);
    }
  };

  const adminConfirmBookingQr = async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'tutoring_bookings', bookingId), {
        status: 'waiting_mentor',
        zalo_notified_at: `Admin duyệt QR · ${nowTimestampStr()}`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tutoring_bookings/${bookingId}`);
    }
  };

  const adminConfirmPackageOrder = async (orderId: string) => {
    const order = packageOrders.find((o) => o.id === orderId);
    if (!order || order.status === 'confirmed') return;

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'package_orders', orderId), { status: 'confirmed' });

      // Credit the buyer's user account if it exists in Firestore
      const buyerRef = doc(db, 'users', order.buyer_id);
      const buyerSnap = await getDoc(buyerRef);
      if (buyerSnap.exists()) {
        const buyerData = buyerSnap.data() as UserAccount;
        batch.update(buyerRef, {
          package_credits: (buyerData.package_credits || 0) + order.credits_count,
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `package_orders/${orderId}`);
    }
  };

  const updateDailyQuiz = async (quiz: DailyQuiz) => {
    try {
      await setDoc(doc(db, 'daily_quizzes', quiz.id), quiz);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `daily_quizzes/${quiz.id}`);
    }
  };

  const updateSiteSettings = async (settings: SiteSettings) => {
    const updatedBy = firebaseUser?.email || 'admin@peertutor.vn';
    const docs = siteSettingsToDocs(settings, updatedBy);
    try {
      const batch = writeBatch(db);
      for (const settingDoc of docs) {
        batch.set(doc(db, 'site_settings', settingDoc.id), settingDoc);
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_settings');
    }
  };

  const seedSampleDataToFirestore = async (): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser || !isAdmin) {
      return {
        ok: false,
        message: 'Vui lòng đăng nhập bằng tài khoản Quản trị (Admin) trước khi khởi tạo dữ liệu mẫu.',
      };
    }

    const payload = buildSeedPayload(
      firebaseUser.uid,
      firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL,
      firebaseUser.displayName || currentUser?.full_name || 'Nguyễn Minh Anh'
    );

    try {
      // Batch 1: Core independent collections (users, topics, mentor_profiles, daily_quizzes, user_study_stats, study_goals_feed, site_settings, package_orders)
      const batch1 = writeBatch(db);
      for (const u of payload.users) {
        batch1.set(doc(db, 'users', u.id), u);
      }
      for (const t of payload.topics) {
        batch1.set(doc(db, 'topics', t.id), t);
      }
      for (const m of payload.mentorProfiles) {
        batch1.set(doc(db, 'mentor_profiles', m.id), m);
      }
      for (const q of payload.dailyQuizzes) {
        batch1.set(doc(db, 'daily_quizzes', q.id), q);
      }
      batch1.set(doc(db, 'user_study_stats', payload.studyStats.user_id), payload.studyStats);
      for (const g of payload.studyGoalsFeed) {
        batch1.set(doc(db, 'study_goals_feed', g.id), g);
      }
      for (const s of payload.siteSettingDocs) {
        batch1.set(doc(db, 'site_settings', s.id), s);
      }
      for (const p of payload.packageOrders) {
        batch1.set(doc(db, 'package_orders', p.id), p);
      }
      await batch1.commit();

      // Batch 2: Dependent join & schedule collections (mentor_topics, mentor_availability)
      const batch2 = writeBatch(db);
      for (const mt of payload.mentorTopics) {
        batch2.set(doc(db, 'mentor_topics', mt.id), mt);
      }
      for (const sl of payload.slots) {
        batch2.set(doc(db, 'mentor_availability', sl.id), sl);
      }
      await batch2.commit();

      // Batch 3: Bookings referencing topics, mentor_profiles, and mentor_availability
      const batch3 = writeBatch(db);
      for (const b of payload.bookings) {
        batch3.set(doc(db, 'tutoring_bookings', b.id), b);
      }
      await batch3.commit();

      return {
        ok: true,
        message: `Đã khởi tạo thành công toàn bộ 11 collection Firestore (${payload.topics.length} bài học, ${payload.mentorProfiles.length} Mentor, ${payload.slots.length} khung giờ, ${payload.dailyQuizzes.length} bộ đề Quiz và ${payload.siteSettingDocs.length} mục CMS)!`,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed_11_collections');
    }
  };

  return (
    <PeerTutorContext.Provider
      value={{
        store,
        firebaseUser,
        authReady,
        isLoadingData,
        isAdmin,
        firestoreError,
        signInWithGoogle,
        signOutUser,
        createBooking,
        applyVoucherToBooking,
        removeVoucherFromBooking,
        confirmQrPayment,
        payWithPackageCredit,
        mentorRespondBooking,
        markBookingCompleted,
        submitThankYouNote,
        createPackageOrder,
        completePomodoroSession,
        publishStudyGoal,
        completeDailyQuiz,
        redeemVoucher,
        trackQuizToBookingClick,
        activeChannelId,
        isAudioPlaying,
        audioVolume,
        setAudioVolume,
        toggleAmbientChannel,
        stopAmbientAudio,
        updateMyUserProfile,
        registerAsMentor,
        updateMyMentorProfile,
        toggleMyMentorTopic,
        toggleMySlotAvailability,
        addMyMentorSlot,
        setMentorApproval,
        adminConfirmBookingQr,
        adminConfirmPackageOrder,
        updateDailyQuiz,
        updateSiteSettings,
        seedSampleDataToFirestore,
      }}
    >
      {children}
    </PeerTutorContext.Provider>
  );
};

export function usePeerTutor() {
  const ctx = useContext(PeerTutorContext);
  if (!ctx) throw new Error('usePeerTutor must be used inside PeerTutorProvider');
  return ctx;
}
