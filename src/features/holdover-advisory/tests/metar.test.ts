import { describe, expect, it } from "vitest";
import { proposeLighting } from "../domain/day-night";
import {
  normalizeIcao,
  observedAtFromMetar,
  parseVisibilitySm,
  suggestFromMetar,
  weatherCodesFromReport,
} from "../domain/metar";

describe("METAR helpers", () => {
  it("accepts only four-letter ICAO identifiers", () => {
    expect(normalizeIcao("kase")).toBe("KASE");
    expect(normalizeIcao("ASE")).toBeNull();
    expect(normalizeIcao("KASE1")).toBeNull();
  });

  it("parses statute-mile visibility without using RVR", () => {
    expect(parseVisibilitySm("10+")).toBe(10);
    expect(parseVisibilitySm("1 1/4")).toBe(1.25);
    expect(parseVisibilitySm(3)).toBe(3);
  });

  it("suggests freezing rain and leaves confirmation to the pilot", () => {
    const suggestion = suggestFromMetar({
      icaoId: "KDEN",
      rawOb: "KDEN 241553Z 01010KT 2SM -FZRA OVC010 M03/M04 A3012",
      temp: -3,
      visib: 2,
      wxString: "-FZRA",
      reportTime: "2026-12-24T16:00:00Z",
    });
    expect(suggestion?.precipitation).toBe("freezing_rain");
    expect(suggestion?.intensity).toBe("light");
    expect(suggestion?.notes.join(" ")).toContain("crew must confirm");
  });

  it("does not treat METAR snow intensity as the holdover intensity", () => {
    const suggestion = suggestFromMetar({
      icaoId: "KASE",
      rawOb: "KASE 241500Z 1SM -SN M05/M07 A3000",
      temp: -5,
      visib: 1,
      wxString: "-SN",
    });
    expect(suggestion?.precipitation).toBe("snow");
    expect(suggestion?.intensity).toBeNull();
  });

  it("uses the METAR day-hour-minute group instead of an hour-rounded report time", () => {
    expect(
      observedAtFromMetar(
        "METAR KASE 242253Z 33005KT 10SM FEW060 M07/M14 A3014",
        "2026-12-24T23:00:00.000Z",
      ),
    ).toBe("2026-12-24T22:53:00.000Z");
  });

  it("reads present weather from the raw METAR when wxString is absent", () => {
    expect(weatherCodesFromReport(null, "METAR KASE 241500Z 00000KT 1SM -SN M05/M07 A3000")).toEqual([
      "-SN",
    ]);
    const suggestion = suggestFromMetar({
      icaoId: "KASE",
      rawOb: "METAR KASE 241500Z 00000KT 1SM -SN M05/M07 A3000",
      temp: -5,
      visib: 1,
    });
    expect(suggestion?.precipitation).toBe("snow");
  });

  it("asks the crew to distinguish snow pellets from small hail", () => {
    const suggestion = suggestFromMetar({
      icaoId: "KDEN",
      rawOb: "METAR KDEN 241500Z 1SM GS M02/M04 A3000",
      wxString: "GS",
      temp: -2,
      visib: 1,
    });
    expect(suggestion?.precipitation).toBeNull();
    expect(suggestion?.notes.join(" ")).toContain("Snow pellets and small hail");
  });
});

describe("day and night proposal", () => {
  it("uses civil twilight at the airport for the observation time", () => {
    expect(proposeLighting(39.2299, -106.8705, "2026-12-24T16:00:00Z")).toBe("day");
    expect(proposeLighting(39.2299, -106.8705, "2026-12-24T02:00:00Z")).toBe("night");
  });
});
