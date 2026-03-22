import { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

export default function LookupSection() {
  const { draft, setDraft, persistence, setPersistence, setErrors } = useApp();
  const [dotInput, setDotInput] = useState(draft?.lookup?.dotNumber || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleLookup = async () => {
    const dot = dotInput.trim();
    if (!dot) {
      setError('Enter a DOT number to look up.');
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
        source: data.lookup?.source || '',
        warnings: data.lookup?.warnings || [],
      });
      setErrors([]);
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
    <section className="section-card" id="section-lookup">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">1</div>
          <h2 className="section-title">DOT Number Lookup</h2>
          <p className="section-description">Start here -- enter a DOT# to prefill the entire form</p>
        </div>
      </div>
      <div className="section-body">
        <div className="lookup-hero">
          <div className="lookup-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <div className="lookup-input-row">
            <div className="lookup-input-wrapper">
              <label htmlFor="dot-number-input" className="lookup-label">USDOT Number</label>
              <input
                ref={inputRef}
                id="dot-number-input"
                className="form-control lookup-input"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 1234567"
                value={dotInput}
                onChange={(e) => setDotInput(e.target.value.replace(/\D/g, ''))}
                onKeyDown={handleKeyDown}
                autoFocus
                disabled={loading}
              />
            </div>
            <button
              className="btn btn-primary lookup-btn"
              onClick={handleLookup}
              disabled={loading || !dotInput.trim()}
            >
              {loading ? (
                <span className="lookup-spinner" />
              ) : (
                'Look Up'
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="lookup-error">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 5V8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="8" cy="11" r="0.75" fill="currentColor" />
            </svg>
            {error}
          </div>
        )}

        {result && (
          <div className="lookup-result">
            <div className="lookup-result-header">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="8" stroke="var(--brand-green)" strokeWidth="1.5" />
                <path d="M6 9.5L8 11.5L12 7" stroke="var(--brand-green)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Carrier found -- form prefilled</span>
            </div>
            <div className="lookup-result-grid">
              <div className="lookup-result-item">
                <span className="lookup-result-label">Legal Name</span>
                <span className="lookup-result-value">{result.legalName || '--'}</span>
              </div>
              <div className="lookup-result-item">
                <span className="lookup-result-label">DBA</span>
                <span className="lookup-result-value">{result.dbaName || '--'}</span>
              </div>
              <div className="lookup-result-item">
                <span className="lookup-result-label">Status</span>
                <span className="lookup-result-value">{result.usdotStatus || '--'}</span>
              </div>
              <div className="lookup-result-item">
                <span className="lookup-result-label">Power Units</span>
                <span className="lookup-result-value">{result.powerUnits || '--'}</span>
              </div>
              {result.address?.city && (
                <div className="lookup-result-item">
                  <span className="lookup-result-label">Location</span>
                  <span className="lookup-result-value">
                    {[result.address.city, result.address.state].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
              <div className="lookup-result-item">
                <span className="lookup-result-label">Source</span>
                <span className="lookup-result-value lookup-result-source">{result.source || '--'}</span>
              </div>
            </div>
            {result.warnings?.length > 0 && (
              <div className="warning-box" style={{ marginTop: 12 }}>
                {result.warnings.map((w, i) => (
                  <div key={i}>{w.source}: {w.message}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {!result && !error && !loading && (
          <p className="lookup-hint">
            Enter your USDOT number above and hit Look Up. Business info, addresses, and unit counts will be auto-populated from FMCSA records.
          </p>
        )}
      </div>

      <style>{`
        .lookup-hero {
          display: flex;
          align-items: flex-end;
          gap: 16px;
          margin-bottom: 20px;
        }
        .lookup-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 48px;
          height: 48px;
          border-radius: var(--radius-lg);
          background: var(--brand-green-light);
          color: var(--brand-green);
          flex-shrink: 0;
        }
        .lookup-input-row {
          flex: 1;
          display: flex;
          align-items: flex-end;
          gap: 10px;
        }
        .lookup-input-wrapper {
          flex: 1;
          max-width: 320px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .lookup-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--gray-600);
          letter-spacing: 0.01em;
        }
        .lookup-input {
          font-size: 1.125rem;
          font-weight: 600;
          padding: 10px 14px;
          letter-spacing: 0.04em;
        }
        .lookup-btn {
          padding: 10px 28px;
          font-size: 0.875rem;
          height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 100px;
        }
        .lookup-spinner {
          display: inline-block;
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .lookup-error {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          background: var(--error-light);
          border: 1px solid rgba(205, 61, 100, 0.2);
          border-radius: var(--radius);
          color: var(--error);
          font-size: 0.8125rem;
          font-weight: 500;
          margin-bottom: 12px;
        }
        .lookup-result {
          background: var(--brand-green-light);
          border: 1px solid var(--brand-green-muted);
          border-radius: var(--radius-lg);
          padding: 16px 20px;
          animation: fadeIn 200ms ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .lookup-result-header {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--brand-green);
          margin-bottom: 14px;
        }
        .lookup-result-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .lookup-result-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .lookup-result-label {
          font-size: 0.6875rem;
          font-weight: 600;
          color: var(--gray-500);
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .lookup-result-value {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--gray-900);
        }
        .lookup-result-source {
          font-size: 0.75rem;
          color: var(--gray-500);
          font-weight: 500;
        }
        .lookup-hint {
          color: var(--gray-500);
          font-size: 0.8125rem;
          line-height: 1.6;
        }
        @media (max-width: 768px) {
          .lookup-hero {
            flex-direction: column;
            align-items: stretch;
          }
          .lookup-icon { display: none; }
          .lookup-input-row {
            flex-direction: column;
            align-items: stretch;
          }
          .lookup-input-wrapper { max-width: none; }
          .lookup-btn { width: 100%; }
          .lookup-result-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>
    </section>
  );
}
