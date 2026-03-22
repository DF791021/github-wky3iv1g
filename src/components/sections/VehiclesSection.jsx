import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

function VehiclesSection() {
  const { draft, setDraft, updateDraft, options } = useApp();

  const addVehicle = () => {
    const newVehicle = {
      vin: '', year: '', make: '', model: '', value: '',
      classKey: '8', bodyTypeKey: 'tractor',
      includeAPDTowing: 'N', ownershipType: 'Owned',
      leasedToOwnerOperator: 'N', radiusKey: '500+',
      garagedAtAddress: 'Y', deductible: '1000',
      deductibleCollision: '1000'
    };
    setDraft(prev => ({
      ...prev,
      vehicles: [...(prev.vehicles || []), newVehicle]
    }));
  };

  const removeVehicle = (index) => {
    setDraft(prev => ({
      ...prev,
      vehicles: prev.vehicles.filter((_, i) => i !== index)
    }));
  };

  return (
    <section className="section-card" id="section-vehicles">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">6</div>
          <h2 className="section-title">Vehicles</h2>
          <p className="section-description">
            Power units and physical damage coverage details
          </p>
        </div>
        <button className="btn btn-primary" onClick={addVehicle}>
          + Add Vehicle
        </button>
      </div>
      <div className="section-body">
        {draft?.vehicles?.map((vehicle, index) => (
          <div key={index} className="array-card">
            <div className="array-card-header">
              <h3 className="array-card-title">Vehicle {index + 1}</h3>
              {draft.vehicles.length > 1 && (
                <button
                  className="btn btn-danger btn-secondary"
                  onClick={() => removeVehicle(index)}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="form-grid-4">
              <div className="form-group">
                <label>VIN</label>
                <input
                  className="form-control"
                  value={vehicle.vin || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.vin`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Year</label>
                <input
                  type="number"
                  className="form-control"
                  value={vehicle.year || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.year`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Make</label>
                <input
                  className="form-control"
                  value={vehicle.make || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.make`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Model</label>
                <input
                  className="form-control"
                  value={vehicle.model || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.model`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Stated Value</label>
                <input
                  type="number"
                  className="form-control"
                  value={vehicle.value || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.value`, e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Class</label>
                <select
                  className="form-control"
                  value={vehicle.classKey || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.classKey`, e.target.value)}
                >
                  <option value="">Select class</option>
                  {options?.vehicleClasses?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Body Type</label>
                <select
                  className="form-control"
                  value={vehicle.bodyTypeKey || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.bodyTypeKey`, e.target.value)}
                >
                  <option value="">Select type</option>
                  {options?.vehicleBodyTypes?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Ownership Type</label>
                <select
                  className="form-control"
                  value={vehicle.ownershipType || ''}
                  onChange={(e) => updateDraft(`vehicles.${index}.ownershipType`, e.target.value)}
                >
                  <option value="">Select type</option>
                  {options?.vehicleOwnershipTypes?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default VehiclesSection;
