import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Đã xảy ra lỗi không mong muốn.' };
  }

  componentDidCatch(error: Error) {
    console.error('PeerTutor ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyDetail = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.path && parsed?.operationType) {
          friendlyDetail = `Lỗi quyền truy cập Firestore (${parsed.operationType} tại ${parsed.path}): ${parsed.error}`;
        }
      } catch {
        // Plain text error
      }

      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h1 className="text-xl font-extrabold text-[#1E3A5F]">
              Có lỗi kết nối dữ liệu Firestore
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed break-words">
              {friendlyDetail}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.reload();
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#1E3A5F] hover:bg-[#152A45] rounded-lg cursor-pointer"
              >
                Tải lại ứng dụng
              </button>
              <a
                href="/"
                className="px-4 py-2 text-sm font-semibold text-[#0F766E] border border-[#0F766E] rounded-lg"
              >
                Về trang chủ
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
