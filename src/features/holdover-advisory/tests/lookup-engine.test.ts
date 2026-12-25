import { describe, expect, it } from "vitest";
import { PLACEHOLDER_DATASET } from "../data/placeholder-dataset";
import { validateDataset } from "../data/validate-dataset";
import { lookupHoldover } from "../domain/lookup-engine";
import { computeTimer, timerRunsContinuously } from "../domain/timer";
import type { LookupRequest } from "../domain/types";
import { weatherFingerprint, weatherRequiresReassessment } from "../domain/weather-fingerprint";
import { TEST_FIXTURE_DATASET } from "./fixture-dataset";

function baseRequest(overrides?: Partial<LookupRequest>): LookupRequest {
  return {
    weather: {
      source: "manual",
      airportIcao: "KASE",
      observedAtUtc: "2026-12-24T15:00:00Z",
      rawMetar: "KASE 241500Z 00000KT 1SM -SN M05/M07 A3000",
      oatC: -5,
      visibilitySm: 1,
      precipitation: "snow",
      intensity: "light",
      lighting: "day",
      freezingDrizzlePositivelyIdentified: null,
      snowMixedIntensity: null,
      mixedPrecipIsLightRainOrDrizzle: null,
    },
    fluid: {
      fluidType: "I",
      manufacturer: "Example",
      product: "Type I",
      productPositivelyIdentified: true,
      typeIvConcentration: null,
      typeIMixture: "55/45",
      typeIFreezePointC: -20,
      surfaceMaterial: "aluminum",
    },
    flapSlatConfiguration: "retracted_until_near_departure",
    applicationStartUtc: "2026-12-24T15:10:00Z",
    ...overrides,
  };
}

describe("placeholder dataset", () => {
  it("ships with no holdover cells", () => {
    expect(PLACEHOLDER_DATASET.cells).toEqual([]);
    expect(PLACEHOLDER_DATASET.verificationStatus).toBe("unverified_placeholder");
    expect(validateDataset(PLACEHOLDER_DATASET)).toEqual([]);
  });

  it("never returns a numeric holdover from the placeholder dataset", () => {
    const result = lookupHoldover(baseRequest(), PLACEHOLDER_DATASET);
    expect(result.status).toBe("dataset_not_verified");
    expect(result.holdover).toBeNull();
    expect(result.developmentOnly).toBe(true);
    expect(result.operationalUseAuthorized).toBe(false);
    expect(result.allowanceTimesPresented).toBe(false);
    expect(result.selectedTableNumber).toBe("2");
    expect(result.traceability?.sourcePage).toBe("12");
    expect(result.traceability?.chart.status).toBe("chart_not_supplied");
  });

  it("does not treat the test fixture as operational unless explicitly allowed", () => {
    const result = lookupHoldover(baseRequest(), TEST_FIXTURE_DATASET);
    expect(result.status).toBe("dataset_not_verified");
    expect(result.holdover).toBeNull();
  });
});

describe("table selection", () => {
  it("selects the composite Type I table", () => {
    const request = baseRequest();
    request.fluid.surfaceMaterial = "composite";
    const result = lookupHoldover(request, PLACEHOLDER_DATASET);
    expect(result.selectedTableNumber).toBe("3");
  });

  it("keeps the standard table when flap configuration is absent", () => {
    const request = baseRequest();
    request.flapSlatConfiguration = null;
    const result = lookupHoldover(request, PLACEHOLDER_DATASET);
    expect(result.selectedTableNumber).toBe("2");
    expect(result.missingInputs).not.toContain("Flap/slat configuration");
  });

  it("selects generic Type IV when the product is not positively identified", () => {
    const request = baseRequest();
    request.fluid = {
      fluidType: "IV",
      manufacturer: "",
      product: "",
      productPositivelyIdentified: false,
      typeIvConcentration: "100/0",
      typeIMixture: "",
      typeIFreezePointC: null,
      surfaceMaterial: null,
    };
    const result = lookupHoldover(request, PLACEHOLDER_DATASET);
    expect(result.selectedTableNumber).toBe("20");
  });

  it("selects a brand Type IV table and its adjusted counterpart", () => {
    const request = baseRequest();
    request.fluid = {
      fluidType: "IV",
      manufacturer: "Kilfrost",
      product: "ABC-S Plus",
      productPositivelyIdentified: true,
      typeIvConcentration: "100/0",
      typeIMixture: "",
      typeIFreezePointC: null,
      surfaceMaterial: null,
    };
    expect(lookupHoldover(request, PLACEHOLDER_DATASET).selectedTableNumber).toBe("43");
  });
});

describe("company restrictions", () => {
  it("prohibits heavy snow from verified Table 57 intensity, not the METAR code", () => {
    const request = baseRequest();
    request.weather.intensity = "light";
    request.weather.visibilitySm = 0.25;
    const result = lookupHoldover(request, TEST_FIXTURE_DATASET, { allowTestFixture: true });
    expect(result.status).toBe("company_prohibited");
    expect(result.holdover).toBeNull();
    expect(result.companyFindings.some((finding) => finding.id === "heavy-snow")).toBe(true);
  });

  it("prohibits ice pellets and does not offer allowance times", () => {
    const request = baseRequest();
    request.weather.precipitation = "ice_pellets";
    request.weather.intensity = "light";
    const result = lookupHoldover(request, TEST_FIXTURE_DATASET, { allowTestFixture: true });
    expect(result.status).toBe("company_prohibited");
    expect(result.allowanceTimesPresented).toBe(false);
  });

  it("requires caution for freezing drizzle", () => {
    const request = baseRequest();
    request.weather.precipitation = "freezing_drizzle";
    request.weather.intensity = null;
    request.weather.freezingDrizzlePositivelyIdentified = true;
    const result = lookupHoldover(request, PLACEHOLDER_DATASET);
    expect(result.companyFindings.some((finding) => finding.severity === "caution")).toBe(true);
    expect(result.status).toBe("dataset_not_verified");
  });
});

describe("deterministic fixture lookup", () => {
  it("returns the exact published fixture cell and does not interpolate", () => {
    const request = baseRequest();
    request.weather.oatC = -2;
    const result = lookupHoldover(request, TEST_FIXTURE_DATASET, {
      allowTestFixture: true,
    });
    expect(result.status).toBe("matched");
    expect(result.holdover?.display).toBe("FIXTURE 0:11 - 0:22");
    expect(result.traceability?.footnotes[0]).toContain("Fixture footnote");
  });

  it("does not invent a cell when the temperature is outside a single band", () => {
    const request = baseRequest();
    request.weather.oatC = -3;
    const cold = lookupHoldover(
      { ...request, weather: { ...request.weather, oatC: -8 } },
      TEST_FIXTURE_DATASET,
      { allowTestFixture: true },
    );
    expect(cold.status).toBe("cell_missing");
    expect(cold.holdover).toBeNull();
  });

  it("rejects a Type I mixture that does not meet the 10 °C buffer", () => {
    const request = baseRequest();
    request.fluid.typeIFreezePointC = -10;
    const result = lookupHoldover(request, PLACEHOLDER_DATASET);
    expect(result.status).toBe("fluid_limitation");
  });
});

describe("timer", () => {
  it("computes remaining time from the original start and does not pause", () => {
    const snapshot = computeTimer({
      applicationStartUtc: "2026-12-24T15:00:00Z",
      nowUtc: "2026-12-24T15:10:00Z",
      lowerMinutes: 11,
      upperMinutes: 22,
    });
    expect(snapshot?.elapsedSeconds).toBe(600);
    expect(snapshot?.remainingToLowerSeconds).toBe(60);
    expect(snapshot?.lowerBoundaryUtc).toBe("2026-12-24T15:11:00Z");
    expect(timerRunsContinuously()).toBe(true);
  });

  it("flags weather changes without changing the stored start fingerprint role", () => {
    const original = weatherFingerprint(baseRequest());
    const changedRequest = baseRequest();
    changedRequest.weather.oatC = -8;
    const changed = weatherFingerprint(changedRequest);
    expect(weatherRequiresReassessment(original, changed, true)).toBe(true);
    expect(weatherRequiresReassessment(original, original, true)).toBe(false);
  });
});
