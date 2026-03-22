import { useApp } from '../context/AppContext';

export default function Header() {
  const { persistence, saveDraft } = useApp();

  return (
    <header className="gl-header">
      <div className="gl-header-inner">
        <div className="gl-header-brand">
          <img
            src="/500_x_100_black_and_green_spelled_out.png"
            alt="Green Lite Insurance Agency"
            className="gl-header-logo"
          />
          <span className="gl-header-badge">Intake</span>
        </div>
        <div className="gl-header-actions">
          {persistence.saveMessage && (
            <span className="gl-header-save-msg">{persistence.saveMessage}</span>
          )}
          <button
            className="gl-btn gl-btn-ghost"
            onClick={() => window.location.reload()}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 2.5V6H6" />
              <path d="M2.87 6A6 6 0 1 1 2.05 9" />
            </svg>
            New Draft
          </button>
          <button
            className="gl-btn gl-btn-primary"
            onClick={saveDraft}
            disabled={persistence.saving}
          >
            {persistence.saving ? (
              <>
                <span className="gl-btn-spinner" />
                Saving...
              </>
            ) : (
              'Save Draft'
            )}
          </button>
        </div>
      </div>

      <style>{`
        .gl-header {
          background: var(--white);
          border-bottom: 1px solid var(--gray-200);
          position: relative;
          z-index: 50;
        }
        .gl-header::after {
          content: '';
          position: absolute;
          bottom: -1px;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, var(--brand-green), #34d399, var(--brand-green));
          background-size: 200% 100%;
          animation: headerShine 4s ease-in-out infinite;
        }
        @keyframes headerShine {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .gl-header-inner {
          max-width: 1440px;
          margin: 0 auto;
          padding: 0 2rem;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .gl-header-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .gl-header-logo {
          height: 32px;
          width: auto;
          display: block;
        }
        .gl-header-badge {
          font-size: 0.6875rem;
          font-weight: 600;
          color: var(--brand-green);
          background: var(--brand-green-light);
          padding: 3px 10px;
          border-radius: 100px;
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }
        .gl-header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .gl-header-save-msg {
          font-size: 0.75rem;
          color: var(--gray-500);
          font-weight: 500;
          padding-right: 8px;
          animation: fadeInMsg 300ms ease;
        }
        @keyframes fadeInMsg {
          from { opacity: 0; transform: translateX(4px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .gl-btn {
          font-family: var(--font);
          font-size: 0.8125rem;
          font-weight: 600;
          padding: 7px 16px;
          border-radius: var(--radius);
          cursor: pointer;
          transition: all var(--transition);
          border: none;
          line-height: 1.4;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .gl-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .gl-btn-ghost {
          background: transparent;
          color: var(--gray-600);
        }
        .gl-btn-ghost:hover:not(:disabled) {
          background: var(--gray-100);
          color: var(--gray-900);
        }
        .gl-btn-primary {
          background: linear-gradient(135deg, var(--brand-green) 0%, #198c2f 100%);
          color: white;
          box-shadow: 0 1px 3px rgba(29, 122, 51, 0.2);
        }
        .gl-btn-primary:hover:not(:disabled) {
          background: linear-gradient(135deg, var(--brand-green-hover) 0%, var(--brand-green) 100%);
          box-shadow: 0 4px 12px rgba(29, 122, 51, 0.35);
          transform: translateY(-1px);
        }
        .gl-btn-primary:active:not(:disabled) {
          transform: translateY(0);
        }
        .gl-btn-spinner {
          display: inline-block;
          width: 14px;
          height: 14px;
          border: 2px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 640px) {
          .gl-header-inner { padding: 0 1rem; height: 56px; }
          .gl-header-logo { height: 26px; }
          .gl-header-badge { display: none; }
          .gl-header-save-msg { display: none; }
          .gl-btn { padding: 6px 12px; font-size: 0.75rem; }
        }
      `}</style>
    </header>
  );
}
