import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

export const AppProvider = ({ children }) => {
  const [draft, setDraft] = useState(null);
  const [options, setOptions] = useState(null);
  const [services, setServices] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [persistence, setPersistence] = useState({ draftId: '', saving: false, saveMessage: '', recentDrafts: [], recentActivity: [], storage: null });
  const [mvrNow, setMvrNow] = useState({ metadata: null, loadingMetadata: false, metadataError: '', results: {}, orderingDriverIndex: null });
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [lastResponse, setLastResponse] = useState(null);
  const [previewDirty, setPreviewDirty] = useState(true);
  const [lookupComplete, setLookupComplete] = useState(false);

  const fetchDraft = useCallback(async () => {
    try {
      const response = await fetch('/api/draft');
      const data = await response.json();
      setDraft(data.draft);
      setServices(data.services);
      setPersistence(prev => ({ ...prev, draftId: data.draftId || '', recentDrafts: data.recentDrafts || [], recentActivity: data.recentActivity || [], storage: data.storage || null }));
      setSubmission(data.submission || null);
    } catch (error) {
      setErrors([error.message]);
    }
  }, []);

  const fetchOptions = useCallback(async () => {
    try {
      const response = await fetch('/api/options');
      const data = await response.json();
      setOptions(data);
    } catch (error) {
      setErrors([error.message]);
    }
  }, []);

  const saveDraft = useCallback(async () => {
    if (!draft) return;
    setPersistence(prev => ({ ...prev, saving: true }));
    try {
      const response = await fetch('/api/drafts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ draftId: persistence.draftId, draft, submission }) });
      const data = await response.json();
      setPersistence(prev => ({ ...prev, draftId: data.draftId, saving: false, saveMessage: `Saved ${data.summary.title}`, recentDrafts: data.recentDrafts, recentActivity: data.recentActivity }));
      setErrors([]);
    } catch (error) {
      setErrors([error.message]);
      setPersistence(prev => ({ ...prev, saving: false, saveMessage: 'Save failed' }));
    }
  }, [draft, persistence.draftId, submission]);

  const updateDraft = useCallback((path, value) => {
    setDraft(prev => {
      const pathParts = path.split('.').map(part => { const num = Number(part); return isNaN(num) ? part : num; });
      const newDraft = JSON.parse(JSON.stringify(prev));
      let current = newDraft;
      for (let i = 0; i < pathParts.length - 1; i++) { current = current[pathParts[i]]; }
      current[pathParts[pathParts.length - 1]] = value;
      return newDraft;
    });
    setPreviewDirty(true);
  }, []);

  useEffect(() => {
    fetchDraft();
    fetchOptions();
  }, [fetchDraft, fetchOptions]);

  const value = { draft, setDraft, options, services, submission, setSubmission, persistence, setPersistence, mvrNow, setMvrNow, errors, setErrors, loading, setLoading, preview, setPreview, lastResponse, setLastResponse, previewDirty, setPreviewDirty, saveDraft, updateDraft, lookupComplete, setLookupComplete };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
