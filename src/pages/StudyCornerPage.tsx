import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Flame,
  Headphones,
  LogIn,
  Pause,
  Play,
  RotateCcw,
  Tag,
  Timer,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';
import { GratitudeWall } from '../components/GratitudeWall';
import { GRADES } from '../data/seedData';
import { GradeLevel } from '../types/peertutor';
import { formatVnd } from '../utils/format';

const QUIZ_SECONDS_PER_QUESTION = 20;

export const StudyCornerPage: React.FC = () => {
  const {
    store,
    firebaseUser,
    signInWithGoogle,
    activeChannelId,
    isAudioPlaying,
    audioVolume,
    setAudioVolume,
    toggleAmbientChannel,
    completePomodoroSession,
    publishStudyGoal,
    completeDailyQuiz,
    redeemVoucher,
    trackQuizToBookingClick,
  } = usePeerTutor();

  const { pricing_config, peerchill_audio, goal_presets, quiz_open_hour } = store.siteSettings;
  const singlePriceLabel = formatVnd(pricing_config.single_price);
  const voucherDiscountLabel = formatVnd(pricing_config.voucher_discount);
  const coinsPerVoucher = pricing_config.coins_per_voucher;

  // ---------------------------------------------------------------------------
  // Block 1: PeerChill (Audio + Pomodoro + Grade & Custom/Preset Goal + Ticker)
  // ---------------------------------------------------------------------------
  const [pomodoroMode, setPomodoroMode] = useState<25 | 45>(25);
  const [pomodoroPhase, setPomodoroPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [pomoGrade, setPomoGrade] = useState<GradeLevel>(11);
  const [goalInput, setGoalInput] = useState<string>(goal_presets[0] || '');
  const [tickerIndex, setTickerIndex] = useState(0);
  const [pomoMessage, setPomoMessage] = useState<string | null>(null);
  const goalPublishedForRunRef = useRef(false);

  // Sync default goal once CMS presets load
  useEffect(() => {
    if (!goalInput && goal_presets.length > 0) {
      setGoalInput(goal_presets[0]);
    }
  }, [goalInput, goal_presets]);

  // Pomodoro tick
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (pomodoroPhase === 'focus') {
            setIsRunning(false);
            const activeGoal = goalInput.trim() || goal_presets[0] || 'Tự học tập trung cùng PeerChill';
            if (firebaseUser) {
              completePomodoroSession(pomodoroMode, activeGoal, pomoGrade).catch(() => {});
              setPomoMessage(
                `Hoàn thành phiên tập trung ${pomodoroMode} phút! Đã cộng +5 Xu vào tài khoản. Chuyển sang nghỉ giải lao ${pomodoroMode === 25 ? 5 : 10} phút.`
              );
            } else {
              setPomoMessage(
                `Hoàn thành phiên ${pomodoroMode} phút! Đăng nhập Google để tích +5 Xu vào ví.`
              );
            }
            setPomodoroPhase('break');
            goalPublishedForRunRef.current = false;
            return (pomodoroMode === 25 ? 5 : 10) * 60;
          } else {
            setIsRunning(false);
            setPomodoroPhase('focus');
            setPomoMessage('Hết giờ nghỉ giải lao — sẵn sàng bắt đầu phiên học mới!');
            return pomodoroMode * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [
    isRunning,
    pomodoroMode,
    pomodoroPhase,
    goalInput,
    goal_presets,
    pomoGrade,
    firebaseUser,
    completePomodoroSession,
  ]);

  // Live Study Ticker rotation
  const latestGoals = useMemo(() => store.studyGoalsFeed.slice(0, 8), [store.studyGoalsFeed]);

  useEffect(() => {
    if (latestGoals.length <= 1) return;
    const ticker = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % latestGoals.length);
    }, 4500);
    return () => clearInterval(ticker);
  }, [latestGoals.length]);

  const handleSwitchMode = (mode: 25 | 45) => {
    setPomodoroMode(mode);
    setPomodoroPhase('focus');
    setSecondsLeft(mode * 60);
    setIsRunning(false);
    goalPublishedForRunRef.current = false;
  };

  const handleSwitchPhase = (phase: 'focus' | 'break') => {
    setPomodoroPhase(phase);
    setIsRunning(false);
    const mins = phase === 'focus' ? pomodoroMode : pomodoroMode === 25 ? 5 : 10;
    setSecondsLeft(mins * 60);
  };

  const handleTogglePomodoro = () => {
    setIsRunning((prev) => {
      const next = !prev;
      if (next && pomodoroPhase === 'focus' && firebaseUser && !goalPublishedForRunRef.current) {
        const activeGoal = goalInput.trim() || goal_presets[0];
        if (activeGoal) {
          goalPublishedForRunRef.current = true;
          publishStudyGoal(activeGoal, pomoGrade).catch(() => {});
        }
      }
      return next;
    });
  };

  const handleCompleteSessionNow = async () => {
    if (!firebaseUser) {
      setPomoMessage('Vui lòng đăng nhập Google để lưu +5 Xu và đăng mục tiêu lên bảng Live Study.');
      return;
    }
    const activeGoal = goalInput.trim() || goal_presets[0] || 'Hoàn thành phiên tự học PeerChill';
    setIsRunning(false);
    setPomodoroPhase('focus');
    setSecondsLeft(pomodoroMode * 60);
    goalPublishedForRunRef.current = false;
    await completePomodoroSession(pomodoroMode, activeGoal, pomoGrade);
    setPomoMessage(
      `Đã hoàn thành phiên ${pomodoroMode} phút (Khối ${pomoGrade})! Đã cộng +5 Xu vào user_study_stats.`
    );
  };

  const activeStudyingCount = 138 + store.studyGoalsFeed.length + (isRunning ? 1 : 0);

  // ---------------------------------------------------------------------------
  // Block 2: Mini-Quiz 60 Giây (3 questions × 20s countdown + School/National)
  // ---------------------------------------------------------------------------
  const [quizGrade, setQuizGrade] = useState<GradeLevel>(11);
  const [quizStarted, setQuizStarted] = useState(false);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [questionSecondsLeft, setQuestionSecondsLeft] = useState(QUIZ_SECONDS_PER_QUESTION);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [lastEarnedCoins, setLastEarnedCoins] = useState<number>(0);

  const [leaderboardScope, setLeaderboardScope] = useState<'school' | 'national'>('school');
  const [voucherMsg, setVoucherMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  const currentQuiz =
    store.dailyQuizzes.find((q) => q.grade_level === quizGrade) || store.dailyQuizzes[0];

  const finishQuiz = useCallback(
    async (answers: number[]) => {
      if (!currentQuiz) return;
      const correctCount = currentQuiz.questions.reduce(
        (acc, q, idx) => (answers[idx] === q.correct_index ? acc + 1 : acc),
        0
      );
      const earned = correctCount * 5 + 5;
      setLastEarnedCoins(earned);
      setQuizFinished(true);
      if (firebaseUser) {
        await completeDailyQuiz(quizGrade, correctCount);
      }
    },
    [currentQuiz, firebaseUser, completeDailyQuiz, quizGrade]
  );

  const handleAnswerOption = useCallback(
    async (optionIndex: number) => {
      if (!currentQuiz || quizFinished) return;
      const nextAnswers = [...selectedAnswers, optionIndex];
      setSelectedAnswers(nextAnswers);
      if (questionIdx < currentQuiz.questions.length - 1) {
        setQuestionIdx((prev) => prev + 1);
        setQuestionSecondsLeft(QUIZ_SECONDS_PER_QUESTION);
      } else {
        await finishQuiz(nextAnswers);
      }
    },
    [currentQuiz, quizFinished, selectedAnswers, questionIdx, finishQuiz]
  );

  // 20-second per-question countdown timer
  useEffect(() => {
    if (!quizStarted || quizFinished || !currentQuiz) return;
    if (questionSecondsLeft <= 0) {
      handleAnswerOption(-1);
      return;
    }
    const timerId = setTimeout(() => {
      setQuestionSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timerId);
  }, [quizStarted, quizFinished, currentQuiz, questionSecondsLeft, handleAnswerOption]);

  const handleStartQuiz = () => {
    setQuizStarted(true);
    setQuizFinished(false);
    setQuestionIdx(0);
    setSelectedAnswers([]);
    setQuestionSecondsLeft(QUIZ_SECONDS_PER_QUESTION);
    setLastEarnedCoins(0);
  };

  const handleRestartQuiz = () => {
    setQuizStarted(false);
    setQuestionIdx(0);
    setSelectedAnswers([]);
    setQuizFinished(false);
    setQuestionSecondsLeft(QUIZ_SECONDS_PER_QUESTION);
    setLastEarnedCoins(0);
  };

  const handleRedeemVoucher = async () => {
    const res = await redeemVoucher();
    setVoucherMsg(res);
  };

  const userSchoolName =
    store.studyStats.school_name || store.currentUser?.school_name || 'THPT Chuyên Lê Hồng Phong';

  const visibleLeaderboard = useMemo(() => {
    if (leaderboardScope === 'school') {
      return store.leaderboard.filter((row) => row.school_name === userSchoolName);
    }
    return store.leaderboard;
  }, [leaderboardScope, store.leaderboard, userSchoolName]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const activeFeedItem = latestGoals[tickerIndex % Math.max(1, latestGoals.length)];

  const trapQuestion = currentQuiz?.questions[1];
  const missedTrapQuestion =
    Boolean(trapQuestion) &&
    quizFinished &&
    selectedAnswers[1] !== undefined &&
    selectedAnswers[1] !== trapQuestion.correct_index;
  const linkedTrapTopic = trapQuestion?.linked_topic_id
    ? store.topics.find((t) => t.id === trapQuestion.linked_topic_id)
    : undefined;
  const trapMentorCount = linkedTrapTopic
    ? store.mentors.filter(
        (m) => m.approval_status === 'approved' && m.topic_ids.includes(linkedTrapTopic.id)
      ).length
    : 0;

  const correctQuizCount = currentQuiz
    ? currentQuiz.questions.filter((q, idx) => selectedAnswers[idx] === q.correct_index).length
    : 0;

  const activeVoucherCode =
    store.studyStats.active_voucher_code && !store.studyStats.voucher_used
      ? store.studyStats.active_voucher_code
      : null;

  const canRedeemVoucher = Boolean(firebaseUser) && store.studyStats.study_coins >= coinsPerVoucher;
  const voucherProgressPct = Math.min(
    100,
    Math.round((store.studyStats.study_coins / Math.max(1, coinsPerVoucher)) * 100)
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Header & Personal Study Wallet Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#0F766E]">
            Phân hệ miễn phí 0đ · Giữ nhịp tự học mỗi tối
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E3A5F]">
            Góc Tự Học & Thử Thách 60 Giây
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Bố cục 2 khối gọn gàng cho bàn học buổi tối: Trạm Tự Học PeerChill và Mini-Quiz 60 Giây lúc{' '}
            <strong className="text-[#1E3A5F]">{quiz_open_hour}</strong> kèm tích Xu đổi Voucher giảm{' '}
            <strong className="text-[#0F766E]">{voucherDiscountLabel}</strong>.
          </p>
        </div>

        {firebaseUser ? (
          <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums bg-white border border-slate-200 rounded-xl px-4 py-3 shrink-0">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              <span className="text-slate-500 text-xs">Streak:</span>
              <strong className="text-[#1E3A5F]">{store.studyStats.current_streak} ngày</strong>
            </div>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#0F766E]" />
              <span className="text-slate-500 text-xs">Xu:</span>
              <strong className="text-[#0F766E]">{store.studyStats.study_coins} Xu</strong>
            </div>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-[#1E3A5F]" />
              <span className="text-slate-500 text-xs">Tự học:</span>
              <strong className="text-[#1E3A5F]">{store.studyStats.pomodoro_minutes} phút</strong>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl shrink-0 self-start lg:self-auto cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Đăng nhập Google để tích Xu & giữ Streak
          </button>
        )}
      </div>

      {/* 2-Block Core Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* ===================================================================
            KHỐI 1: PeerChill (Âm thanh tập trung + Pomodoro + Live Study Ticker)
           =================================================================== */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0F766E]">Khối 1 · Trạm Tự Học Đêm Khuya</p>
                <h2 className="mt-1 text-xl font-bold text-[#1E3A5F]">PeerChill — Học tập trung</h2>
              </div>
              <Headphones className="w-5 h-5 text-[#1E3A5F]/60 shrink-0 mt-1" />
            </div>

            {/* Focus Audio Channels (Persistent at App Layout level) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  Âm thanh tập trung (phát liên tục kể cả khi mở /topics)
                </p>
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <span>Âm lượng:</span>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={audioVolume}
                    aria-label="Điều chỉnh âm lượng PeerChill"
                    onChange={(e) => setAudioVolume(Number(e.target.value))}
                    className="w-20 accent-[#0F766E] cursor-pointer"
                  />
                  <span className="font-mono font-semibold text-[#1E3A5F] tabular-nums w-8 text-right">
                    {Math.round(audioVolume * 100)}%
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {peerchill_audio.map((channel) => {
                  const active = activeChannelId === channel.id && isAudioPlaying;
                  return (
                    <button
                      key={channel.id}
                      type="button"
                      onClick={() => toggleAmbientChannel(channel.id)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                          : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:border-[#0F766E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{channel.name}</span>
                        <Volume2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-teal-300' : 'text-slate-400'
                          }`}
                        />
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 truncate ${
                          active ? 'text-teal-200' : 'text-slate-500'
                        }`}
                      >
                        {active ? 'Đang phát · Bấm để tắt' : channel.description || 'Bấm để phát 1 chạm'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pomodoro Timer Card */}
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Pomodoro (+5 Xu/phiên)
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchMode(25)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer tabular-nums whitespace-nowrap ${
                      pomodoroMode === 25 ? 'bg-[#1E3A5F] text-white' : 'text-slate-600'
                    }`}
                  >
                    25p – 5p
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode(45)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer tabular-nums whitespace-nowrap ${
                      pomodoroMode === 45 ? 'bg-[#1E3A5F] text-white' : 'text-slate-600'
                    }`}
                  >
                    45p – 10p
                  </button>
                </div>
              </div>

              {/* Phase Toggle & Countdown Readout */}
              <div className="flex flex-col items-center py-2">
                <div className="inline-flex items-center gap-1 text-xs bg-white border border-slate-200 rounded-lg p-0.5 mb-3">
                  <button
                    type="button"
                    onClick={() => handleSwitchPhase('focus')}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      pomodoroPhase === 'focus'
                        ? 'bg-[#0F766E] text-white'
                        : 'text-slate-600 hover:text-[#1E3A5F]'
                    }`}
                  >
                    Tập trung ({pomodoroMode}p)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchPhase('break')}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      pomodoroPhase === 'break'
                        ? 'bg-[#0F766E] text-white'
                        : 'text-slate-600 hover:text-[#1E3A5F]'
                    }`}
                  >
                    Nghỉ ngắn ({pomodoroMode === 25 ? 5 : 10}p)
                  </button>
                </div>
                <p className="font-mono text-5xl font-bold tracking-tight text-[#1E3A5F] tabular-nums">
                  {mins}:{secs}
                </p>
              </div>

              {/* Grade Level + Preset or Custom Goal */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">Khối lớp đang ôn:</span>
                  <div className="flex items-center gap-1.5">
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setPomoGrade(g)}
                        className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer tabular-nums transition-colors ${
                          pomoGrade === g
                            ? 'bg-[#1E3A5F] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F766E]'
                        }`}
                      >
                        Lớp {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="pomo-goal-preset" className="block text-xs font-semibold text-slate-600">
                    Mục tiêu phiên học (chọn nhanh mẫu hoặc tự nhập)
                  </label>
                  <select
                    id="pomo-goal-preset"
                    value={goal_presets.includes(goalInput) ? goalInput : ''}
                    onChange={(e) => {
                      if (e.target.value) setGoalInput(e.target.value);
                    }}
                    className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#0F766E]"
                  >
                    <option value="">— Chọn nhanh từ mục tiêu mẫu —</option>
                    {goal_presets.map((preset) => (
                      <option key={preset} value={preset}>
                        {preset}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={240}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    placeholder="Hoặc tự nhập mục tiêu của bạn (VD: Giải xong 5 câu Phương trình lượng giác)..."
                    className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleTogglePomodoro}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isRunning ? 'Tạm dừng' : 'Bắt đầu học'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setSecondsLeft(
                      (pomodoroPhase === 'focus' ? pomodoroMode : pomodoroMode === 25 ? 5 : 10) * 60
                    );
                  }}
                  aria-label="Đặt lại đồng hồ"
                  className="min-h-[44px] px-3.5 py-2 text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCompleteSessionNow}
                  className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#0F766E] bg-[#0F766E]/10 hover:bg-[#0F766E]/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  +5 Xu (Ghi phiên)
                </button>
              </div>

              {pomoMessage && <p className="text-xs font-semibold text-[#0F766E]">{pomoMessage}</p>}
            </div>

            {/* Live Study Ticker & Latest study_goals_feed List */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1E3A5F] tabular-nums">
                  <Users className="w-3.5 h-3.5 text-[#0F766E]" />
                  {activeStudyingCount} bạn đang bật đồng hồ tập trung
                </span>
                <span className="text-[11px] font-semibold text-[#0F766E]">Live Study Ticker</span>
              </div>

              {activeFeedItem && (
                <div className="bg-white border border-[#0F766E]/25 rounded-lg px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold text-[#0F766E]">Đang học: </span>
                  <strong className="text-[#1E3A5F]">{activeFeedItem.display_label}:</strong> “
                  {activeFeedItem.goal_preset}”
                </div>
              )}

              {latestGoals.length > 0 ? (
                <ul className="divide-y divide-slate-200/70 max-h-36 overflow-y-auto pr-1 text-xs">
                  {latestGoals.slice(0, 4).map((item) => (
                    <li key={item.id} className="py-2 first:pt-0.5 last:pb-0 flex items-start justify-between gap-2">
                      <p className="text-slate-600 leading-snug">
                        <strong className="text-slate-800">{item.display_label}:</strong>{' '}
                        {item.goal_preset}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {item.created_at.slice(11, 16) || 'Mới'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">
                  Bắt đầu phiên Pomodoro để mục tiêu học tập của bạn xuất hiện tại đây.
                </p>
              )}
            </div>
          </div>

          <Link
            to="/topics"
            className="w-full min-h-[48px] px-5 py-3 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-xl transition-colors flex items-center justify-center gap-2 text-center"
          >
            Bí bài rồi? Tìm Mentor giảng ngay ({singlePriceLabel}/60p)
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </section>

        {/* ===================================================================
            KHỐI 2: Mini-Quiz 60 Giây lúc 21h (20s/câu + Gợi ý Mentor + BXH)
           =================================================================== */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0F766E]">
                  Khối 2 · Mở mỗi tối lúc {quiz_open_hour}
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#1E3A5F]">
                  Thử Thách 60 Giây (Mini-Quiz)
                </h2>
              </div>
              <Zap className="w-5 h-5 text-amber-500 shrink-0 mt-1" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">Chọn khối:</span>
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setQuizGrade(g);
                    handleRestartQuiz();
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer tabular-nums ${
                    quizGrade === g
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Lớp {g}
                </button>
              ))}
            </div>

            {!currentQuiz ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 text-center space-y-2.5">
                <p className="text-sm font-semibold text-[#1E3A5F]">
                  Chưa có bộ đề Mini-Quiz trên Firestore
                </p>
                <p className="text-xs text-slate-500">
                  Vào trang /admin và bấm “Khởi tạo dữ liệu mẫu” để nạp 3 bộ đề mẫu cho Khối 10, 11, 12.
                </p>
                <Link
                  to="/admin"
                  className="inline-block px-4 py-2 text-xs font-bold text-white bg-[#1E3A5F] rounded-lg"
                >
                  Mở trang Quản trị
                </Link>
              </div>
            ) : !quizStarted ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
                <p className="text-sm font-semibold text-[#1E3A5F]">
                  Cấu trúc 3 câu hỏi nhanh Khối {quizGrade} (60 giây · 20 giây/câu)
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
                  <li>
                    <strong className="text-slate-900">Câu 1:</strong> Khởi động tư duy / Mẹo tính nhẩm nhanh (+5 Xu)
                  </li>
                  <li>
                    <strong className="text-slate-900">Câu 2:</strong> Bẫy kiến thức kinh điển — sai sẽ hiện giải thích 2 dòng & gợi ý Mentor (+5 Xu)
                  </li>
                  <li>
                    <strong className="text-slate-900">Câu 3:</strong> Tiếng Anh / Đọc hiểu đề ĐGNL – THPTQG (+5 Xu)
                  </li>
                </ul>
                <p className="text-xs text-[#0F766E] font-medium">
                  Hoàn thành cả 3 câu thưởng thêm +5 Xu (tối đa +20 Xu) và tăng chuỗi Streak hôm nay.
                </p>

                <button
                  type="button"
                  onClick={handleStartQuiz}
                  className="w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-xl transition-colors cursor-pointer"
                >
                  Bắt đầu Mini-Quiz 60 Giây (Lớp {quizGrade})
                </button>
              </div>
            ) : !quizFinished ? (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
                {/* Per-question 20s Countdown Header & Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-[#0F766E]">
                      {currentQuiz.questions[questionIdx].category_label} · Câu {questionIdx + 1}/3
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono font-bold px-2.5 py-1 rounded-md ${
                        questionSecondsLeft <= 5
                          ? 'bg-rose-100 text-rose-700'
                          : questionSecondsLeft <= 10
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-[#1E3A5F]/10 text-[#1E3A5F]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {questionSecondsLeft}s còn lại
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 linear ${
                        questionSecondsLeft <= 5
                          ? 'bg-rose-600'
                          : questionSecondsLeft <= 10
                          ? 'bg-amber-500'
                          : 'bg-[#0F766E]'
                      }`}
                      style={{
                        width: `${Math.round((questionSecondsLeft / QUIZ_SECONDS_PER_QUESTION) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <p className="text-base font-bold text-[#1E3A5F] leading-snug">
                  {currentQuiz.questions[questionIdx].question_text}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {currentQuiz.questions[questionIdx].options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswerOption(idx)}
                      className="w-full text-left px-4 py-3 text-sm font-medium text-slate-800 bg-white border border-slate-200 hover:border-[#0F766E] hover:bg-[#0F766E]/5 rounded-xl transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-[#1E3A5F] mr-2">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#1E3A5F] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                    Hoàn thành Mini-Quiz Khối {quizGrade}
                  </p>
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    Làm lại
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 space-y-1 tabular-nums">
                  <p>
                    Kết quả: <strong className="text-[#1E3A5F]">{correctQuizCount}/3 câu đúng</strong>{' '}
                    ({correctQuizCount * 5} Xu đáp án + 5 Xu hoàn thành ={' '}
                    <strong className="text-[#0F766E]">+{lastEarnedCoins} Xu</strong>).
                  </p>
                  <p className="text-slate-500">
                    {firebaseUser
                      ? `Đã cập nhật Xu và chuỗi Streak (${store.studyStats.current_streak} ngày) vào Firestore.`
                      : 'Đăng nhập Google để lưu Xu và giữ chuỗi Streak của bạn.'}
                  </p>
                </div>

                {/* Question 2 Personalized Diagnosis & Mentor Recommendation */}
                {trapQuestion && (
                  <div
                    className={`rounded-xl p-4 space-y-2.5 border ${
                      missedTrapQuestion
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E3A5F]">
                      {missedTrapQuestion ? (
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                      )}
                      <span>
                        {missedTrapQuestion
                          ? selectedAnswers[1] === -1
                            ? 'Bạn hết giờ ở Câu 2 (Bẫy kiến thức) — Giải thích nhanh:'
                            : 'Bạn vừa sai Câu 2 (Bẫy kiến thức) — Giải thích nhanh:'
                          : 'Chính xác Câu 2! Giải thích củng cố:'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
                      {trapQuestion.short_explanation}
                    </p>

                    {linkedTrapTopic && (
                      <div className="pt-2.5 border-t border-slate-200/80 space-y-2">
                        <p className="text-xs font-semibold text-[#1E3A5F]">
                          {missedTrapQuestion
                            ? `Đề xuất cá nhân hóa: Gỡ rối ngay bài “${linkedTrapTopic.topic_name}” (${trapMentorCount} Mentor đang mở lịch)`
                            : `Muốn đào sâu thêm bài “${linkedTrapTopic.topic_name}”? (${trapMentorCount} Mentor sẵn sàng)`}
                        </p>
                        <Link
                          to={`/topics/${linkedTrapTopic.id}`}
                          onClick={() => trackQuizToBookingClick()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg transition-colors"
                        >
                          Đặt lịch Mentor gỡ rối bài này ({singlePriceLabel}/60p)
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Leaderboard with School / National Toggle */}
            <div className="pt-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1E3A5F] inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#0F766E]" />
                  Bảng xếp hạng Streak & Xu
                </p>
                <div className="inline-flex items-center gap-1 bg-slate-100 rounded-lg p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setLeaderboardScope('school')}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                      leaderboardScope === 'school'
                        ? 'bg-white text-[#1E3A5F] shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Theo Trường
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardScope('national')}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                      leaderboardScope === 'national'
                        ? 'bg-white text-[#1E3A5F] shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Toàn quốc
                  </button>
                </div>
              </div>

              {leaderboardScope === 'school' && (
                <p className="text-[11px] text-slate-500">
                  Đang lọc theo trường: <strong className="text-slate-700">{userSchoolName}</strong>
                </p>
              )}

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                {visibleLeaderboard.slice(0, 5).map((row, idx) => (
                  <div
                    key={row.id}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                      row.is_current_user ? 'bg-[#0F766E]/5 font-semibold' : 'bg-white'
                    }`}
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-mono text-slate-400 mr-2 tabular-nums">#{idx + 1}</span>
                      <span className="text-[#1E3A5F]">{row.student_label}</span>
                      <span className="text-slate-400">
                        {' '}
                        · {leaderboardScope === 'national' ? row.school_name : row.province}
                      </span>
                    </div>
                    <div className="shrink-0 tabular-nums text-slate-600">
                      <span className="font-semibold text-amber-600">{row.streak} ngày</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-semibold text-[#0F766E]">{row.coins} Xu</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Coin-to-Voucher Redemption Footer */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-600 space-y-1 flex-1">
                <p className="font-bold text-[#1E3A5F] inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#0F766E]" />
                  Đổi {coinsPerVoucher} Xu lấy Voucher giảm {voucherDiscountLabel}
                </p>
                <div className="flex items-center gap-2 max-w-xs">
                  <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] transition-all"
                      style={{ width: `${voucherProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#0F766E] tabular-nums">
                    {store.studyStats.study_coins}/{coinsPerVoucher} Xu
                  </span>
                </div>
                {activeVoucherCode && (
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-[#0F766E] font-mono font-semibold">
                      Mã khả dụng: {activeVoucherCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeVoucherCode).catch(() => {});
                        setCopiedVoucher(true);
                        setTimeout(() => setCopiedVoucher(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A5F] hover:text-[#0F766E] cursor-pointer"
                    >
                      {copiedVoucher ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedVoucher ? 'Đã chép' : 'Sao chép'}
                    </button>
                  </div>
                )}
                {voucherMsg && (
                  <p
                    className={`font-medium ${
                      voucherMsg.ok ? 'text-[#0F766E]' : 'text-rose-600'
                    }`}
                  >
                    {voucherMsg.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleRedeemVoucher}
                disabled={!canRedeemVoucher}
                className={`min-h-[42px] px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  canRedeemVoucher
                    ? 'text-white bg-[#1E3A5F] hover:bg-[#152A45] cursor-pointer'
                    : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed'
                }`}
              >
                Đổi Voucher giảm {voucherDiscountLabel}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Section: Bảng vàng Lời Cảm Ơn Mentor */}
      <div className="pt-4 border-t border-slate-200">
        <GratitudeWall
          title="Bảng vàng Lời Cảm Ơn Mentor"
          subtitle="Tổng hợp tự động các lời cảm ơn chân thành sau mỗi buổi học Zoom 60 phút — bấm “Học cùng Mentor này” để đặt lịch ngay."
          limit={6}
        />
      </div>
    </div>
  );
};
