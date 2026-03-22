export const sampleCarrierLookup = {
  source: "sample",
  carrier: {
    dotNumber: "1981247",
    legalName: "J M T EXPRESS TRANSPORT LLC",
    dbaName: "J M T EXPRESS TRANSPORT LLC",
    ownerName: "JORGE W MEJIA",
    phone: "2012863063",
    email: "jorgemejiat@hotmail.com",
    mcNumber: "",
    usdotStatus: "ACTIVE",
    yearsInBusiness: "16",
    powerUnits: "1",
    trailerCount: "1",
    address: {
      street: "375 CHESTNUT AVE",
      city: "S HACKENSACK",
      state: "NJ",
      zip: "07606-1533",
      county: "BERGEN",
      country: "US"
    },
    mailingAddress: {
      street: "375 CHESTNUT AVE",
      city: "S HACKENSACK",
      state: "NJ",
      zip: "07606-1533",
      county: "BERGEN",
      country: "US"
    }
  }
};

export const sampleQuoteResponse = {
  status: "Quoted",
  submission_number: "238160111195",
  coverages: {
    al: {
      totalCost: 26007.96,
      limit: 1000000,
      premium: 23750,
      deductible: 0
    },
    apd: {
      totalCost: 7636.5,
      limit: 163603,
      premium: 6936.77,
      deductible: 2500
    },
    mtc: {
      totalCost: 3027.36,
      limit: 100000,
      premium: 2768,
      deductible: "2500"
    }
  },
  quote_pdf: "https://uat.coverwhale.dev/transportation/238160111195/0/download_quote_pdf",
  submission_messages: "Sample quote generated locally."
};

export const sampleIndicationResponse = {
  status: "Indicated",
  submission_number: "238160111195",
  coverages: {
    al: {
      totalCost: 25200,
      limit: 1000000,
      premium: 22950,
      deductible: 0
    },
    mtc: {
      totalCost: 2980,
      limit: 100000,
      premium: 2700,
      deductible: "2500"
    }
  },
  submission_messages: "Sample indication generated locally."
};

export const sampleSubmissionStatus = {
  status: "Quoted",
  submission_number: "238160111195",
  last_updated: "2026-03-12T18:00:00Z",
  submission_messages: "Sample submission status returned locally."
};

export const sampleBindResponse = {
  status: "bind requested",
  submission_number: "238160111195",
  submission_messages: "Sample bind request accepted locally."
};

export const sampleMvrNowMetadata = {
  source: "sample",
  agency: {
    agencyName: "GreenLite Insurance Agency .LLC",
    accountNumber: "113315",
    userCode: "113315"
  },
  employeeId: "12135",
  defaultDppaCode: "6",
  paSubAccountEmp: "",
  paSubAccountIns: "",
  stateOptions: [
    {
      id: "39",
      statePosition: "0",
      label: "NEW JERSEY",
      stateCode: "NJ",
      subType: "",
      serviceCharge: "33.50",
      stateFee: "33.50",
      stateFees: "33.50",
      fieldRequirements: {
        firstName: true,
        lastName: true,
        licenseNumber: true,
        dateOfBirth: true,
        gender: false
      },
      remarksHtml: "",
      remarksText: "",
      licenseFormat: "",
      processing: true,
      requireBoth: false,
      useUsdForApi: false,
      useUsd: false
    },
    {
      id: "53",
      statePosition: "1",
      label: "TEXAS",
      stateCode: "TX",
      subType: "",
      serviceCharge: "0.12",
      stateFee: "0.12",
      stateFees: "0.12",
      fieldRequirements: {
        firstName: false,
        lastName: false,
        licenseNumber: true,
        dateOfBirth: false,
        gender: false
      },
      remarksHtml: "",
      remarksText: "",
      licenseFormat: "",
      processing: false,
      requireBoth: false,
      useUsdForApi: false,
      useUsd: false
    },
    {
      id: "14",
      statePosition: "2",
      label: "FLORIDA",
      stateCode: "FL",
      subType: "3Y",
      serviceCharge: "8.02",
      stateFee: "8.02",
      stateFees: "8.02",
      fieldRequirements: {
        firstName: false,
        lastName: false,
        licenseNumber: true,
        dateOfBirth: false,
        gender: false
      },
      remarksHtml: "",
      remarksText: "",
      licenseFormat: "",
      processing: false,
      requireBoth: false,
      useUsdForApi: true,
      useUsd: true
    }
  ]
};

export const sampleMvrNowResponse = {
  status: "completed",
  request_id: "mvr-sample-001",
  report_url: "https://mvrnow.com/Content/Images/SAMPLE_MVR_REPORT.pdf",
  summary: {
    accidents: 0,
    violations: 1,
    suspensions: 0,
    majorViolations: 0
  },
  message: "Sample MVR response generated locally."
};
