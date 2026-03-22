import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

export default function BusinessSection() {
  const { draft, updateDraft } = useApp();

  return (
    <section className="section-card" id="section-business">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">2</div>
          <h2 className="section-title">Business Information</h2>
          <p className="section-description">Entity details and company profile</p>
        </div>
      </div>
      <div className="section-body">
        <div className="form-grid-3">
          <div className="form-group">
            <label>Legal Name</label>
            <input
              className="form-control"
              value={draft?.business?.legalName || ''}
              onChange={(e) => updateDraft('business.legalName', e.target.value)}
              placeholder="Full legal entity name"
            />
          </div>
          <div className="form-group">
            <label>DBA Name</label>
            <input
              className="form-control"
              value={draft?.business?.dbaName || ''}
              onChange={(e) => updateDraft('business.dbaName', e.target.value)}
              placeholder="Doing business as"
            />
          </div>
          <div className="form-group">
            <label>Entity Type</label>
            <input
              className="form-control"
              value={draft?.business?.entityType || ''}
              onChange={(e) => updateDraft('business.entityType', e.target.value)}
              placeholder="LLC, Corp, etc."
            />
          </div>
          <div className="form-group">
            <label>DOT Number</label>
            <input
              className="form-control"
              value={draft?.business?.dotNumber || draft?.lookup?.dotNumber || ''}
              readOnly
              style={{ background: 'var(--gray-50)', color: 'var(--gray-500)' }}
            />
          </div>
          <div className="form-group">
            <label>MC Number</label>
            <input
              className="form-control"
              value={draft?.business?.mcNumber || ''}
              onChange={(e) => updateDraft('business.mcNumber', e.target.value)}
              placeholder="MC-000000"
            />
          </div>
          <div className="form-group">
            <label>Years in Business</label>
            <input
              type="number"
              className="form-control"
              value={draft?.business?.yearsInBusiness || ''}
              onChange={(e) => updateDraft('business.yearsInBusiness', e.target.value)}
              placeholder="0"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
