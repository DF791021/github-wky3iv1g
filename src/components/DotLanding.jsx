import { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export default function DotLanding() {
  const { setDraft, persistence, setPersistence, setErrors, setLookupComplete } = useApp();
  const [dotInput, setDotInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleLookup = async () => {
    const dot = dotInput.trim();
    if (!dot) {
      setError('Please enter a DOT number.');
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const draftId = persistence.draftId || '';
      const url = `/api/fmcsa/${encodeURIComponent(dot)}${draftId ? `?draftId=${encodeURIComponent(draftId)}` : ''}`;
      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'FMCSA lookup failed.');
      }

      if (data.draft) {
        setDraft(data.draft);
      }
      if (data.draftId) {
        setPersistence(prev => ({
          ...prev,
          draftId: data.draftId,
          recentDrafts: data.recentDrafts || prev.recentDrafts,
          recentActivity: data.recentActivity || prev.recentActivity,
        }));
      }

      const carrier = data.lookup?.carrier;
      setResult({
        legalName: carrier?.legalName || '',
        dbaName: carrier?.dbaName || '',
        address: carrier?.address || {},
        usdotStatus: carrier?.usdotStatus || '',
        powerUnits: carrier?.powerUnits || '',
      });
      setErrors([]);

      setTimeout(() => {
        setLookupComplete(true);
      }, 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleLookup();
    }
  };

  return (
    <div className="dl">
      <header className="dl-header">
        <div className="dl-header-inner">
          <img
            src="/500_x_100_black_and_green_spelled_out.png"
            alt="Green Lite Insurance Agency"
            className="dl-logo"
          />
        </div>
      </header>

      <main className="dl-main">
        <div className="dl-bg-grid" />
        <div className="dl-glow dl-glow-1" />
        <div className="dl-glow dl-glow-2" />
        <div className="dl-glow dl-glow-3" />

        <div className="dl-content">
          <div className="dl-left">
            <span className="dl-eyebrow">Commercial Trucking Insurance</span>
            <h1 className="dl-title">
              Get a quote in <span className="dl-title-accent">minutes</span>, not days.
            </h1>
            <p className="dl-desc">
              Enter your DOT number and we'll pull your FMCSA records to pre-fill the entire application. No paperwork, no phone tag.
            </p>

            <div className="dl-features">
              <div className="dl-feature">
                <div className="dl-feature-icon">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="8" cy="8" r="6" />
                    <path d="M16 16l-3.5-3.5" />
                  </svg>
                </div>
                <div className="dl-feature-text">
                  <span className="dl-feature-title">FMCSA Auto-Fill</span>
                  <span className="dl-feature-desc">Business info, addresses, and unit counts pulled from federal records</span>
                </div>
              </div>
              <div className="dl-feature">
                <div className="dl-feature-icon">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="14" height="12" rx="2" />
                    <path d="M2 7h14" />
                    <path d="M6 11h2" />
                  </svg>
                </div>
                <div className="dl-feature-text">
                  <span className="dl-feature-title">Instant MVR Pulls</span>
                  <span className="dl-feature-desc">Order motor vehicle reports directly from the intake form</span>
                </div>
              </div>
              <div className="dl-feature">
                <div className="dl-feature-icon">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="9" r="7" />
                    <path d="M9 5v4l2.5 2.5" />
                  </svg>
                </div>
                <div className="dl-feature-text">
                  <span className="dl-feature-title">Quotes in Minutes</span>
                  <span className="dl-feature-desc">Most submissions quoted in under four minutes, bindable same-day</span>
                </div>
              </div>
            </div>

            <div className="dl-trust">
              <div className="dl-trust-item">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="rgba(29,122,51,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 1L8.5 4.5L12.5 5L9.75 7.5L10.5 11.5L7 9.5L3.5 11.5L4.25 7.5L1.5 5L5.5 4.5L7 1Z" />
                </svg>
                <span>A-Rated Carrier</span>
              </div>
              <div className="dl-trust-divider" />
              <div className="dl-trust-item">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="rgba(29,122,51,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 1.5L7 1.5C4 1.5 1.5 4 1.5 7v2.5c0 1.1.9 2 2 2h1c.55 0 1-.45 1-1V8c0-.55-.45-1-1-1h-1C4.27 4.56 5.83 3 7 3c1.17 0 2.73 1.56 3.5 4h-1c-.55 0-1 .45-1 1v2.5c0 .55.45 1 1 1h1c1.1 0 2-.9 2-2V7c0-3-2.5-5.5-5.5-5.5z" />
                </svg>
                <span>Live Support</span>
              </div>
              <div className="dl-trust-divider" />
              <div className="dl-trust-item">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="rgba(29,122,51,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="10" height="7" rx="1.5" />
                  <path d="M4.5 5V3.5a2.5 2.5 0 015 0V5" />
                </svg>
                <span>Secure &amp; Encrypted</span>
              </div>
            </div>
          </div>

          <div className="dl-right">
            <div className="dl-card">
              <div className="dl-card-header">
                <h2 className="dl-card-title">Start Your Quote</h2>
                <p className="dl-card-subtitle">Takes less than 5 minutes</p>
              </div>

              <label htmlFor="dot-landing-input" className="dl-label">
                USDOT Number
              </label>
              <div className="dl-input-row">
                <input
                  ref={inputRef}
                  id="dot-landing-input"
                  className="dl-input"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 1234567"
                  value={dotInput}
                  onChange={(e) => setDotInput(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={handleKeyDown}
                  disabled={loading || !!result}
                />
                <button
                  className="dl-btn"
                  onClick={handleLookup}
                  disabled={loading || !dotInput.trim() || !!result}
                >
                  {loading ? <span className="dl-spinner" /> : 'Look Up'}
                </button>
              </div>

              {error && (
                <div className="dl-error">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M8 5V8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="8" cy="11" r="0.75" fill="currentColor" />
                  </svg>
                  {error}
                </div>
              )}

              {result && (
                <div className="dl-result">
                  <div className="dl-result-check">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <circle cx="10" cy="10" r="9" stroke="var(--brand-green)" strokeWidth="1.5" />
                      <path d="M6.5 10.5L9 13L13.5 7.5" stroke="var(--brand-green)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Carrier found</span>
                  </div>
                  <div className="dl-result-grid">
                    <div className="dl-result-item">
                      <span className="dl-result-label">Legal Name</span>
                      <span className="dl-result-value">{result.legalName || '--'}</span>
                    </div>
                    {result.dbaName && (
                      <div className="dl-result-item">
                        <span className="dl-result-label">DBA</span>
                        <span className="dl-result-value">{result.dbaName}</span>
                      </div>
                    )}
                    <div className="dl-result-item">
                      <span className="dl-result-label">Status</span>
                      <span className="dl-result-value">{result.usdotStatus || '--'}</span>
                    </div>
                    {result.address?.city && (
                      <div className="dl-result-item">
                        <span className="dl-result-label">Location</span>
                        <span className="dl-result-value">
                          {[result.address.city, result.address.state].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="dl-progress-bar">
                    <div className="dl-progress-fill" />
                  </div>
                  <p className="dl-loading-text">Loading your application...</p>
                </div>
              )}

              {!result && !error && !loading && (
                <p className="dl-hint">
                  Your DOT number is on your FMCSA registration. Typically 5-8 digits.
                </p>
              )}
            </div>
          </div>
        </div>
      </main>

      <style>{`
        .dl {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: var(--brand-black);
        }

        .dl-header {
          background: var(--white);
          border-bottom: 1px solid var(--gray-200);
          position: relative;
          z-index: 10;
          flex-shrink: 0;
        }
        .dl-header::after {
          content: '';
          position: absolute;
          bottom: -1px;
          left: 0;
          right: 0;
          height: 2px;
          background: var(--brand-green);
        }
        .dl-header-inner {
          max-width: 1440px;
          margin: 0 auto;
          padding: 0 2rem;
          height: 64px;
          display: flex;
          align-items: center;
        }
        .dl-logo {
          height: 32px;
          width: auto;
          display: block;
        }

        .dl-main {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          background: linear-gradient(160deg, var(--brand-black) 0%, #0a160c 30%, #0f1f13 60%, #132117 100%);
        }

        .dl-bg-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(29, 122, 51, 0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(29, 122, 51, 0.035) 1px, transparent 1px);
          background-size: 56px 56px;
          mask-image: radial-gradient(ellipse 70% 60% at 50% 50%, black 20%, transparent 100%);
          -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 50%, black 20%, transparent 100%);
          pointer-events: none;
        }
        .dl-glow {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(80px);
        }
        .dl-glow-1 {
          top: -10%;
          left: 10%;
          width: 500px;
          height: 500px;
          background: rgba(29, 122, 51, 0.08);
          animation: glowDrift 8s ease-in-out infinite alternate;
        }
        .dl-glow-2 {
          bottom: -15%;
          right: 10%;
          width: 400px;
          height: 400px;
          background: rgba(29, 122, 51, 0.06);
          animation: glowDrift 10s ease-in-out infinite alternate-reverse;
        }
        .dl-glow-3 {
          top: 40%;
          left: 50%;
          width: 300px;
          height: 300px;
          background: rgba(29, 122, 51, 0.04);
          animation: glowDrift 12s ease-in-out infinite alternate;
        }
        @keyframes glowDrift {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(-20px, 15px) scale(1.15); }
        }

        .dl-content {
          position: relative;
          z-index: 1;
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
          padding: 48px 40px;
          display: grid;
          grid-template-columns: 1fr 440px;
          gap: 64px;
          align-items: center;
        }

        .dl-left {
          animation: fadeInLeft 500ms ease both;
        }
        @keyframes fadeInLeft {
          from { opacity: 0; transform: translateX(-16px); }
          to { opacity: 1; transform: translateX(0); }
        }

        .dl-eyebrow {
          display: inline-block;
          font-size: 0.6875rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--brand-green);
          background: rgba(29, 122, 51, 0.12);
          padding: 5px 14px;
          border-radius: 100px;
          margin-bottom: 24px;
        }
        .dl-title {
          font-size: 2.75rem;
          font-weight: 800;
          color: var(--white);
          letter-spacing: -0.035em;
          line-height: 1.1;
          margin-bottom: 16px;
        }
        .dl-title-accent {
          background: linear-gradient(135deg, #34d399, var(--brand-green));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .dl-desc {
          font-size: 1rem;
          color: rgba(255, 255, 255, 0.5);
          line-height: 1.7;
          max-width: 460px;
          margin-bottom: 40px;
        }

        .dl-features {
          display: flex;
          flex-direction: column;
          gap: 20px;
          margin-bottom: 40px;
        }
        .dl-feature {
          display: flex;
          align-items: flex-start;
          gap: 14px;
        }
        .dl-feature-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: rgba(29, 122, 51, 0.1);
          border: 1px solid rgba(29, 122, 51, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: var(--brand-green);
        }
        .dl-feature-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .dl-feature-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.9);
        }
        .dl-feature-desc {
          font-size: 0.8125rem;
          color: rgba(255, 255, 255, 0.4);
          line-height: 1.5;
        }

        .dl-trust {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .dl-trust-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.4);
        }
        .dl-trust-divider {
          width: 1px;
          height: 14px;
          background: rgba(255, 255, 255, 0.1);
        }

        .dl-right {
          animation: fadeInRight 500ms 150ms ease both;
        }
        @keyframes fadeInRight {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .dl-card {
          background: var(--white);
          border-radius: var(--radius-xl);
          padding: 36px 32px;
          box-shadow:
            0 24px 72px rgba(0, 0, 0, 0.35),
            0 8px 24px rgba(0, 0, 0, 0.2),
            0 0 0 1px rgba(29, 122, 51, 0.08);
          position: relative;
        }
        .dl-card::before {
          content: '';
          position: absolute;
          top: -1px;
          left: 16%;
          right: 16%;
          height: 3px;
          background: linear-gradient(90deg, transparent, var(--brand-green), transparent);
          border-radius: 2px;
        }

        .dl-card-header {
          margin-bottom: 28px;
          text-align: center;
        }
        .dl-card-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--gray-900);
          margin-bottom: 4px;
        }
        .dl-card-subtitle {
          font-size: 0.8125rem;
          color: var(--gray-400);
          font-weight: 500;
        }

        .dl-label {
          display: block;
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--gray-600);
          letter-spacing: 0.02em;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .dl-input-row {
          display: flex;
          gap: 10px;
        }
        .dl-input {
          flex: 1;
          font-family: var(--font);
          font-size: 1.125rem;
          font-weight: 600;
          padding: 12px 14px;
          border: 2px solid var(--gray-200);
          border-radius: var(--radius-lg);
          color: var(--gray-900);
          letter-spacing: 0.04em;
          transition: all var(--transition);
          background: var(--white);
        }
        .dl-input::placeholder {
          color: var(--gray-300);
          font-weight: 400;
        }
        .dl-input:focus {
          border-color: var(--brand-green) !important;
          box-shadow: 0 0 0 4px rgba(29, 122, 51, 0.1);
        }
        .dl-input:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .dl-btn {
          font-family: var(--font);
          font-size: 0.9375rem;
          font-weight: 700;
          padding: 12px 28px;
          background: linear-gradient(135deg, var(--brand-green) 0%, #198c2f 100%);
          color: white;
          border: none;
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
          white-space: nowrap;
          min-width: 110px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(29, 122, 51, 0.25);
        }
        .dl-btn:hover:not(:disabled) {
          background: linear-gradient(135deg, var(--brand-green-hover) 0%, var(--brand-green) 100%);
          box-shadow: 0 6px 20px rgba(29, 122, 51, 0.4);
          transform: translateY(-2px);
        }
        .dl-btn:active:not(:disabled) {
          transform: translateY(0);
          box-shadow: 0 2px 6px rgba(29, 122, 51, 0.2);
        }
        .dl-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .dl-spinner {
          display: inline-block;
          width: 20px;
          height: 20px;
          border: 2.5px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: dlSpin 0.6s linear infinite;
        }
        @keyframes dlSpin {
          to { transform: rotate(360deg); }
        }

        .dl-error {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 14px;
          background: var(--error-light);
          border: 1px solid rgba(220, 38, 38, 0.15);
          border-radius: var(--radius);
          color: var(--error);
          font-size: 0.8125rem;
          font-weight: 500;
          margin-top: 16px;
          animation: dlSlideIn 200ms ease;
        }
        @keyframes dlSlideIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .dl-result {
          margin-top: 20px;
          background: var(--brand-green-light);
          border: 1px solid var(--brand-green-muted);
          border-radius: var(--radius-lg);
          padding: 20px;
          animation: dlSlideIn 300ms ease;
        }
        .dl-result-check {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          font-weight: 700;
          color: var(--brand-green);
          margin-bottom: 16px;
        }
        .dl-result-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 20px;
        }
        .dl-result-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .dl-result-label {
          font-size: 0.6875rem;
          font-weight: 600;
          color: var(--gray-500);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .dl-result-value {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--gray-900);
        }
        .dl-progress-bar {
          height: 3px;
          background: var(--brand-green-muted);
          border-radius: 2px;
          overflow: hidden;
          margin-bottom: 8px;
        }
        .dl-progress-fill {
          height: 100%;
          background: var(--brand-green);
          border-radius: 2px;
          animation: dlProgressFill 1.6s ease-in-out forwards;
        }
        @keyframes dlProgressFill {
          from { width: 0%; }
          to { width: 100%; }
        }
        .dl-loading-text {
          font-size: 0.8125rem;
          color: var(--gray-500);
          text-align: center;
          animation: dlPulse 1.2s ease-in-out infinite;
        }
        @keyframes dlPulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        .dl-hint {
          color: var(--gray-400);
          font-size: 0.8125rem;
          line-height: 1.6;
          margin-top: 14px;
          text-align: center;
        }

        @media (max-width: 1024px) {
          .dl-content {
            grid-template-columns: 1fr;
            gap: 40px;
            max-width: 520px;
            padding: 40px 24px;
          }
          .dl-left {
            text-align: center;
          }
          .dl-title {
            font-size: 2rem;
          }
          .dl-desc {
            margin-left: auto;
            margin-right: auto;
          }
          .dl-features {
            align-items: center;
          }
          .dl-feature {
            text-align: left;
          }
          .dl-trust {
            justify-content: center;
          }
        }

        @media (max-width: 640px) {
          .dl-header-inner { padding: 0 1rem; }
          .dl-logo { height: 28px; }
          .dl-content {
            padding: 32px 16px 48px;
          }
          .dl-title { font-size: 1.625rem; }
          .dl-desc { font-size: 0.9375rem; }
          .dl-card { padding: 28px 20px; }
          .dl-input-row { flex-direction: column; }
          .dl-btn { width: 100%; padding: 14px; }
          .dl-input { font-size: 1.125rem; }
          .dl-result-grid { grid-template-columns: 1fr; }
          .dl-features { gap: 16px; }
          .dl-feature-desc { display: none; }
          .dl-trust { flex-wrap: wrap; justify-content: center; gap: 12px; }
          .dl-trust-divider { display: none; }
        }
      `}</style>
    </div>
  );
}
