import { getAdjacentSections, scrollToSection } from '../lib/sections';

export default function SectionNav({ sectionId }) {
  const { prev, next } = getAdjacentSections(sectionId);

  const handleClick = (e, id) => {
    e.preventDefault();
    scrollToSection(id);
  };

  return (
    <div className="gl-section-nav">
      {prev ? (
        <a
          href={`#${prev.id}`}
          onClick={(e) => handleClick(e, prev.id)}
          rel="prev"
          className="gl-section-nav-link"
        >
          <span className="gl-section-nav-hint">Previous</span>
          <span className="gl-section-nav-target">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4 }}>
              <path d="M8.5 3L4.5 7L8.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {prev.label}
          </span>
        </a>
      ) : <span />}
      {next ? (
        <a
          href={`#${next.id}`}
          onClick={(e) => handleClick(e, next.id)}
          rel="next"
          className="gl-section-nav-link gl-section-nav-right"
        >
          <span className="gl-section-nav-hint">Next</span>
          <span className="gl-section-nav-target">
            {next.label}
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginLeft: 4 }}>
              <path d="M5.5 3L9.5 7L5.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </a>
      ) : <span />}

      <style>{`
        .gl-section-nav {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding-top: 16px;
          margin-top: 8px;
        }
        .gl-section-nav-link {
          display: flex;
          flex-direction: column;
          gap: 3px;
          text-decoration: none;
          padding: 8px 14px;
          border-radius: var(--radius-lg);
          transition: all var(--transition);
        }
        .gl-section-nav-link:hover {
          background: var(--gray-50);
        }
        .gl-section-nav-right {
          text-align: right;
          align-items: flex-end;
        }
        .gl-section-nav-hint {
          font-size: 0.6875rem;
          color: var(--gray-400);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .gl-section-nav-target {
          display: flex;
          align-items: center;
          font-size: 0.8125rem;
          font-weight: 600;
          color: var(--brand-green);
        }
      `}</style>
    </div>
  );
}
