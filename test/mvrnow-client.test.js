import test from "node:test";
import assert from "node:assert/strict";

import {
  buildMvrNowOrderItem,
  findMvrNowStateOption,
  normalizeMvrNowMetadata,
  normalizeMvrNowResponse,
  validateMvrNowOrder
} from "../src/lib/mvrnow.js";
import { MvrNowClient } from "../src/lib/mvrnow-client.js";
import { createEmptyDraft } from "../src/lib/intake.js";

function createResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(body, {
    status,
    headers
  });
}

function buildClient(fetchImpl) {
  return new MvrNowClient(
    {
      baseUrl: "https://mvrnow.com",
      username: "duncan",
      accountCode: "113315",
      password: "secret",
      loginType: "agent",
      appBasePath: "/usd",
      apiKey: "sample-key",
      apiKeyHeaderName: "x-api-key",
      metadataEmployeePathTemplate: "/usd/UserDetails/GetEmployee/?agencyCode={accountCode}",
      metadataDppaPathTemplate: "/usd/GetAllInfo/GetAgencyDppaCode/?userCode={accountCode}",
      orderPath: "/usd/GetAllInfo/OrderMVR/"
    },
    { fetchImpl }
  );
}

test("normalizeMvrNowMetadata returns agency and filtered state options", () => {
  const employeePayload = {
    userDetails: {
      AgencyName: "GreenLite",
      UserCode: 113315,
      StateInfo: JSON.stringify([{ Id: 53, Statefees: "0.12" }]),
      Employee: {
        Id: 12135,
        DPPACode: "6"
      }
    },
    mvrState: JSON.stringify({
      arr: [
        {
          Id: 53,
          StateName: "TEXAS",
          StateCode: "TX",
          StateFees: "0.12",
          SubType: "",
          FirstName: false,
          LastName: false,
          LicenseNo: true,
          DOB: false,
          Gender: false,
          IsActive: true
        },
        {
          Id: 99,
          StateName: "DISABLED",
          StateCode: "XX",
          StateFees: "9.99",
          IsActive: false
        }
      ]
    })
  };
  const dppaPayload = {
    DppaCode: "6",
    PASubAccountEmp: null,
    PASubAccountIns: null
  };

  const metadata = normalizeMvrNowMetadata(employeePayload, dppaPayload);

  assert.equal(metadata.agency.agencyName, "GreenLite");
  assert.equal(metadata.employeeId, "12135");
  assert.equal(metadata.defaultDppaCode, "6");
  assert.equal(metadata.stateOptions.length, 1);
  assert.equal(metadata.stateOptions[0].id, "53");
  assert.equal(metadata.stateOptions[0].serviceCharge, "0.12");
  assert.equal(metadata.stateOptions[0].stateFee, "0.12");
  assert.equal(metadata.stateOptions[0].stateFees, "0.12");
});

test("findMvrNowStateOption only falls back when the state has one matching report", () => {
  assert.equal(
    findMvrNowStateOption(
      [
        { id: "39", stateCode: "NJ" },
        { id: "53", stateCode: "TX" }
      ],
      "",
      "NJ"
    )?.id,
    "39"
  );

  assert.equal(
    findMvrNowStateOption(
      [
        { id: "14", stateCode: "FL" },
        { id: "15", stateCode: "FL" }
      ],
      "",
      "FL"
    ),
    null
  );
});

test("buildMvrNowOrderItem maps driver fields into the portal payload", () => {
  const draft = createEmptyDraft();
  draft.drivers[0] = {
    ...draft.drivers[0],
    firstName: "JORGE",
    lastName: "MEJIA",
    gender: "Male",
    licenseState: "NJ",
    licenseNumber: "D1234567",
    dateOfBirth: "1966-03-27",
    mvrNow: {
      ...draft.drivers[0].mvrNow,
      stateOptionId: "39",
      dppaCode: "6",
      releaseFormOnFile: true,
      requestorCode: "REQ-7",
      reference: "driver-001"
    }
  };

  const item = buildMvrNowOrderItem(
    draft.drivers[0],
    {
      agency: {
        userCode: "113315"
      },
      employeeId: "12135",
      defaultDppaCode: "6",
      stateOptions: [
        {
          id: "39",
          statePosition: "0",
          stateCode: "NJ",
          remarksText: "State guideline",
          fieldRequirements: {
            firstName: true,
            lastName: true,
            licenseNumber: true,
            dateOfBirth: true,
            gender: false
          },
          stateFees: "33.50"
        }
      ]
    },
    { driverIndex: 0 }
  );

  assert.equal(item.licenseNo, "D1234567");
  assert.equal(item.stateCode, "39");
  assert.equal(item.agencyCode, "113315");
  assert.equal(item.empId, "12135");
  assert.equal(item.DOB, "03/27/1966");
  assert.equal(item.Reference, "driver-001");
  assert.equal(item.RequestorCode, "REQ-7");
  assert.equal(item.isDocUploaded, true);
});

test("validateMvrNowOrder requires requestor code for California orders", () => {
  const draft = createEmptyDraft();
  draft.drivers[0] = {
    ...draft.drivers[0],
    firstName: "SAM",
    lastName: "DRIVER",
    gender: "Male",
    licenseState: "CA",
    licenseNumber: "C1234567",
    dateOfBirth: "1980-01-01",
    mvrNow: {
      ...draft.drivers[0].mvrNow,
      stateOptionId: "12",
      dppaCode: "6"
    }
  };

  const errors = validateMvrNowOrder(draft.drivers[0], {
    defaultDppaCode: "6",
    stateOptions: [
      {
        id: "12",
        statePosition: "0",
        stateCode: "CA",
        label: "CALIFORNIA",
        fieldRequirements: {
          firstName: true,
          lastName: true,
          licenseNumber: true,
          dateOfBirth: true,
          gender: true
        },
        serviceCharge: "15.00"
      }
    ]
  });

  assert.deepEqual(errors, ["Requestor code is required for CA MVRNow orders."]);
});

test("normalizeMvrNowResponse picks the first mvrStatus entry", () => {
  const normalized = normalizeMvrNowResponse({
    mvrStatus: [
      {
        Status: "Completed",
        PdfLink: "/report/123.pdf",
        Pending: false,
        Processing: false,
        accidents_total: "1",
        violations_total: "2",
        suspensions_total: "0",
        major_violations_total: "0",
        Reference: "abc123"
      }
    ]
  });

  assert.equal(normalized.status, "Completed");
  assert.equal(normalized.referenceId, "abc123");
  assert.equal(normalized.reportUrl, "https://mvrnow.com/report/123.pdf");
  assert.equal(normalized.counts.violations_total, "2");
});

test("MvrNowClient fetchMetadata logs in and returns normalized metadata", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, options });

    if (url === "https://mvrnow.com/") {
      return createResponse(
        '<form><input name="__RequestVerificationToken" type="hidden" value="token-123" /></form>',
        {
          headers: {
            "set-cookie": "__RequestVerificationToken=token-cookie"
          }
        }
      );
    }

    if (url === "https://mvrnow.com/Account/LoginMvrPanelFirstStep") {
      return createResponse(JSON.stringify({ sessionId: "session-1", Error: null }));
    }

    if (url === "https://mvrnow.com/Account/LoginMvrPanelSecondStep") {
      return createResponse(JSON.stringify({ url: "handoff-guid", Error: null, Is2FAEnable: false, IsPersonalCodeEnable: false }));
    }

    if (url === "https://mvrnow.com/usd/login/Index/handoff-guid") {
      return createResponse("", {
        status: 302,
        headers: {
          location: "/usd/UserPanel/General_Info",
          "set-cookie": "MVRAuth=auth-cookie"
        }
      });
    }

    if (url === "https://mvrnow.com/usd/UserPanel/General_Info") {
      return createResponse("<html>ok</html>");
    }

    if (url === "https://mvrnow.com/usd/UserDetails/GetEmployee/?agencyCode=113315") {
      return createResponse(
        JSON.stringify({
          userDetails: {
            AgencyName: "GreenLite",
            UserCode: 113315,
            StateInfo: JSON.stringify([{ Id: 53, Statefees: "0.12" }]),
            Employee: {
              Id: 12135,
              DPPACode: "6"
            }
          },
          mvrState: JSON.stringify({
            arr: [
              {
                Id: 53,
                StateName: "TEXAS",
                StateCode: "TX",
                StateFees: "0.12",
                SubType: "",
                FirstName: false,
                LastName: false,
                LicenseNo: true,
                DOB: false,
                Gender: false,
                IsActive: true
              }
            ]
          })
        })
      );
    }

    if (url === "https://mvrnow.com/usd/GetAllInfo/GetAgencyDppaCode/?userCode=113315") {
      return createResponse(JSON.stringify({ DppaCode: "6", PASubAccountEmp: null, PASubAccountIns: null }));
    }

    throw new Error(`Unexpected fetch: ${url}`);
  };

  const client = buildClient(fetchImpl);
  const result = await client.fetchMetadata();
  const cachedResult = await client.fetchMetadata();

  assert.equal(result.metadata.agency.userCode, "113315");
  assert.equal(result.metadata.defaultDppaCode, "6");
  assert.equal(result.metadata.stateOptions[0].stateCode, "TX");
  assert.equal(cachedResult.metadata.stateOptions[0].stateCode, "TX");

  const metadataCall = calls.find((call) => call.url.includes("/usd/GetAllInfo/GetAgencyDppaCode/"));
  assert.match(metadataCall.options.headers.Cookie, /MVRAuth=auth-cookie/);
  assert.equal(metadataCall.options.headers["x-api-key"], "sample-key");
  assert.equal(calls.filter((call) => call.url === "https://mvrnow.com/").length, 1);
  assert.equal(calls.filter((call) => call.url.includes("/usd/UserDetails/GetEmployee/")).length, 1);
  assert.equal(calls.filter((call) => call.url.includes("/usd/GetAllInfo/GetAgencyDppaCode/")).length, 1);
});

test("MvrNowClient surfaces a friendly lockout message", async () => {
  const fetchImpl = async (url) => {
    if (url === "https://mvrnow.com/") {
      return createResponse(
        '<form><input name="__RequestVerificationToken" type="hidden" value="token-123" /></form>',
        {
          headers: {
            "set-cookie": "__RequestVerificationToken=token-cookie"
          }
        }
      );
    }

    if (url === "https://mvrnow.com/Account/LoginMvrPanelFirstStep") {
      return createResponse(JSON.stringify({ Error: "Too many login attempts. Please try again later." }), {
        status: 429
      });
    }

    throw new Error(`Unexpected fetch: ${url}`);
  };

  const client = buildClient(fetchImpl);
  await assert.rejects(
    client.fetchMetadata(),
    /MVRNow temporarily locked the login after repeated attempts/
  );
});

test("MvrNowClient orderDriver posts multipart mvrData and normalizes the response", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, options });

    if (url === "https://mvrnow.com/") {
      return createResponse(
        '<form><input name="__RequestVerificationToken" type="hidden" value="token-123" /></form>',
        {
          headers: {
            "set-cookie": "__RequestVerificationToken=token-cookie"
          }
        }
      );
    }

    if (url === "https://mvrnow.com/Account/LoginMvrPanelFirstStep") {
      return createResponse(JSON.stringify({ sessionId: "session-1", Error: null }));
    }

    if (url === "https://mvrnow.com/Account/LoginMvrPanelSecondStep") {
      return createResponse(JSON.stringify({ url: "handoff-guid", Error: null, Is2FAEnable: false, IsPersonalCodeEnable: false }));
    }

    if (url === "https://mvrnow.com/usd/login/Index/handoff-guid") {
      return createResponse("", {
        status: 302,
        headers: {
          location: "/usd/UserPanel/General_Info",
          "set-cookie": "MVRAuth=auth-cookie"
        }
      });
    }

    if (url === "https://mvrnow.com/usd/UserPanel/General_Info") {
      return createResponse("<html>ok</html>");
    }

    if (url === "https://mvrnow.com/usd/GetAllInfo/OrderMVR/") {
      const mvrData = await options.body.get("mvrData");
      const parsed = JSON.parse(mvrData);
      assert.equal(parsed[0].licenseNo, "D1234567");
      assert.equal(parsed[0].stateCode, "39");

      return createResponse(
        JSON.stringify({
          amount: 33.5,
          mvrStatus: [
            {
              Status: "Completed",
              PdfLink: "/pdfs/test.pdf",
              Pending: false,
              Processing: false,
              position: 0,
              FName: "JORGE",
              LName: "MEJIA",
              DOB: "03/27/1966",
              driverStatus: "Valid",
              driverClass: "A",
              Gender: "Male",
              accidents_total: "0",
              violations_total: "1",
              suspensions_total: "0",
              major_violations_total: "0",
              Reference: "mvr-123"
            }
          ]
        })
      );
    }

    throw new Error(`Unexpected fetch: ${url}`);
  };

  const client = buildClient(fetchImpl);
  const driver = {
    firstName: "JORGE",
    lastName: "MEJIA",
    gender: "Male",
    licenseState: "NJ",
    licenseNumber: "D1234567",
    dateOfBirth: "1966-03-27",
    mvrNow: {
      stateOptionId: "39",
      dppaCode: "6",
      releaseFormOnFile: true,
      requestorCode: "",
      reference: "driver-001",
      ssn: "",
      recordType: ""
    }
  };

  const result = await client.orderDriver(
    driver,
    {
      agency: {
        userCode: "113315"
      },
      employeeId: "12135",
      defaultDppaCode: "6",
      stateOptions: [
        {
          id: "39",
          statePosition: "0",
          stateCode: "NJ",
          remarksText: "",
          fieldRequirements: {
            firstName: true,
            lastName: true,
            licenseNumber: true,
            dateOfBirth: true,
            gender: false
          },
          stateFees: "33.50"
        }
      ]
    },
    { driverIndex: 0 }
  );

  assert.equal(result.normalized.status, "Completed");
  assert.equal(result.normalized.reportUrl, "https://mvrnow.com/pdfs/test.pdf");
  assert.equal(result.normalized.counts.violations_total, "1");
});
