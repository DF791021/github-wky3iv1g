import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

function AddressSection() {
  const { draft, updateDraft, setDraft } = useApp();

  const handleSameMailingChange = (checked) => {
    updateDraft('addresses.sameMailingAsGarage', checked);
    if (checked && draft?.addresses?.garage) {
      setDraft(prev => ({
        ...prev,
        addresses: {
          ...prev.addresses,
          mailing: { ...prev.addresses.garage }
        }
      }));
    }
  };

  const handleSameShippingChange = (checked) => {
    updateDraft('addresses.sameShippingAsGarage', checked);
    if (checked && draft?.addresses?.garage) {
      setDraft(prev => ({
        ...prev,
        addresses: {
          ...prev.addresses,
          shipping: { ...prev.addresses.garage }
        }
      }));
    }
  };

  return (
    <section className="section-card" id="section-address">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">3</div>
          <h2 className="section-title">Addresses</h2>
          <p className="section-description">
            Garage, mailing, and shipping addresses
          </p>
        </div>
      </div>
      <div className="section-body">
        <h3 className="subsection-title">Garage Address</h3>
        <div className="form-grid-3">
          <div className="form-group">
            <label>Street</label>
            <input
              className="form-control"
              value={draft?.addresses?.garage?.street || ''}
              onChange={(e) => updateDraft('addresses.garage.street', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>City</label>
            <input
              className="form-control"
              value={draft?.addresses?.garage?.city || ''}
              onChange={(e) => updateDraft('addresses.garage.city', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>State</label>
            <input
              className="form-control"
              value={draft?.addresses?.garage?.state || ''}
              onChange={(e) => updateDraft('addresses.garage.state', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>ZIP</label>
            <input
              className="form-control"
              value={draft?.addresses?.garage?.zip || ''}
              onChange={(e) => updateDraft('addresses.garage.zip', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>County</label>
            <input
              className="form-control"
              value={draft?.addresses?.garage?.county || ''}
              onChange={(e) => updateDraft('addresses.garage.county', e.target.value)}
            />
          </div>
        </div>

        <div className="divider" />

        <div className="form-grid-2">
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="sameMailingAsGarage"
              checked={draft?.addresses?.sameMailingAsGarage || false}
              onChange={(e) => handleSameMailingChange(e.target.checked)}
            />
            <label htmlFor="sameMailingAsGarage">Mailing address same as garage</label>
          </div>
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="sameShippingAsGarage"
              checked={draft?.addresses?.sameShippingAsGarage || false}
              onChange={(e) => handleSameShippingChange(e.target.checked)}
            />
            <label htmlFor="sameShippingAsGarage">Shipping address same as garage</label>
          </div>
        </div>

        {!draft?.addresses?.sameMailingAsGarage && (
          <>
            <div className="divider" />
            <h3 className="subsection-title">Mailing Address</h3>
            <div className="form-grid-3">
              <div className="form-group">
                <label>Street</label>
                <input
                  className="form-control"
                  value={draft?.addresses?.mailing?.street || ''}
                  onChange={(e) => updateDraft('addresses.mailing.street', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>City</label>
                <input
                  className="form-control"
                  value={draft?.addresses?.mailing?.city || ''}
                  onChange={(e) => updateDraft('addresses.mailing.city', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>State</label>
                <input
                  className="form-control"
                  value={draft?.addresses?.mailing?.state || ''}
                  onChange={(e) => updateDraft('addresses.mailing.state', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>ZIP</label>
                <input
                  className="form-control"
                  value={draft?.addresses?.mailing?.zip || ''}
                  onChange={(e) => updateDraft('addresses.mailing.zip', e.target.value)}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default AddressSection;
