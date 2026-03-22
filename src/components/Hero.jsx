import { useApp } from '../context/AppContext';
import { scrollToSection } from '../lib/sections';

export default function Hero() {
  const { draft, submission } = useApp();
  const vehicleCount = draft?.vehicles?.length || 0;
  const driverCount = draft?.drivers?.length || 0;
  const status = submission?.status || 'Draft';

  const handleClick = (e, id) => {
    e.preventDefault();
    scrollToSection(id);
  };

  const statusColor = status === 'Draft' ? 'rgba(255,255,255,0.7)' :
    status === 'Quoted' ? '#34D399' :
    status === 'Bound' ? '#60A5FA' : '#FBBF24';

  return (
    <div className="gl-hero">
      <div className="gl-hero-bg-grid" />
      <div className="gl-hero-glow gl-hero-glow-1" />
      <div className="gl-hero-glow gl-hero-glow-2" />
      <div className="gl-hero-inner">
        <div className="gl-hero-left">
          <h2 className="gl-hero-title">DOT number in, bindable quote out.</h2>
          <p className="gl-hero-desc">
            One form. Every field pre-filled from FMCSA. MVRs pulled automatically. Most submissions quoted in under four minutes.
          </p>
        </div>
        <div className="gl-hero-cards">
          <a href="#vehicles" onClick={(e) => handleClick(e, 'vehicles')} className="gl-stat-card">
            <div className="gl-stat-card-icon">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="rgba(29,122,51,0.8)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="5" width="14" height="7" rx="2" />
                <circle cx="4.5" cy="12" r="1.5" />
                <circle cx="11.5" cy="12" r="1.5" />
              </svg>
            </div>
            <span className="gl-stat-label">Vehicles</span>
            <span className="gl-stat-value">{vehicleCount}</span>
            <span className="gl-stat-action">View details &rarr;</span>
          </a>
          <a href="#drivers" onClick={(e) => handleClick(e, 'drivers')} className="gl-stat-card">
            <div className="gl-stat-card-icon">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="rgba(29,122,51,0.8)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="8" cy="5" r="3" />
                <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
              </svg>
            </div>
            <span className="gl-stat-label">Drivers</span>
            <span className="gl-stat-value">{driverCount}</span>
            <span className="gl-stat-action">View details &rarr;</span>
          </a>
          <a href="#submit" onClick={(e) => handleClick(e, 'submit')} className="gl-stat-card">
            <div className="gl-stat-card-icon">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="rgba(29,122,51,0.8)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8h8M8 4v8" />
              </svg>
            </div>
            <span className="gl-stat-label">Status</span>
            <span className="gl-stat-value" style={{ color: statusColor }}>{status}</span>
            <span className="gl-stat-action">Review &rarr;</span>
          </a>
        </div>
      </div>

      <style>{`
        .gl-hero {
          background: linear-gradient(150deg, var(--brand-black) 0%, #0a160c 40%, #0f1f13 70%, #132117 100%);
          padding: 2.5rem 2rem;
          position: relative;
          overflow: hidden;
        }
        .gl-hero-bg-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(29, 122, 51, 0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(29, 122, 51, 0.04) 1px, transparent 1px);
          background-size: 40px 40px;
          mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
          -webkit-mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
          pointer-events: none;
        }
        .gl-hero-glow {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(60px);
        }
        .gl-hero-glow-1 {
          top: -30%;
          right: 5%;
          width: 400px;
          height: 400px;
          background: rgba(29, 122, 51, 0.1);
          animation: heroGlow1 6s ease-in-out infinite alternate;
        }
        .gl-hero-glow-2 {
          bottom: -40%;
          left: 15%;
          width: 350px;
          height: 350px;
          background: rgba(29, 122, 51, 0.06);
          animation: heroGlow2 8s ease-in-out infinite alternate;
        }
        @keyframes heroGlow1 {
          from { transform: translate(0, 0) scale(1); opacity: 0.6; }
          to { transform: translate(-20px, 15px) scale(1.15); opacity: 1; }
        }
        @keyframes heroGlow2 {
          from { transform: translate(0, 0) scale(1); opacity: 0.4; }
          to { transform: translate(15px, -10px) scale(1.1); opacity: 0.8; }
        }
        .gl-hero-inner {
          max-width: 1440px;
          margin: 0 auto;
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 2.5rem;
        }
        .gl-hero-left {
          flex: 1;
          max-width: 480px;
          animation: heroFadeIn 500ms ease both;
        }
        @keyframes heroFadeIn {
          from { opacity: 0; transform: translateX(-12px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .gl-hero-title {
          font-size: 1.625rem;
          font-weight: 800;
          color: white;
          letter-spacing: -0.025em;
          margin-bottom: 0.625rem;
          line-height: 1.2;
        }
        .gl-hero-desc {
          font-size: 0.875rem;
          color: rgba(255, 255, 255, 0.5);
          max-width: 440px;
          line-height: 1.65;
        }
        .gl-hero-cards {
          display: flex;
          gap: 0.875rem;
          flex-shrink: 0;
        }
        .gl-stat-card {
          background: rgba(255, 255, 255, 0.04);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: var(--radius-lg);
          padding: 1.25rem 1.5rem;
          text-decoration: none;
          display: flex;
          flex-direction: column;
          gap: 4px;
          transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
          min-width: 130px;
          position: relative;
          overflow: hidden;
          animation: heroCardIn 400ms ease both;
        }
        .gl-stat-card:nth-child(1) { animation-delay: 100ms; }
        .gl-stat-card:nth-child(2) { animation-delay: 200ms; }
        .gl-stat-card:nth-child(3) { animation-delay: 300ms; }
        @keyframes heroCardIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .gl-stat-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(29, 122, 51, 0.5), transparent);
          opacity: 0;
          transition: opacity 250ms ease;
        }
        .gl-stat-card:hover::before {
          opacity: 1;
        }
        .gl-stat-card:hover {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(29, 122, 51, 0.3);
          transform: translateY(-3px);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25), 0 0 20px rgba(29, 122, 51, 0.08);
        }
        .gl-stat-card-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: rgba(29, 122, 51, 0.1);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }
        .gl-stat-label {
          font-size: 0.6875rem;
          color: rgba(255, 255, 255, 0.45);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .gl-stat-value {
          font-size: 1.875rem;
          font-weight: 800;
          color: white;
          letter-spacing: -0.03em;
          line-height: 1.2;
        }
        .gl-stat-action {
          font-size: 0.6875rem;
          color: rgba(29, 122, 51, 0.9);
          font-weight: 600;
          margin-top: 4px;
          letter-spacing: 0.01em;
          transition: color 200ms ease;
        }
        .gl-stat-card:hover .gl-stat-action {
          color: #34d399;
        }
        @media (max-width: 1024px) {
          .gl-hero-inner {
            flex-direction: column;
            align-items: flex-start;
          }
          .gl-hero-cards {
            width: 100%;
          }
          .gl-stat-card {
            flex: 1;
          }
        }
        @media (max-width: 768px) {
          .gl-hero { padding: 1.5rem 1rem; }
          .gl-hero-title { font-size: 1.25rem; }
          .gl-hero-cards { flex-direction: column; }
          .gl-stat-card {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            padding: 1rem 1.25rem;
          }
          .gl-stat-card-icon { display: none; }
          .gl-stat-value { font-size: 1.5rem; }
        }
      `}</style>
    </div>
  );
}
