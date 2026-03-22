const MVRNOW_PUBLIC_BASE_URL = "https://mvrnow.com";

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

    return Object.keys(next).length ? next : undefined;
  }

  if (value === "" || value == null) {
    return undefined;
  }

  return value;
}

function getByPath(object, path) {
  return String(path)
    .split(".")
    .reduce((current, segment) => current?.[segment], object);
}

function firstDefined(object, paths) {
  for (const path of paths) {
    const value = getByPath(object, path);
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return undefined;
}

function safeJsonParse(value, fallback) {
  if (value == null || value === "") {
    return fallback;
  }

  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function stripHtml(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildUrl(baseUrl, path) {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

function formatDateForMvrNow(value) {
  if (!value) {
    return "";
  }

  if (String(value).includes("/")) {
    return String(value);
  }

  const [year, month, day] = String(value).split("-");
  if (!year || !month || !day) {
    return String(value);
  }

  return `${month}/${day}/${year}`;
}

function normalizeCount(value) {
  if (value == null || value === "") {
    return undefined;
  }

  const normalized = Number(value);
  return Number.isFinite(normalized) ? String(normalized) : undefined;
}

function dedupeForms(forms) {
  const seen = new Set();
  return forms.filter((form) => {
    const key = `${form.label}|${form.href}`;
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function normalizeFee(value) {
  if (value == null || value === "") {
    return "";
  }

  const normalized = Number(value);
  return Number.isFinite(normalized) ? normalized.toFixed(2) : String(value);
}

function isBlank(value) {
  return value == null || String(value).trim() === "";
}

function buildRequirementFlags(option) {
  return {
    firstName: Boolean(option?.FirstName),
    lastName: Boolean(option?.LastName),
    licenseNumber: Boolean(option?.LicenseNo),
    dateOfBirth: Boolean(option?.DOB),
    gender: Boolean(option?.Gender)
  };
}

function buildAllowedFeeMap(stateInfoEntries) {
  const feeMap = new Map();
  for (const entry of stateInfoEntries || []) {
    if (entry?.Id == null) {
      continue;
    }

    feeMap.set(String(entry.Id), normalizeFee(entry.Statefees));
  }

  return feeMap;
}

function resolveReportUrl(value, baseUrl = MVRNOW_PUBLIC_BASE_URL) {
  const raw = String(value || "").trim();
  if (!raw) {
    return "";
  }

  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }

  if (raw.startsWith("/")) {
    return buildUrl(baseUrl, raw);
  }

  if (/^[A-Za-z0-9/_-]+\.(pdf|html)$/i.test(raw)) {
    return buildUrl(baseUrl, raw);
  }

  return "";
}

export const mvrNowStateRequirements = {
  default: {
    note:
      "Keep a signed employee release form on file for each ordered report. MVRNow says that release form is not required to submit an order, and it is not required for DPPA code 6.",
    requestorCodeRequired: false,
    forms: [
      {
        label: "Employee Release Form",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/ReleaseForm.pdf`
      }
    ]
  },
  CA: {
    note: "California requires a DMV requestor code before ordering motor vehicle records.",
    requestorCodeRequired: true,
    forms: [
      {
        label: "CA Commercial Requestor Acct Application",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/inf1133.pdf`
      }
    ]
  },
  NH: {
    note: "New Hampshire has a state-specific certification form on the MVRNow state-forms page.",
    requestorCodeRequired: false,
    forms: [
      {
        label: "New Hampshire Motor Vehicle Records User Certification",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/NEW%20HAMPSHIRE%20MOTOR%20VEHICLE%20RECORDS%20USER%20CERTIFICATION.pdf`
      }
    ]
  },
  PA: {
    note: "Pennsylvania uses state-specific subaccount affidavits in addition to the DL-503 form.",
    requestorCodeRequired: false,
    forms: [
      {
        label: "DL-503 Form",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/DL-503.pdf`
      },
      {
        label: "PA Subaccount Insurance Affidavit DL-9106",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/PA%20SUBACCOUNT%20INSURANCE%20AFFIDAVIT%20DL-9106%20(5-22)%20Fill-In.pdf`
      },
      {
        label: "PA Subaccount Employment Affidavit Instructions DL-9105",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/PA%20SUBACCOUNT%20EMPLOYMENT%20AFFIDAVIT%20INSTRUCTIONS%20DL-9105%20(5-22).pdf`
      },
      {
        label: "PA Subaccount Employment Affidavit DL-9105",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/PA%20SUBACCOUNT%20EMPLOYMENT%20AFFIDAVIT%20DL-9105%20(5-22)%20Fill-In.pdf`
      }
    ]
  },
  WA: {
    note: "Washington has a state-specific driving record release form on the MVRNow state-forms page.",
    requestorCodeRequired: false,
    forms: [
      {
        label: "Washington Driving Record Release",
        href: `${MVRNOW_PUBLIC_BASE_URL}/StateForms/Washington_DrivingRecordRelease.pdf`
      }
    ]
  }
};

export function getMvrNowRequirements(stateCode) {
  const normalizedStateCode = String(stateCode || "").trim().toUpperCase();
  const base = mvrNowStateRequirements.default;
  const specific = mvrNowStateRequirements[normalizedStateCode];

  return {
    stateCode: normalizedStateCode || "ANY",
    requestorCodeRequired: Boolean(specific?.requestorCodeRequired),
    note: [base.note, specific?.note].filter(Boolean).join(" "),
    forms: dedupeForms([...(base.forms || []), ...(specific?.forms || [])])
  };
}

export function normalizeMvrNowStateOptions(rawOptions = [], allowedStateInfo = []) {
  const allowedIds = allowedStateInfo.length ? new Set(allowedStateInfo.map((entry) => String(entry.Id))) : null;
  const allowedFeeMap = buildAllowedFeeMap(allowedStateInfo);

  return rawOptions
    .filter((option) => option?.Id != null && option?.IsActive !== false)
    .filter((option) => !allowedIds || allowedIds.has(String(option.Id)))
    .map((option, index) => {
      const stateFee = normalizeFee(option.StateFees);
      const serviceCharge = allowedFeeMap.get(String(option.Id)) || stateFee;

      return {
        id: String(option.Id),
        statePosition: String(index),
        label: String(option.StateName || "").trim(),
        stateCode: String(option.StateCode || "").trim().toUpperCase(),
        subType: String(option.SubType || "").trim(),
        serviceCharge,
        stateFee,
        // Keep the older field name as a compatibility alias for the UI and tests.
        stateFees: serviceCharge,
        fieldRequirements: buildRequirementFlags(option),
        remarksHtml: String(option.Remarks || ""),
        remarksText: stripHtml(option.Remarks),
        licenseFormat: String(option.LicenseFormat || "").trim(),
        processing: Boolean(option.processing),
        requireBoth: Boolean(option.requireBoth),
        useUsdForApi: Boolean(option.UseUSDForAPI),
        useUsd: Boolean(option.UseUSD)
      };
    });
}

export function normalizeMvrNowMetadata(employeePayload = {}, dppaPayload = {}) {
  const userDetails = employeePayload?.userDetails || {};
  const employee = userDetails.Employee || {};
  const allowedStateInfo = safeJsonParse(userDetails.StateInfo, []);
  const rawStatePayload = safeJsonParse(employeePayload?.mvrState, { arr: [] });
  const stateOptions = normalizeMvrNowStateOptions(rawStatePayload?.arr || [], allowedStateInfo);

  return {
    source: "mvrnow-portal-session",
    agency: {
      agencyName: String(userDetails.AgencyName || "").trim(),
      accountNumber: String(userDetails.UserCode || employee.UserCode || "").trim(),
      userCode: String(userDetails.UserCode || employee.UserCode || "").trim()
    },
    employeeId: String(employee.Id || "").trim(),
    defaultDppaCode: String(dppaPayload?.DppaCode || employee.DPPACode || "6").trim(),
    paSubAccountEmp: String(dppaPayload?.PASubAccountEmp || "").trim(),
    paSubAccountIns: String(dppaPayload?.PASubAccountIns || "").trim(),
    stateOptions
  };
}

export function findMvrNowStateOption(stateOptions = [], stateOptionId, licenseState = "") {
  const normalizedId = String(stateOptionId || "").trim();
  if (normalizedId) {
    return stateOptions.find((option) => option.id === normalizedId) || null;
  }

  const normalizedStateCode = String(licenseState || "").trim().toUpperCase();
  if (!normalizedStateCode) {
    return null;
  }

  const matches = stateOptions.filter((option) => option.stateCode === normalizedStateCode);
  return matches.length === 1 ? matches[0] : null;
}

export function validateMvrNowOrder(driver, metadata = {}) {
  const errors = [];
  const stateOption = findMvrNowStateOption(
    metadata.stateOptions || [],
    driver?.mvrNow?.stateOptionId,
    driver?.licenseState
  );

  if (!stateOption) {
    errors.push("Choose an MVRNow state and report type before ordering.");
    return errors;
  }

  const requirements = stateOption.fieldRequirements || {};
  if (requirements.firstName && !driver?.firstName) {
    errors.push("Driver first name is required for the selected MVRNow report.");
  }
  if (requirements.lastName && !driver?.lastName) {
    errors.push("Driver last name is required for the selected MVRNow report.");
  }
  if (requirements.licenseNumber && !driver?.licenseNumber) {
    errors.push("Driver license number is required for the selected MVRNow report.");
  }
  if (requirements.dateOfBirth && !driver?.dateOfBirth) {
    errors.push("Driver date of birth is required for the selected MVRNow report.");
  }
  if (requirements.gender && !driver?.gender) {
    errors.push("Driver gender is required for the selected MVRNow report.");
  }

  const stateRequirements = getMvrNowRequirements(stateOption.stateCode);
  if (stateRequirements.requestorCodeRequired && isBlank(driver?.mvrNow?.requestorCode)) {
    errors.push(`Requestor code is required for ${stateOption.stateCode} MVRNow orders.`);
  }

  if (!driver?.mvrNow?.dppaCode && !metadata?.defaultDppaCode) {
    errors.push("A DPPA code is required before ordering an MVR.");
  }

  return errors;
}

export function buildMvrNowOrderItem(driver, metadata = {}, { driverIndex = 0 } = {}) {
  const stateOption = findMvrNowStateOption(
    metadata.stateOptions || [],
    driver?.mvrNow?.stateOptionId,
    driver?.licenseState
  );

  if (!stateOption) {
    const error = new Error("Choose an MVRNow state and report type before ordering.");
    error.statusCode = 422;
    throw error;
  }

  return compact({
    licenseNo: driver?.licenseNumber,
    stateCode: stateOption.id,
    agencyCode: metadata?.agency?.userCode || metadata?.agency?.accountNumber,
    empId: metadata?.employeeId,
    serivceCharge: stateOption.serviceCharge || stateOption.stateFees || "0",
    DppaCode: String(driver?.mvrNow?.dppaCode || metadata?.defaultDppaCode || "6"),
    position: Number(driverIndex),
    type: 0,
    FName: driver?.firstName,
    LName: driver?.lastName,
    DOB: formatDateForMvrNow(driver?.dateOfBirth),
    StatePosition: stateOption.statePosition || "0",
    Guideline: stateOption.remarksText,
    isDocUploaded: Boolean(driver?.mvrNow?.releaseFormOnFile),
    Gender: driver?.gender,
    Reference: driver?.mvrNow?.reference,
    RequestorCode: driver?.mvrNow?.requestorCode,
    SSN: driver?.mvrNow?.ssn,
    recordType: driver?.mvrNow?.recordType
  });
}

export function buildMvrNowOrderPayload(driver) {
  return compact({
    reportType: "mvr",
    firstName: driver?.firstName,
    lastName: driver?.lastName,
    licenseState: driver?.licenseState,
    licenseNumber: driver?.licenseNumber,
    dateOfBirth: formatDateForMvrNow(driver?.dateOfBirth),
    gender: driver?.gender,
    dppaCode: driver?.mvrNow?.dppaCode || "6",
    releaseFormOnFile: driver?.mvrNow?.releaseFormOnFile ? "Y" : "N",
    reference: driver?.mvrNow?.reference,
    requestorCode: driver?.mvrNow?.requestorCode
  });
}

export function normalizeMvrNowResponse(payload, { baseUrl = MVRNOW_PUBLIC_BASE_URL } = {}) {
  const primaryStatus = Array.isArray(payload?.mvrStatus) ? payload.mvrStatus[0] : null;
  const countSource = primaryStatus ? { ...payload, ...primaryStatus } : payload;
  const counts = compact({
    accidents_total: normalizeCount(
      firstDefined(countSource, [
        "accidents_total",
        "accidents",
        "accidentCount",
        "accident_count",
        "summary.accidents",
        "summary.accidentCount",
        "summary.accident_count",
        "chargeableAccidentCount",
        "chargeable_accident_count"
      ])
    ),
    violations_total: normalizeCount(
      firstDefined(countSource, [
        "violations_total",
        "violations",
        "violationCount",
        "violation_count",
        "summary.violations",
        "summary.violationCount",
        "summary.violation_count"
      ])
    ),
    suspensions_total: normalizeCount(
      firstDefined(countSource, [
        "suspensions_total",
        "suspensions",
        "suspensionCount",
        "suspension_count",
        "summary.suspensions",
        "summary.suspensionCount",
        "summary.suspension_count"
      ])
    ),
    major_violations_total: normalizeCount(
      firstDefined(countSource, [
        "major_violations_total",
        "majorViolations",
        "majorViolationCount",
        "major_violation_count",
        "summary.majorViolations",
        "summary.majorViolationCount",
        "summary.major_violation_count"
      ])
    )
  });

  return compact({
    status: firstDefined(primaryStatus || payload, [
      "Status",
      "status",
      "requestStatus",
      "request_status",
      "result.status",
      "result.requestStatus"
    ]),
    message: firstDefined(primaryStatus || payload, ["Status", "message", "Message", "error", "Error"]),
    referenceId: firstDefined(primaryStatus || payload, [
      "Reference",
      "ReferenceId",
      "referenceId",
      "reference_id",
      "requestId",
      "request_id",
      "orderId",
      "order_id",
      "mvrId",
      "mvr_id",
      "id"
    ]),
    reportUrl:
      resolveReportUrl(
        firstDefined(primaryStatus || payload, [
          "PdfLink",
          "reportUrl",
          "report_url",
          "pdfUrl",
          "pdf_url",
          "downloadUrl",
          "download_url",
          "documentUrl",
          "document_url",
          "reportPdf",
          "report_pdf",
          "url"
        ]),
        baseUrl
      ) || undefined,
    pending: firstDefined(primaryStatus || payload, ["Pending", "pending"]),
    processing: firstDefined(primaryStatus || payload, ["Processing", "processing"]),
    guideline: firstDefined(primaryStatus || payload, ["Guideline", "guideline"]),
    licenseStatus: firstDefined(primaryStatus || payload, ["driverStatus", "license_status", "licenseStatus"]),
    licenseClass: firstDefined(primaryStatus || payload, ["driverClass", "license_class", "licenseClass"]),
    releaseFormUploaded: firstDefined(primaryStatus || payload, ["isDocUploaded", "releaseFormUploaded"]),
    counts
  });
}
