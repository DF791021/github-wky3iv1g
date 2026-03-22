import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

export default function OperationsSection() {
  const { draft, updateDraft } = useApp();

  return (
    <section className="section-card" id="section-operations">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">5</div>
          <h2 className="section-title">Operations</h2>
          <p className="section-description">Operational parameters and radius</p>
        </div>
      </div>
      <div className="section-body">
        <div className="form-grid-3">
          <div className="form-group">
            <label>Radius of Travel</label>
            <input
              className="form-control"
              value={draft?.operations?.radius || ''}
              onChange={(e) => updateDraft('operations.radius', e.target.value)}
              placeholder="e.g. 500+ miles"
            />
          </div>
          <div className="form-group">
            <label>ELD Vendor</label>
            <input
              className="form-control"
              value={draft?.operations?.eldVendor || ''}
              onChange={(e) => updateDraft('operations.eldVendor', e.target.value)}
              placeholder="e.g. KeepTruckin"
            />
          </div>
          <div className="form-group">
            <label>Fleet Size</label>
            <input
              type="number"
              className="form-control"
              value={draft?.operations?.fleetSize || ''}
              onChange={(e) => updateDraft('operations.fleetSize', e.target.value)}
              placeholder="Total units"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
