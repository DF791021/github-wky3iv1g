import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

export default function LossSection() {
  const { draft, updateDraft } = useApp();

  return (
    <section className="section-card" id="section-loss">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">10</div>
          <h2 className="section-title">Loss History</h2>
          <p className="section-description">Claims and loss run details</p>
        </div>
      </div>
      <div className="section-body">
        <div className="form-grid-3">
          <div className="form-group">
            <label>Total Claims (3yr)</label>
            <input
              type="number"
              className="form-control"
              value={draft?.loss?.totalClaims || ''}
              onChange={(e) => updateDraft('loss.totalClaims', e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="form-group">
            <label>Total Incurred</label>
            <input
              type="number"
              className="form-control"
              value={draft?.loss?.totalIncurred || ''}
              onChange={(e) => updateDraft('loss.totalIncurred', e.target.value)}
              placeholder="$0"
            />
          </div>
          <div className="form-group">
            <label>Prior Carrier</label>
            <input
              className="form-control"
              value={draft?.loss?.priorCarrier || ''}
              onChange={(e) => updateDraft('loss.priorCarrier', e.target.value)}
              placeholder="Previous insurance carrier"
            />
          </div>
        </div>
        <div className="info-box" style={{ marginTop: 20 }}>
          Upload loss runs for the past 3-5 years for faster quoting.
        </div>
      </div>
    </section>
  );
}
