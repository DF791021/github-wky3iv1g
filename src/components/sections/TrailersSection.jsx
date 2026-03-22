import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

export default function TrailersSection() {
  const { draft, setDraft, updateDraft } = useApp();

  const addTrailer = () => {
    const newTrailer = {
      vin: '', year: '', make: '', model: '', value: '',
      trailerType: ''
    };
    setDraft(prev => ({
      ...prev,
      trailers: [...(prev.trailers || []), newTrailer]
    }));
  };

  const removeTrailer = (index) => {
    setDraft(prev => ({
      ...prev,
      trailers: prev.trailers.filter((_, i) => i !== index)
    }));
  };

  return (
    <section className="section-card" id="section-trailers">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">7</div>
          <h2 className="section-title">Trailers</h2>
          <p className="section-description">Trailer roster and equipment details</p>
        </div>
        <button className="btn btn-primary" onClick={addTrailer}>
          + Add Trailer
        </button>
      </div>
      <div className="section-body">
        {(!draft?.trailers || draft.trailers.length === 0) && (
          <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', textAlign: 'center', padding: '16px 0' }}>
            No trailers added yet. Click "Add Trailer" to add one.
          </p>
        )}
        {draft?.trailers?.map((trailer, index) => (
          <div key={index} className="array-card">
            <div className="array-card-header">
              <h3 className="array-card-title">Trailer {index + 1}</h3>
              <button
                className="btn btn-danger btn-secondary"
                onClick={() => removeTrailer(index)}
              >
                Remove
              </button>
            </div>
            <div className="form-grid-4">
              <div className="form-group">
                <label>VIN</label>
                <input
                  className="form-control"
                  value={trailer.vin || ''}
                  onChange={(e) => updateDraft(`trailers.${index}.vin`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Year</label>
                <input
                  type="number"
                  className="form-control"
                  value={trailer.year || ''}
                  onChange={(e) => updateDraft(`trailers.${index}.year`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Make</label>
                <input
                  className="form-control"
                  value={trailer.make || ''}
                  onChange={(e) => updateDraft(`trailers.${index}.make`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Value</label>
                <input
                  type="number"
                  className="form-control"
                  value={trailer.value || ''}
                  onChange={(e) => updateDraft(`trailers.${index}.value`, e.target.value)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
