import { useApp } from '../../context/AppContext';
import './SectionStyles.css';

function CommoditiesSection() {
  const { draft, setDraft, updateDraft } = useApp();

  const addCommodity = () => {
    const newCommodity = {
      commodityKey: 'general_merchandise',
      commodityPercentage: '100'
    };
    setDraft(prev => ({
      ...prev,
      commodities: [...(prev.commodities || []), newCommodity]
    }));
  };

  const removeCommodity = (index) => {
    setDraft(prev => ({
      ...prev,
      commodities: prev.commodities.filter((_, i) => i !== index)
    }));
  };

  const addTerminal = () => {
    const newTerminal = {
      terminalStreet: '', terminalCity: '',
      terminalState: '', terminalZip: '', terminalCounty: ''
    };
    setDraft(prev => ({
      ...prev,
      terminals: [...(prev.terminals || []), newTerminal]
    }));
  };

  const removeTerminal = (index) => {
    setDraft(prev => ({
      ...prev,
      terminals: prev.terminals.filter((_, i) => i !== index)
    }));
  };

  const totalPercentage = draft?.commodities?.reduce((sum, c) => {
    return sum + (Number(c.commodityPercentage) || 0);
  }, 0) || 0;

  return (
    <section className="section-card" id="section-commodities">
      <div className="section-header">
        <div className="section-header-content">
          <div className="section-number">9</div>
          <h2 className="section-title">Commodities + Terminals</h2>
          <p className="section-description">
            Cargo types and operating locations
          </p>
        </div>
        <div className="section-actions">
          <button className="btn btn-secondary" onClick={addCommodity}>
            + Add Commodity
          </button>
          <button className="btn btn-secondary" onClick={addTerminal}>
            + Add Terminal
          </button>
        </div>
      </div>
      <div className="section-body">
        <h3 className="subsection-title">Commodities</h3>
        {totalPercentage !== 100 && draft?.commodities?.length > 0 && (
          <div className="warning-box">
            Total percentage is {totalPercentage}%. Must equal 100% for submission.
          </div>
        )}

        {draft?.commodities?.map((commodity, index) => (
          <div key={index} className="array-card">
            <div className="array-card-header">
              <h3 className="array-card-title">Commodity {index + 1}</h3>
              {draft.commodities.length > 1 && (
                <button
                  className="btn btn-danger btn-secondary"
                  onClick={() => removeCommodity(index)}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label>Commodity Type</label>
                <input
                  className="form-control"
                  value={commodity.commodityKey || ''}
                  onChange={(e) => updateDraft(`commodities.${index}.commodityKey`, e.target.value)}
                  placeholder="general_merchandise"
                />
              </div>
              <div className="form-group">
                <label>Percentage</label>
                <input
                  type="number"
                  className="form-control"
                  value={commodity.commodityPercentage || ''}
                  onChange={(e) => updateDraft(`commodities.${index}.commodityPercentage`, e.target.value)}
                  min="0"
                  max="100"
                />
              </div>
            </div>
          </div>
        ))}

        {draft?.terminals?.length > 0 && (
          <>
            <div className="divider" />
            <h3 className="subsection-title">Terminals</h3>
            {draft.terminals.map((terminal, index) => (
              <div key={index} className="array-card">
                <div className="array-card-header">
                  <h3 className="array-card-title">Terminal {index + 1}</h3>
                  {draft.terminals.length > 1 && (
                    <button
                      className="btn btn-danger btn-secondary"
                      onClick={() => removeTerminal(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="form-grid-4">
                  <div className="form-group">
                    <label>Street</label>
                    <input
                      className="form-control"
                      value={terminal.terminalStreet || ''}
                      onChange={(e) => updateDraft(`terminals.${index}.terminalStreet`, e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>City</label>
                    <input
                      className="form-control"
                      value={terminal.terminalCity || ''}
                      onChange={(e) => updateDraft(`terminals.${index}.terminalCity`, e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input
                      className="form-control"
                      value={terminal.terminalState || ''}
                      onChange={(e) => updateDraft(`terminals.${index}.terminalState`, e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>ZIP</label>
                    <input
                      className="form-control"
                      value={terminal.terminalZip || ''}
                      onChange={(e) => updateDraft(`terminals.${index}.terminalZip`, e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}

export default CommoditiesSection;
