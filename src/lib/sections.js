export const SECTIONS = [
  { id: 'lookup', label: 'FMCSA Prefill', shortLabel: 'Lookup', step: 1 },
  { id: 'business', label: 'Business Information', shortLabel: 'Business', step: 2 },
  { id: 'address', label: 'Address Details', shortLabel: 'Address', step: 3 },
  { id: 'coverage', label: 'Coverage & Limits', shortLabel: 'Coverage', step: 4 },
  { id: 'operations', label: 'Operations', shortLabel: 'Operations', step: 5 },
  { id: 'vehicles', label: 'Vehicles', shortLabel: 'Vehicles', step: 6 },
  { id: 'trailers', label: 'Trailers', shortLabel: 'Trailers', step: 7 },
  { id: 'drivers', label: 'Drivers', shortLabel: 'Drivers', step: 8 },
  { id: 'commodities', label: 'Commodities', shortLabel: 'Commodities', step: 9 },
  { id: 'loss', label: 'Loss History', shortLabel: 'Loss', step: 10 },
  { id: 'submit', label: 'Review + Submit', shortLabel: 'Submit', step: 11 },
];

export function scrollToSection(sectionId) {
  const el = document.getElementById(`section-${sectionId}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', `#${sectionId}`);
  }
}

export function getSectionById(id) {
  return SECTIONS.find(s => s.id === id);
}

export function getAdjacentSections(id) {
  const idx = SECTIONS.findIndex(s => s.id === id);
  return {
    prev: idx > 0 ? SECTIONS[idx - 1] : null,
    next: idx < SECTIONS.length - 1 ? SECTIONS[idx + 1] : null,
  };
}
