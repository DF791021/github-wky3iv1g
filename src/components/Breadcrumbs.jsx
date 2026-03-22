import { useState, useEffect } from 'react';
import { SECTIONS, scrollToSection } from '../lib/sections';

export default function Breadcrumbs() {
  const [activeId, setActiveId] = useState(SECTIONS[0].id);

  useEffect(() => {
    const handleIntersect = (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = entry.target.id.replace('section-', '');
          setActiveId(id);
          break;
        }
      }
    };

    const observer = new IntersectionObserver(handleIntersect, {
      rootMargin: '-80px 0px -60% 0px',
      threshold: 0,
    });

    for (const section of SECTIONS) {
      const el = document.getElementById(`section-${section.id}`);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleClick = (e, sectionId) => {
    e.preventDefault();
    scrollToSection(sectionId);
  };

  const activeIndex = SECTIONS.findIndex(s => s.id === activeId);

  return (
    <nav aria-label="Workflow progress" className="gl-breadcrumbs">
      <div className="gl-breadcrumbs-inner">
        <div className="gl-breadcrumbs-track">
          <div
            className="gl-breadcrumbs-bar"
            style={{ width: `${((activeIndex + 1) / SECTIONS.length) * 100}%` }}
          />
        </div>
        <ol className="gl-breadcrumbs-list">
          {SECTIONS.map((section, idx) => {
            const isActive = section.id === activeId;
            const isPast = idx < activeIndex;

            return (
              <li key={section.id} className="gl-breadcrumbs-item">
                <a
                  href={`#${section.id}`}
                  onClick={(e) => handleClick(e, section.id)}
                  title={section.label}
                  aria-current={isActive ? 'step' : undefined}
                  className={`gl-crumb ${isActive ? 'active' : ''} ${isPast ? 'past' : ''}`}
                >
                  <span className="gl-crumb-dot">
                    {isPast ? (
                      <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                        <path d="M2 6L4.5 8.5L9 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : section.step}
                  </span>
                  <span className="gl-crumb-label">{section.shortLabel}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>

      <style>{`
        .gl-breadcrumbs {
          position: sticky;
          top: 0;
          z-index: 40;
          background: var(--white);
          border-bottom: 1px solid var(--gray-200);
          backdrop-filter: blur(8px);
          background: rgba(255, 255, 255, 0.95);
        }
        .gl-breadcrumbs-inner {
          max-width: 1440px;
          margin: 0 auto;
          padding: 0 2rem;
        }
        .gl-breadcrumbs-track {
          height: 2px;
          background: var(--gray-100);
          border-radius: 1px;
          overflow: hidden;
        }
        .gl-breadcrumbs-bar {
          height: 100%;
          background: var(--brand-green);
          border-radius: 1px;
          transition: width 300ms ease;
        }
        .gl-breadcrumbs-list {
          display: flex;
          align-items: center;
          list-style: none;
          padding: 0;
          margin: 0;
          overflow-x: auto;
          gap: 0;
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .gl-breadcrumbs-list::-webkit-scrollbar { display: none; }
        .gl-breadcrumbs-item {
          flex-shrink: 0;
        }
        .gl-crumb {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 10px 12px;
          text-decoration: none;
          font-size: 0.8125rem;
          font-weight: 500;
          color: var(--gray-400);
          transition: all var(--transition);
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          white-space: nowrap;
        }
        .gl-crumb:hover {
          color: var(--gray-700);
        }
        .gl-crumb.past {
          color: var(--gray-600);
        }
        .gl-crumb.active {
          color: var(--brand-green);
          border-bottom-color: var(--brand-green);
          font-weight: 600;
        }
        .gl-crumb-dot {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          border-radius: 7px;
          font-size: 0.6875rem;
          font-weight: 700;
          flex-shrink: 0;
          background: var(--gray-100);
          color: var(--gray-400);
          transition: all var(--transition);
        }
        .gl-crumb.past .gl-crumb-dot {
          background: var(--brand-green);
          color: white;
        }
        .gl-crumb.active .gl-crumb-dot {
          background: var(--brand-green);
          color: white;
          box-shadow: 0 0 0 3px rgba(29, 122, 51, 0.12);
        }
        .gl-crumb-label {
          line-height: 1;
        }
        @media (max-width: 768px) {
          .gl-breadcrumbs-inner { padding: 0 0.75rem; }
          .gl-crumb { padding: 8px 7px; font-size: 0.75rem; }
          .gl-crumb-label { display: none; }
          .gl-crumb.active .gl-crumb-label { display: inline; }
        }
      `}</style>
    </nav>
  );
}
