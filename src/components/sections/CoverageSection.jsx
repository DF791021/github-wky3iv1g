import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

function CoverageSection() {
  const { draft, updateDraft } = useApp();

  return (
    <section className="section-card" id="section-coverage">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">4</div>
          <h2 className="section-title">Coverage Request</h2>
          <p className="section-description">
            Coverage limits and requested insurance lines
          </p>
        </div>
      </div>
      <div className="section-body">
        <div className="form-grid-4">
          <div className="form-group">
            <label>Effective Date</label>
            <input
              type="date"
              className="form-control"
              value={draft?.coverage?.effectiveDate || ''}
              onChange={(e) => updateDraft('coverage.effectiveDate', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Auto Liability Limit</label>
            <input
              type="number"
              className="form-control"
              value={draft?.limits?.limitAutoLiability || ''}
              onChange={(e) => updateDraft('limits.limitAutoLiability', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Motor Truck Cargo Limit</label>
            <input
              type="number"
              className="form-control"
              value={draft?.limits?.mtcLimit || ''}
              onChange={(e) => updateDraft('limits.mtcLimit', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Towing & Storage</label>
            <input
              type="number"
              className="form-control"
              value={draft?.limits?.limitTowingStorage || ''}
              onChange={(e) => updateDraft('limits.limitTowingStorage', e.target.value)}
            />
          </div>
        </div>

        <div className="divider" />
        <h3 className="subsection-title">Requested Coverage Lines</h3>

        <div className="form-grid-3">
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="requestAl"
              checked={draft?.coverage?.requestAl === 'Y'}
              onChange={(e) => updateDraft('coverage.requestAl', e.target.checked ? 'Y' : 'N')}
            />
            <label htmlFor="requestAl">Auto Liability (AL)</label>
          </div>
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="requestApd"
              checked={draft?.coverage?.requestApd === 'Y'}
              onChange={(e) => updateDraft('coverage.requestApd', e.target.checked ? 'Y' : 'N')}
            />
            <label htmlFor="requestApd">Physical Damage (APD)</label>
          </div>
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="requestMtc"
              checked={draft?.coverage?.requestMtc === 'Y'}
              onChange={(e) => updateDraft('coverage.requestMtc', e.target.checked ? 'Y' : 'N')}
            />
            <label htmlFor="requestMtc">Motor Truck Cargo (MTC)</label>
          </div>
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="requestTgl"
              checked={draft?.coverage?.requestTgl === 'Y'}
              onChange={(e) => updateDraft('coverage.requestTgl', e.target.checked ? 'Y' : 'N')}
            />
            <label htmlFor="requestTgl">General Liability (TGL)</label>
          </div>
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="requestNtl"
              checked={draft?.coverage?.requestNtl === 'Y'}
              onChange={(e) => updateDraft('coverage.requestNtl', e.target.checked ? 'Y' : 'N')}
            />
            <label htmlFor="requestNtl">Non-Trucking Liability (NTL)</label>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CoverageSection;
