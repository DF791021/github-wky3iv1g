function sumCommodityPercentages(commodities = []) {
  return commodities.reduce((total, commodity) => total + Number(commodity?.commodityPercentage || 0), 0);
}

export function validateIntakeDraft(draft) {
  const errors = [];
  if (!draft || typeof draft !== "object") {
    return ["Draft payload is required."];
  }

  const lookup = draft.lookup || {};
  const business = draft.business || {};
  const coverage = draft.coverage || {};
  const radius = draft.radius || {};
  const addresses = draft.addresses || {};
  const garageAddress = addresses.garage || {};
  const vehicles = Array.isArray(draft.vehicles) ? draft.vehicles : [];
  const drivers = Array.isArray(draft.drivers) ? draft.drivers : [];
  const commodities = Array.isArray(draft.commodities) ? draft.commodities : [];

  if (!lookup.dotNumber) {
    errors.push("DOT number is required before you request a quote.");
  }

  if (!business.legalName) {
    errors.push("Legal business name is required.");
  }

  if (!coverage.effectiveDate) {
    errors.push("Effective date is required.");
  }

  if (!radius.annualMileage || Number(radius.annualMileage) <= 0) {
    errors.push("Annual mileage is required.");
  }

  const requestedCoverageValues = [
    coverage.requestAl,
    coverage.requestApd,
    coverage.requestMtc,
    coverage.requestTgl,
    coverage.requestNtl
  ];

  if (!requestedCoverageValues.some((value) => value === "Y")) {
    errors.push("At least one coverage must be requested.");
  }

  if (!garageAddress.street || !garageAddress.city || !garageAddress.state || !garageAddress.zip) {
    errors.push("Garage address must include street, city, state, and ZIP.");
  }

  if (!vehicles.length) {
    errors.push("At least one vehicle is required.");
  }

  const normalizedVins = vehicles
    .map((vehicle) => String(vehicle?.vin || "").trim().toUpperCase())
    .filter(Boolean);
  if (new Set(normalizedVins).size !== normalizedVins.length) {
    errors.push("Vehicle VINs must be unique.");
  }

  vehicles.forEach((vehicle, index) => {
    if (!vehicle?.vin || !vehicle?.year || !vehicle?.make || !vehicle?.model || !vehicle?.classKey || !vehicle?.bodyTypeKey) {
      errors.push(`Vehicle ${index + 1} is missing one or more required fields.`);
    }
  });

  if (!drivers.length) {
    errors.push("At least one driver is required.");
  }

  drivers.forEach((driver, index) => {
    if (
      !driver?.firstName ||
      !driver?.lastName ||
      !driver?.licenseState ||
      !driver?.licenseNumber ||
      !driver?.dateOfBirth ||
      !driver?.dateOfHire
    ) {
      errors.push(`Driver ${index + 1} is missing one or more required fields.`);
    }
  });

  if (!commodities.length) {
    errors.push("At least one commodity is required.");
  } else if (sumCommodityPercentages(commodities) !== 100) {
    errors.push("Commodity percentages must total 100.");
  }

  return errors;
}
