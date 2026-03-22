import { useApp } from '../context/AppContext';
import { SECTIONS, scrollToSection } from '../lib/sections';

export default function Sidebar() {
  const { draft, errors } = useApp();

  const handleJump = (e, id) => {
    e.preventDefault();
    scrollToSection(id);
  };

  return (
    <aside className="gl-sidebar">
      <div className="gl-sidebar-card">
        <h3 className="gl-sidebar-heading">Draft Overview</h3>
        <div className="gl-sidebar-stats">
          <a href="#vehicles" onClick={(e) => handleJump(e, 'vehicles')} className="gl-sidebar-stat">
            <span className="gl-sidebar-stat-num">{draft?.vehicles?.length || 0}</span>
            <span className="gl-sidebar-stat-label">Vehicles</span>
          </a>
          <div className="gl-sidebar-stat-divider" />
          <a href="#drivers" onClick={(e) => handleJump(e, 'drivers')} className="gl-sidebar-stat">
            <span className="gl-sidebar-stat-num">{draft?.drivers?.length || 0}</span>
            <span className="gl-sidebar-stat-label">Drivers</span>
          </a>
        </div>
      </div>

      <nav aria-label="Section quick navigation" className="gl-sidebar-card">
        <h3 className="gl-sidebar-heading">Sections</h3>
        <ol className="gl-sidebar-nav">
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={(e) => handleJump(e, section.id)}
                className="gl-sidebar-nav-link"
              >
                <span className="gl-sidebar-nav-num">{section.step}</span>
                <span className="gl-sidebar-nav-text">{section.shortLabel}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {errors.length > 0 && (
        <div className="gl-sidebar-card gl-sidebar-errors">
          <h3 className="gl-sidebar-heading gl-sidebar-heading-error">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ marginRight: 6, flexShrink: 0 }}>
              <circle cx="8" cy="8" r="7" stroke="var(--error)" strokeWidth="1.5" />
              <path d="M8 5V8.5" stroke="var(--error)" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="8" cy="11" r="0.75" fill="var(--error)" />
            </svg>
            {errors.length} {errors.length === 1 ? 'Issue' : 'Issues'} Found
          </h3>
          <ul className="gl-sidebar-error-list">
            {errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      <style>{`
        .gl-sidebar {
          display: flex;
          flex-direction: column;
          gap: 12px;
          position: sticky;
          top: 76px;
        }
        .gl-sidebar-card {
          background: var(--white);
          border: 1px solid var(--gray-200);
          border-radius: var(--radius-xl);
          padding: 20px;
          box-shadow: var(--shadow-sm);
          transition: box-shadow 300ms ease, border-color 300ms ease;
        }
        .gl-sidebar-card:hover {
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.06);
          border-color: var(--gray-300);
        }
        .gl-sidebar-heading {
          font-size: 0.6875rem;
          font-weight: 700;
          color: var(--gray-500);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 16px;
        }
        .gl-sidebar-heading-error {
          color: var(--error);
          display: flex;
          align-items: center;
        }
        .gl-sidebar-stats {
          display: flex;
          align-items: center;
        }
        .gl-sidebar-stat {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          text-decoration: none;
          padding: 12px 0;
          border-radius: var(--radius);
          transition: all var(--transition);
          cursor: pointer;
        }
        .gl-sidebar-stat:hover {
          background: var(--gray-50);
          transform: translateY(-1px);
        }
        .gl-sidebar-stat-num {
          font-size: 1.75rem;
          font-weight: 800;
          color: var(--gray-900);
          line-height: 1;
          letter-spacing: -0.03em;
        }
        .gl-sidebar-stat-label {
          font-size: 0.6875rem;
          color: var(--gray-500);
          font-weight: 500;
          letter-spacing: 0.01em;
        }
        .gl-sidebar-stat-divider {
          width: 1px;
          height: 32px;
          background: var(--gray-200);
          flex-shrink: 0;
        }
        .gl-sidebar-nav {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .gl-sidebar-nav-link {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: var(--radius);
          text-decoration: none;
          color: var(--gray-600);
          font-size: 0.8125rem;
          font-weight: 500;
          transition: all var(--transition);
        }
        .gl-sidebar-nav-link:hover {
          background: var(--brand-green-light);
          color: var(--brand-green);
          transform: translateX(2px);
        }
        .gl-sidebar-nav-num {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 7px;
          background: var(--gray-100);
          color: var(--gray-500);
          font-size: 0.6875rem;
          font-weight: 700;
          flex-shrink: 0;
          transition: all var(--transition);
        }
        .gl-sidebar-nav-link:hover .gl-sidebar-nav-num {
          background: var(--brand-green);
          color: white;
        }
        .gl-sidebar-nav-text {
          line-height: 1;
        }
        .gl-sidebar-errors {
          border-color: rgba(220, 38, 38, 0.2);
          background: var(--error-light);
        }
        .gl-sidebar-error-list {
          list-style: none;
          padding: 0;
          margin: 0;
          font-size: 0.8125rem;
          color: var(--gray-800);
        }
        .gl-sidebar-error-list li {
          padding: 6px 0;
          border-top: 1px solid rgba(220, 38, 38, 0.1);
          line-height: 1.4;
        }
        .gl-sidebar-error-list li:first-child {
          border-top: none;
        }
        @media (max-width: 1200px) {
          .gl-sidebar { position: static; }
        }
      `}</style>
    </aside>
  );
}
