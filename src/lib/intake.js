function blankAddress() {
  return {
    street: "",
    city: "",
    state: "",
    zip: "",
    county: "",
    country: "US"
  };
}

function blankVehicle() {
  return {
    vin: "",
    year: "",
    make: "",
    model: "",
    value: "",
    classKey: "8",
    bodyTypeKey: "tractor",
    includeAPDTowing: "N",
    ownershipType: "Owned",
    leasedToOwnerOperator: "N",
    radiusKey: "500+",
    garagedAtAddress: "Y",
    deductible: "1000",
    deductibleCollision: "1000",
    deductibleType: "",
    customDeductible: "",
    lossPayee: ""
  };
}

function blankTrailer() {
  return {
    vin: "",
    year: "",
    make: "",
    model: "",
    value: "",
    bodyTypeKey: "utility_trailer",
    deductibleType: "",
    customDeductible: "",
    lossPayee: ""
  };
}

function blankDriver() {
  return {
    firstName: "",
    lastName: "",
    gender: "",
    licenseState: "",
    licenseNumber: "",
    dateOfBirth: "",
    dateOfHire: "",
    yearsExperience: "",
    monthsExperience: "0",
    eligibility: "Covered",
    accidents_total: "0",
    violations_total: "0",
    suspensions_total: "0",
    major_violations_total: "0",
    mvrNow: {
      stateOptionId: "",
      dppaCode: "6",
      releaseFormOnFile: false,
      requestorCode: "",
      reference: "",
      ssn: "",
      recordType: ""
    }
  };
}

function blankCommodity() {
  return {
    commodityKey: "general_merchandise",
    commodityPercentage: "100"
  };
}

function blankTerminal() {
  return {
    terminalStreet: "",
    terminalCity: "",
    terminalState: "",
    terminalZip: "",
    terminalCounty: ""
  };
}

function blankLoss() {
  return {
    lossConfirmed: "Y",
    lossAlCount: "0",
    lossAlPaid: "0",
    lossApdCount: "0",
    lossApdPaid: "0",
    lossMtcCount: "0",
    lossMtcPaid: "0",
    lossTglCount: "0",
    lossTglPaid: "0",
    lossNtlCount: "0",
    lossNtlPaid: "0"
  };
}

function blankAdditionalInsured() {
  return {
    Name: "",
    Street: "",
    City: "",
    State: "",
    Zip: ""
  };
}

function clone(value) {
  return structuredClone(value);
}

function formatDateForCoverWhale(value) {
  if (!value) {
    return "";
  }

  if (value.includes("/")) {
    return value;
  }

  const [year, month, day] = value.split("-");
  if (!year || !month || !day) {
    return value;
  }

  return `${month}/${day}/${year}`;
}

function sumMoneyLike(items) {
  return items.reduce((total, item) => total + Number(item.value || 0), 0);
}

function compact(value) {
  if (Array.isArray(value)) {
    return value.map(compact).filter((item) => item !== undefined);
  }

  if (value && typeof value === "object") {
    const next = {};

    for (const [key, current] of Object.entries(value)) {
      const compacted = compact(current);
      if (compacted !== undefined) {
        next[key] = compacted;
      }
    }

    return Object.keys(next).length > 0 ? next : undefined;
  }

  if (value === "" || value == null) {
    return undefined;
  }

  return value;
}

export function createEmptyDraft() {
  const garageAddress = blankAddress();
  return {
    lookup: {
      dotNumber: ""
    },
    business: {
      legalName: "",
      entityType: "",
      dbaName: "",
      ownerName: "",
      email: "",
      yearsInBusiness: "",
      monthsInBusiness: "0",
      contactFirstName: "",
      contactLastName: "",
      contactPhone: "",
      contactEmail: ""
    },
    additionalInsureds: [],
    addresses: {
      garage: garageAddress,
      mailing: clone(garageAddress),
      shipping: clone(garageAddress),
      sameMailingAsGarage: true,
      sameShippingAsGarage: true
    },
    coverage: {
      requestAl: "Y",
      optAlPip: "N",
      optAlUm: "N",
      requestApd: "Y",
      requestMtc: "Y",
      requestTgl: "N",
      requestNtl: "N",
      effectiveDate: ""
    },
    limits: {
      trailerInterchange: "N",
      trailerInterchangeLimit: "0",
      limitTowingStorage: "7500",
      nbrOfTrucks: "1",
      valueOfTrucks: "",
      nbrOfTrailers: "0",
      valueOfTrailers: "0",
      mtcLimit: "100000",
      limitAutoLiability: "1000000",
      insuredWaiverSubrogation: "N",
      primaryNoncontributoryTGL: "N",
      primaryNoncontributoryAL: "N"
    },
    operations: {
      opsLocal: "N",
      opsIntermediate: "N",
      opsLongHaul: "Y",
      opsInterstate: "Y",
      opsIntermodalPort: "N",
      opsDumpTruckOther: "N",
      opsDumpTruckSandGravel: "N",
      opsEndDumper: "N",
      opsLogging: "N",
      opsRefrigirated: "N",
      opsHotShot: "N",
      opsOversizedOvernight: "N",
      opsAutomobileHauler: "N",
      opsHouseholdGoods: "N",
      opsTanker: "N",
      ineligibleOperations: "N",
      filingsAlFederal: "N",
      filingsAlState: "N",
      priorInsuranceCancelledNonrenewed: "N",
      bankruptcies: "N",
      personalUseOfVehicle: "N",
      UIIAintermodal: "N",
      eldVendorName: "Not Sure",
      dataSharingOption: "eld_only",
      driverTrainingProgram: "N",
      mvrProgram: "N",
      safetyProgram: "N",
      lossControlProgram: "N"
    },
    radius: {
      stateOperations: "interstate",
      annualMileage: "",
      radius0_50: "0",
      radius51_200: "0",
      radius201_500: "0",
      radius501: "100"
    },
    commoditiesRefrigeration: "N",
    vehicles: [blankVehicle()],
    trailers: [],
    drivers: [blankDriver()],
    commodities: [blankCommodity()],
    terminals: [blankTerminal()],
    losses: [blankLoss(), blankLoss(), blankLoss()]
  };
}

function mergeAddress(currentAddress, carrierAddress) {
  return {
    street: currentAddress.street || carrierAddress.street || "",
    city: currentAddress.city || carrierAddress.city || "",
    state: currentAddress.state || carrierAddress.state || "",
    zip: currentAddress.zip || carrierAddress.zip || "",
    county: currentAddress.county || carrierAddress.county || "",
    country: currentAddress.country || carrierAddress.country || "US"
  };
}

function addressesDiffer(left, right) {
  return ["street", "city", "state", "zip", "county", "country"].some(
    (field) => String(left?.[field] || "").trim() !== String(right?.[field] || "").trim()
  );
}

function inferEntityType(legalName) {
  const name = String(legalName || "").toLowerCase();
  if (!name) {
    return "";
  }

  if (/\bllc\b/.test(name)) {
    return "llc";
  }

  if (/\bcorp(?:oration)?\b|\binc\b/.test(name)) {
    return "corporation";
  }

  if (/\bjoint venture\b/.test(name)) {
    return "joint_venture";
  }

  if (/\blp\b|\blimited partnership\b|\bpartnership\b/.test(name)) {
    return "partnership";
  }

  return "";
}

export function hydrateDraftFromCarrier(currentDraft, carrierLookup) {
  const draft = clone(currentDraft);
  const carrierAddress = carrierLookup.address || {};
  const carrierMailingAddress = carrierLookup.mailingAddress || carrierAddress;

  draft.lookup.dotNumber = carrierLookup.dotNumber || draft.lookup.dotNumber;
  draft.business.legalName = draft.business.legalName || carrierLookup.legalName || "";
  draft.business.entityType = draft.business.entityType || inferEntityType(draft.business.legalName);
  draft.business.dbaName = draft.business.dbaName || carrierLookup.dbaName || carrierLookup.legalName || "";
  draft.business.ownerName = draft.business.ownerName || carrierLookup.ownerName || "";
  draft.business.email = draft.business.email || carrierLookup.email || "";
  draft.business.contactPhone = draft.business.contactPhone || carrierLookup.phone || "";
  draft.business.contactEmail = draft.business.contactEmail || carrierLookup.email || "";
  draft.business.yearsInBusiness = draft.business.yearsInBusiness || carrierLookup.yearsInBusiness || "";

  if ((!draft.limits.nbrOfTrucks || draft.limits.nbrOfTrucks === "1") && carrierLookup.powerUnits) {
    draft.limits.nbrOfTrucks = carrierLookup.powerUnits;
  }

  if ((!draft.limits.nbrOfTrailers || draft.limits.nbrOfTrailers === "0") && carrierLookup.trailerCount) {
    draft.limits.nbrOfTrailers = carrierLookup.trailerCount;
  }

  draft.addresses.garage = mergeAddress(draft.addresses.garage, carrierAddress);
  if (carrierLookup.mailingAddress && addressesDiffer(carrierMailingAddress, carrierAddress)) {
    draft.addresses.sameMailingAsGarage = false;
  }

  draft.addresses.mailing = draft.addresses.sameMailingAsGarage
    ? clone(draft.addresses.garage)
    : mergeAddress(draft.addresses.mailing, carrierMailingAddress);
  draft.addresses.shipping = draft.addresses.sameShippingAsGarage
    ? clone(draft.addresses.garage)
    : mergeAddress(draft.addresses.shipping, carrierAddress);

  if (draft.terminals[0]) {
    draft.terminals[0] = {
      terminalStreet: draft.terminals[0].terminalStreet || draft.addresses.garage.street,
      terminalCity: draft.terminals[0].terminalCity || draft.addresses.garage.city,
      terminalState: draft.terminals[0].terminalState || draft.addresses.garage.state,
      terminalZip: draft.terminals[0].terminalZip || draft.addresses.garage.zip,
      terminalCounty: draft.terminals[0].terminalCounty || draft.addresses.garage.county
    };
  }

  return draft;
}

function createInsuredInformation(draft) {
  return {
    dotNumber: draft.lookup.dotNumber,
    email: draft.business.email,
    entityType: draft.business.entityType,
    legalName: draft.business.legalName,
    dbaName: draft.business.dbaName,
    ownerName: draft.business.ownerName,
    yearsInBusiness: draft.business.yearsInBusiness,
    monthsInBusiness: draft.business.monthsInBusiness,
    insuranceContactFirstName: draft.business.contactFirstName,
    insuranceContactLastName: draft.business.contactLastName,
    insuranceContactPhone: draft.business.contactPhone,
    insuranceContactEmail: draft.business.contactEmail
  };
}

function createAdditionalInsuredPayload(additionalInsured) {
  return compact({
    Name: additionalInsured.Name,
    Street: additionalInsured.Street,
    City: additionalInsured.City,
    State: additionalInsured.State,
    Zip: additionalInsured.Zip
  });
}

function createAddressPayload(address, prefix) {
  return {
    [`${prefix}Street`]: address.street,
    [`${prefix}City`]: address.city,
    [`${prefix}State`]: address.state,
    [`${prefix}Zip`]: address.zip,
    [`${prefix}County`]: address.county,
    [`${prefix}Country`]: address.country || "US"
  };
}

function createVehiclePayload(vehicle) {
  return compact({
    vin: vehicle.vin,
    year: vehicle.year,
    make: vehicle.make,
    model: vehicle.model,
    value: vehicle.value,
    classKey: vehicle.classKey,
    bodyTypeKey: vehicle.bodyTypeKey,
    includeAPDTowing: vehicle.includeAPDTowing,
    ownershipType: vehicle.ownershipType,
    leasedToOwnerOperator: vehicle.leasedToOwnerOperator,
    radiusKey: vehicle.radiusKey,
    garagedAtAddress: vehicle.garagedAtAddress,
    deductible: vehicle.deductible,
    deductibleCollision: vehicle.deductibleCollision,
    deductibleType: vehicle.deductibleType,
    customDeductible: vehicle.customDeductible,
    lossPayee: vehicle.lossPayee
  });
}

function createTrailerPayload(trailer) {
  return compact({
    vin: trailer.vin,
    year: trailer.year,
    make: trailer.make,
    model: trailer.model,
    value: trailer.value,
    bodyTypeKey: trailer.bodyTypeKey,
    deductibleType: trailer.deductibleType,
    customDeductible: trailer.customDeductible,
    lossPayee: trailer.lossPayee
  });
}

function createDriverPayload(driver) {
  return compact({
    firstName: driver.firstName,
    lastName: driver.lastName,
    licenseState: driver.licenseState,
    licenseNumber: driver.licenseNumber,
    dateOfBirth: formatDateForCoverWhale(driver.dateOfBirth),
    dateOfHire: formatDateForCoverWhale(driver.dateOfHire),
    yearsExperience: driver.yearsExperience,
    monthsExperience: driver.monthsExperience,
    eligibility: driver.eligibility,
    accidents_total: driver.accidents_total,
    violations_total: driver.violations_total,
    suspensions_total: driver.suspensions_total,
    major_violations_total: driver.major_violations_total
  });
}

function createLossesPayload(losses) {
  const payload = {};
  losses.forEach((loss, index) => {
    payload[String(index + 1)] = compact(loss);
  });
  return payload;
}

export function buildQuotePayload(draft, agency) {
  const garage = draft.addresses.garage;
  const mailing = draft.addresses.sameMailingAsGarage ? garage : draft.addresses.mailing;
  const shipping = draft.addresses.sameShippingAsGarage ? garage : draft.addresses.shipping;
  const vehicles = draft.vehicles.map(createVehiclePayload).filter(Boolean);
  const trailers = draft.trailers.map(createTrailerPayload).filter(Boolean);
  const additionalInsured = draft.additionalInsureds.map(createAdditionalInsuredPayload).filter(Boolean);

  return compact({
    coverage: {
      requestAl: draft.coverage.requestAl,
      optAlPip: draft.coverage.optAlPip,
      optAlUm: draft.coverage.optAlUm,
      requestApd: draft.coverage.requestApd,
      requestMtc: draft.coverage.requestMtc,
      requestTgl: draft.coverage.requestTgl,
      requestNtl: draft.coverage.requestNtl,
      effectiveDate: formatDateForCoverWhale(draft.coverage.effectiveDate)
    },
    insuredInformation: createInsuredInformation(draft),
    limits: {
      trailerInterchange: draft.limits.trailerInterchange,
      trailerInterchangeLimit: draft.limits.trailerInterchangeLimit,
      limitTowingStorage: draft.limits.limitTowingStorage,
      nbrOfTrucks: draft.limits.nbrOfTrucks || String(vehicles.length),
      valueOfTrucks: draft.limits.valueOfTrucks || String(sumMoneyLike(draft.vehicles)),
      nbrOfTrailers: draft.limits.nbrOfTrailers || String(trailers.length),
      valueOfTrailers: draft.limits.valueOfTrailers || String(sumMoneyLike(draft.trailers)),
      mtcLimit: draft.limits.mtcLimit,
      limitAutoLiability: draft.limits.limitAutoLiability,
      insuredWaiverSubrogation: draft.limits.insuredWaiverSubrogation,
      primaryNoncontributoryTGL: draft.limits.primaryNoncontributoryTGL,
      primaryNoncontributoryAL: draft.limits.primaryNoncontributoryAL
    },
    operations: draft.operations,
    garageAddress: createAddressPayload(garage, "garage"),
    mailingAddress: createAddressPayload(mailing, "mailing"),
    shippingAddress: createAddressPayload(shipping, "shipping"),
    radius: draft.radius,
    commoditiesRefrigeration: draft.commoditiesRefrigeration,
    commodities: draft.commodities.map((item) =>
      compact({
        commodityKey: item.commodityKey,
        commodityPercentage: item.commodityPercentage
      })
    ),
    terminals: draft.terminals.map((terminal) =>
      compact({
        terminalStreet: terminal.terminalStreet,
        terminalCity: terminal.terminalCity,
        terminalState: terminal.terminalState,
        terminalZip: terminal.terminalZip,
        terminalCounty: terminal.terminalCounty
      })
    ),
    vehicles,
    trailers,
    drivers: draft.drivers.map(createDriverPayload),
    losses: createLossesPayload(draft.losses),
    retailAgent: agency,
    additionalInsured: additionalInsured.length ? additionalInsured : undefined
  });
}

export function buildBindPayload(draft, agency = {}) {
  const shipping = draft.addresses.sameShippingAsGarage ? draft.addresses.garage : draft.addresses.shipping;

  return compact({
    coverage: {
      includeAL: draft.coverage.requestAl,
      brokerFeeAL: 0,
      includeAPD: draft.coverage.requestApd,
      brokerFeeAPD: 0,
      includeMTC: draft.coverage.requestMtc,
      brokerFeeMTC: 0,
      includeTGL: draft.coverage.requestTgl,
      brokerFeeTGL: 0,
      includeNTL: draft.coverage.requestNtl,
      brokerFeeNTL: 0,
      electTRIA: "Y",
      optInCWFinancing: "Y",
      effectiveDate: formatDateForCoverWhale(draft.coverage.effectiveDate)
    },
    shippingAddress: {
      dashcam_shipping_address: "insured",
      street: shipping.street,
      city: shipping.city,
      state: shipping.state,
      zip: shipping.zip,
      county: shipping.county,
      country: shipping.country || "US"
    },
    bindingMethod: {
      insuredFullName: `${draft.business.contactFirstName} ${draft.business.contactLastName}`.trim(),
      retailAgentEmail: agency.Email || draft.business.contactEmail || "",
      insuredEmail: draft.business.email,
      electronicSignature: "Y",
      signFirst: "agent"
    }
  });
}
