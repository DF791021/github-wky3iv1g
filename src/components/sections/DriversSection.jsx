import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

function DriversSection() {
  const { draft, setDraft, updateDraft, options } = useApp();

  const addDriver = () => {
    const newDriver = {
      firstName: '', lastName: '', gender: '',
      licenseState: '', licenseNumber: '',
      dateOfBirth: '', dateOfHire: '',
      yearsExperience: '', monthsExperience: '0',
      eligibility: 'Covered',
      accidents_total: '0', violations_total: '0',
      suspensions_total: '0', major_violations_total: '0'
    };
    setDraft(prev => ({
      ...prev,
      drivers: [...(prev.drivers || []), newDriver]
    }));
  };

  const removeDriver = (index) => {
    setDraft(prev => ({
      ...prev,
      drivers: prev.drivers.filter((_, i) => i !== index)
    }));
  };

  return (
    <section className="section-card" id="section-drivers">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">8</div>
          <h2 className="section-title">Drivers + MVRNow</h2>
          <p className="section-description">
            Driver roster and MVR screening integration
          </p>
        </div>
        <button className="btn btn-primary" onClick={addDriver}>
          + Add Driver
        </button>
      </div>
      <div className="section-body">
        {draft?.drivers?.map((driver, index) => (
          <div key={index} className="array-card">
            <div className="array-card-header">
              <h3 className="array-card-title">Driver {index + 1}</h3>
              {draft.drivers.length > 1 && (
                <button
                  className="btn btn-danger btn-secondary"
                  onClick={() => removeDriver(index)}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="form-grid-4">
              <div className="form-group">
                <label>First Name</label>
                <input
                  className="form-control"
                  value={driver.firstName || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.firstName`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Last Name</label>
                <input
                  className="form-control"
                  value={driver.lastName || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.lastName`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select
                  className="form-control"
                  value={driver.gender || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.gender`, e.target.value)}
                >
                  <option value="">Select gender</option>
                  {options?.driverGenderOptions?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>License State</label>
                <input
                  className="form-control"
                  value={driver.licenseState || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.licenseState`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>License Number</label>
                <input
                  className="form-control"
                  value={driver.licenseNumber || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.licenseNumber`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Date of Birth</label>
                <input
                  type="date"
                  className="form-control"
                  value={driver.dateOfBirth || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.dateOfBirth`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Years Experience</label>
                <input
                  type="number"
                  className="form-control"
                  value={driver.yearsExperience || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.yearsExperience`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Eligibility</label>
                <select
                  className="form-control"
                  value={driver.eligibility || ''}
                  onChange={(e) => updateDraft(`drivers.${index}.eligibility`, e.target.value)}
                >
                  <option value="">Select eligibility</option>
                  {options?.driverEligibilityOptions?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="info-box">
              MVR ordering and advanced driver screening features coming soon
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default DriversSection;
