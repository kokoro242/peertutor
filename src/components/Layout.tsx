import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogIn, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { usePeerTutor } from '../context/PeerTutorContext';

const NAV_LINKS = [
  { to: '/topics', label: 'Bài học' },
  { to: '/packages', label: 'Gói học' },
  { to: '/study-corner', label: 'Góc Tự Học' },
  { to: '/profile', label: 'Hồ sơ' },
  { to: '/admin', label: 'Quản trị' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    store,
    firebaseUser,
    signInWithGoogle,
    activeChannelId,
    isAudioPlaying,
    audioVolume,
    setAudioVolume,
    toggleAmbientChannel,
    stopAmbientAudio,
  } = usePeerTutor();

  const isMentorConfirmRoute = location.pathname.startsWith('/mentor/confirm/');

  if (isMentorConfirmRoute) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
        <main className="flex-1 flex items-center justify-center px-4 py-6">
          {children}
        </main>
      </div>
    );
  }

  const activeChannel = store.siteSettings.peerchill_audio.find((c) => c.id === activeChannelId);
  const sampleConfirmBooking =
    store.bookings.find((b) => b.status === 'waiting_mentor') || store.bookings[0];

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      setMobileMenuOpen(false);
    } catch (err) {
      console.error('Google Sign-In failed:', err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xl font-extrabold tracking-tight text-[#1E3A5F] whitespace-nowrap shrink-0"
          >
            PeerTutor
          </Link>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {NAV_LINKS.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-[#1E3A5F] font-semibold border-[#0F766E]'
                      : 'border-transparent hover:text-[#1E3A5F] hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {firebaseUser ? (
              <Link
                to="/topics"
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Đặt lịch ngay
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C56] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Đăng nhập Google
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#1E3A5F] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                location.pathname === '/'
                  ? 'bg-[#1E3A5F]/10 text-[#1E3A5F] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Trang chủ
            </Link>
            {NAV_LINKS.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? 'bg-[#1E3A5F]/10 text-[#1E3A5F] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-slate-100">
              {firebaseUser ? (
                <Link
                  to="/topics"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg"
                >
                  Đặt lịch ngay
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Đăng nhập Google
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Persistent App-Level PeerChill Audio Player (survives route changes to /topics, /packages, etc.) */}
      {isAudioPlaying && activeChannel && (
        <div className="bg-[#1E3A5F] text-white border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <Volume2 className="w-4 h-4 text-teal-300 shrink-0" />
              <span className="text-slate-200 hidden sm:inline">PeerChill:</span>
              <select
                aria-label="Đổi kênh âm thanh PeerChill"
                value={activeChannel.id}
                onChange={(e) => toggleAmbientChannel(e.target.value)}
                className="bg-white/10 hover:bg-white/15 text-white font-semibold text-xs px-2.5 py-1 rounded-md border border-white/15 focus:outline-none cursor-pointer"
              >
                {store.siteSettings.peerchill_audio.map((ch) => (
                  <option key={ch.id} value={ch.id} className="text-slate-900">
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <label className="hidden sm:inline-flex items-center gap-2 text-xs text-slate-200">
                <span className="tabular-nums">{Math.round(audioVolume * 100)}%</span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={audioVolume}
                  aria-label="Âm lượng âm thanh tập trung PeerChill"
                  onChange={(e) => setAudioVolume(Number(e.target.value))}
                  className="w-20 accent-teal-300 cursor-pointer"
                />
              </label>

              <Link
                to="/study-corner"
                className="underline underline-offset-2 text-teal-200 hover:text-white whitespace-nowrap text-xs"
              >
                Góc Tự Học
              </Link>
              <button
                type="button"
                onClick={stopAmbientAudio}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap cursor-pointer text-xs"
              >
                <VolumeX className="w-3.5 h-3.5" />
                Tắt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col md:flex-row justify-between gap-8">
            <div className="max-w-md">
              <p className="text-lg font-extrabold tracking-tight text-[#1E3A5F]">PeerTutor</p>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {store.siteSettings.home_hero.footer_contact}
              </p>
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-600 items-start">
              <Link to="/topics" className="hover:text-[#1E3A5F] transition-colors">
                Danh mục bài học
              </Link>
              <Link to="/packages" className="hover:text-[#1E3A5F] transition-colors">
                Gói học tiết kiệm
              </Link>
              <Link to="/study-corner" className="hover:text-[#1E3A5F] transition-colors">
                Góc Tự Học
              </Link>
              <Link to="/profile" className="hover:text-[#1E3A5F] transition-colors">
                Hồ sơ & Mentor
              </Link>
              {sampleConfirmBooking && (
                <Link
                  to={`/mentor/confirm/${sampleConfirmBooking.id}?token=${encodeURIComponent(
                    sampleConfirmBooking.confirm_token
                  )}`}
                  className="hover:text-[#0F766E] transition-colors"
                >
                  Xác nhận Mentor
                </Link>
              )}
              <Link to="/admin" className="hover:text-[#1E3A5F] transition-colors">
                Quản trị (Admin)
              </Link>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
            <p>© 2026 PeerTutor · Nền tảng gia sư đồng trang lứa dành cho học sinh THPT Việt Nam.</p>
            <p>Đồng bộ thời gian thực cùng Cloud Firestore & Firebase Authentication.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
