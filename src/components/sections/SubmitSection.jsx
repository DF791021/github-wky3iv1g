import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

export default function SubmitSection() {
  const { draft } = useApp();
  const vehicleCount = draft?.vehicles?.length || 0;
  const driverCount = draft?.drivers?.length || 0;

  return (
    <section className="section-card" id="section-submit">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">11</div>
          <h2 className="section-title">Review + Submit</h2>
          <p className="section-description">Final review and quote generation</p>
        </div>
      </div>
      <div className="section-body">
        <div className="submit-summary">
          <div className="submit-summary-item">
            <span className="submit-summary-value">{vehicleCount}</span>
            <span className="submit-summary-label">Vehicles</span>
          </div>
          <div className="submit-summary-divider" />
          <div className="submit-summary-item">
            <span className="submit-summary-value">{driverCount}</span>
            <span className="submit-summary-label">Drivers</span>
          </div>
          <div className="submit-summary-divider" />
          <div className="submit-summary-item">
            <span className="submit-summary-value">{draft?.commodities?.length || 0}</span>
            <span className="submit-summary-label">Commodities</span>
          </div>
        </div>
        <p className="submit-desc">
          Review all information before submitting to CoverWhale for a quote.
        </p>
        <button className="btn btn-primary submit-btn">
          Generate Quote
        </button>
      </div>

      <style>{`
        .submit-summary {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0;
          background: var(--gray-50);
          border: 1px solid var(--gray-200);
          border-radius: var(--radius-lg);
          padding: 20px;
          margin-bottom: 24px;
        }
        .submit-summary-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }
        .submit-summary-value {
          font-size: 1.5rem;
          font-weight: 800;
          color: var(--gray-900);
          letter-spacing: -0.03em;
          line-height: 1;
        }
        .submit-summary-label {
          font-size: 0.6875rem;
          font-weight: 600;
          color: var(--gray-500);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .submit-summary-divider {
          width: 1px;
          height: 32px;
          background: var(--gray-200);
          flex-shrink: 0;
        }
        .submit-desc {
          color: var(--gray-500);
          font-size: 0.875rem;
          margin-bottom: 20px;
          line-height: 1.5;
        }
        .submit-btn {
          padding: 12px 32px;
          font-size: 0.9375rem;
          font-weight: 700;
        }
        @media (max-width: 768px) {
          .submit-summary {
            padding: 16px;
          }
          .submit-summary-value {
            font-size: 1.25rem;
          }
        }
      `}</style>
    </section>
  );
}
