"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  bundledDatasetStore,
  createBrowserTimerPersistence,
  createHttpWeatherService,
  developmentAuthAdapter,
  subscribeTimerPersistence,
} from "../adapters/development-adapters";
import type { AuthAdapter, HoldoverDatasetStore, TimerPersistence, WeatherService } from "../adapters/contracts";
import { pdfPageForTable } from "../data/faa-chart-pages";
import { PUBLICATION, TYPE_IV_PRODUCT_CATALOG } from "../data/publication-catalog";
import { TYPE_I_PRODUCT_CATALOG } from "../data/type-i-catalog";
import type { ChartHoldoverRange } from "../domain/chart-range";
import { lookupHoldover } from "../domain/lookup-engine";
import { parseTable57Rows } from "../domain/table-57-from-pdf";
import type { SnowfallIntensityRow } from "../data/schema";
import type { MetarSuggestion } from "../domain/metar";
import { deriveSnowfallIntensity, precipitationUsesTable57 } from "../domain/snowfall-intensity";
import { computeTimer, formatDuration } from "../domain/timer";
import type {
  FluidType,
  Intensity,
  Lighting,
  LookupRequest,
  PrecipitationKind,
  SurfaceMaterial,
  TypeIvConcentration,
} from "../domain/types";
import { weatherFingerprint, weatherRequiresReassessment } from "../domain/weather-fingerprint";
import {
  CHART_RANGE_DISCLAIMER,
  CONFIGURATION_DISCLAIMER,
  DEVELOPMENT_BANNER,
  PRIMARY_DISCLAIMER,
  REGULATORY_LINE,
  TIMER_CHECK_REMINDER,
  TIMER_DISCLAIMER,
} from "./advisory-copy";
import { FaaChartViewer } from "./FaaChartViewer";
import { openFaaPublication } from "./faa-publication-client";

const PRECIPITATION_OPTIONS: Array<{ value: PrecipitationKind; label: string }> = [
  { value: "active_frost", label: "Active frost" },
  { value: "freezing_fog", label: "Freezing fog" },
  { value: "freezing_mist", label: "Freezing mist" },
  { value: "ice_crystals", label: "Ice crystals" },
  { value: "snow", label: "Snow" },
  { value: "snow_grains", label: "Snow grains" },
  { value: "snow_pellets", label: "Snow pellets" },
  { value: "snow_mixed_with_freezing_fog", label: "Snow with freezing fog" },
  { value: "freezing_drizzle", label: "Freezing drizzle" },
  { value: "freezing_rain", label: "Freezing rain" },
  { value: "snow_mixed_with_rain_or_drizzle", label: "Snow with rain or drizzle" },
  { value: "rain_on_cold_soaked_wing", label: "Rain on cold-soaked wing" },
  { value: "ice_pellets", label: "Ice pellets" },
  { value: "small_hail", label: "Small hail" },
  { value: "hail", label: "Hail" },
];

const defaultWeatherService = createHttpWeatherService();

export interface HoldoverAdvisoryModuleProps {
  weatherService?: WeatherService;
  datasetStore?: HoldoverDatasetStore;
  authAdapter?: AuthAdapter;
  timerPersistence?: TimerPersistence;
}

const emptyRequest = (): LookupRequest => ({
  weather: {
    source: "manual",
    airportIcao: "",
    observedAtUtc: null,
    rawMetar: null,
    oatC: null,
    visibilitySm: null,
    precipitation: null,
    intensity: null,
    lighting: null,
    freezingDrizzlePositivelyIdentified: null,
    snowMixedIntensity: null,
    mixedPrecipIsLightRainOrDrizzle: null,
  },
  fluid: {
    fluidType: null,
    manufacturer: "",
    product: "",
    productPositivelyIdentified: null,
    typeIvConcentration: null,
    typeIMixture: "",
    typeIFreezePointC: null,
    surfaceMaterial: null,
  },
  flapSlatConfiguration: null,
  applicationStartUtc: null,
});

export function HoldoverAdvisoryModule({
  weatherService = defaultWeatherService,
  datasetStore = bundledDatasetStore,
  authAdapter = developmentAuthAdapter,
  timerPersistence,
}: HoldoverAdvisoryModuleProps) {
  const persistence = useMemo(
    () =>
      timerPersistence ??
      createBrowserTimerPersistence(typeof window === "undefined" ? null : window.localStorage),
    [timerPersistence],
  );

  const [request, setRequest] = useState<LookupRequest>(emptyRequest);
  const [dataset, setDataset] = useState<Awaited<ReturnType<HoldoverDatasetStore["loadActiveDataset"]>> | null>(null);
  const [metarState, setMetarState] = useState<"idle" | "loading" | "error">("idle");
  const [metarError, setMetarError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<MetarSuggestion | null>(null);
  const [weatherConfirmed, setWeatherConfirmed] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const fetchedIcao = useRef<string | null>(null);
  const nowUtc = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [acknowledgedFingerprint, setAcknowledgedFingerprint] = useState<string | null>(null);
  const [table57Rows, setTable57Rows] = useState<SnowfallIntensityRow[] | null>(null);
  const [chartRange, setChartRange] = useState<ChartHoldoverRange | null>(null);
  const handleChartRange = useCallback((range: ChartHoldoverRange | null) => {
    setChartRange(range);
  }, []);
  const [fingerprintAtStart, setFingerprintAtStart] = useState<string | null>(null);
  const persistedRaw = useSyncExternalStore(
    subscribeTimerPersistence,
    () => (persistence.load() ? JSON.stringify(persistence.load()) : ""),
    () => "",
  );
  const persisted = persistedRaw
    ? (JSON.parse(persistedRaw) as {
        applicationStartUtc: string | null;
        weatherFingerprintAtStart: string | null;
        acknowledgedFingerprint: string | null;
        requestJson: string | null;
      })
    : null;

  useEffect(() => {
    let cancelled = false;
    Promise.all([datasetStore.loadActiveDataset(), authAdapter.getSession()]).then(([loaded]) => {
      if (!cancelled) setDataset(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [authAdapter, datasetStore]);

  useEffect(() => {
    let cancelled = false;
    async function loadTable57() {
      try {
        const pdf = await openFaaPublication();
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          const content = await page.getTextContent();
          const items = content.items.flatMap((item) => {
            if (!("str" in item) || !item.str.trim()) return [];
            return [{
              str: item.str.trim(),
              x: item.transform[4],
              y: item.transform[5],
              width: item.width,
            }];
          });
          if (!items.some((item) => item.str.includes("TABLE 57"))) continue;
          const rows = parseTable57Rows(items);
          if (!cancelled && rows) setTable57Rows(rows);
          return;
        }
      } catch {
        if (!cancelled) setTable57Rows(null);
      }
    }
    void loadTable57();
    return () => {
      cancelled = true;
    };
  }, []);

  const restoredRequest = useMemo(
    () => parseStoredRequest(persisted?.requestJson ?? null),
    [persisted?.requestJson],
  );
  const draftIsEmpty = !request.weather.airportIcao && !request.fluid.fluidType && !request.applicationStartUtc;
  const activeRequest = draftIsEmpty && restoredRequest ? restoredRequest : request;
  const applicationStartUtc = activeRequest.applicationStartUtc ?? persisted?.applicationStartUtc ?? null;
  const activeFingerprintAtStart = fingerprintAtStart ?? persisted?.weatherFingerprintAtStart ?? null;
  const activeAcknowledgedFingerprint = acknowledgedFingerprint ?? persisted?.acknowledgedFingerprint ?? null;
  const lookupRequest = { ...activeRequest, applicationStartUtc };
  const lookupDataset =
    dataset && table57Rows
      ? {
          ...dataset,
          snowfallIntensityTable: {
            tableNumber: "57" as const,
            sourcePage: "74",
            rows: table57Rows,
          },
        }
      : dataset;
  const lookup = lookupDataset && weatherConfirmed ? lookupHoldover(lookupRequest, lookupDataset) : null;
  const chartRangeUsable =
    chartRange !== null &&
    lookup !== null &&
    lookup.status !== "company_prohibited" &&
    lookup.status !== "fluid_limitation" &&
    lookup.status !== "no_holdover_guidelines" &&
    lookup.status !== "incomplete";
  const fingerprint = weatherFingerprint(lookupRequest);
  const timerRunning = Boolean(applicationStartUtc);
  const reassessmentRequired = weatherRequiresReassessment(
    activeAcknowledgedFingerprint ?? activeFingerprintAtStart,
    fingerprint,
    timerRunning,
  );
  const timer = applicationStartUtc
    ? computeTimer({
        applicationStartUtc,
        nowUtc,
        lowerMinutes: lookup?.holdover?.lowerMinutes ?? (chartRangeUsable ? chartRange.lowerMinutes : null),
        upperMinutes: lookup?.holdover?.upperMinutes ?? (chartRangeUsable ? chartRange.upperMinutes : null),
      })
    : null;

  const derivedIntensity =
    lookupDataset && precipitationUsesTable57(activeRequest.weather.precipitation)
      ? deriveSnowfallIntensity(
          lookupDataset.snowfallIntensityTable,
          activeRequest.weather.visibilitySm,
          activeRequest.weather.oatC,
          activeRequest.weather.lighting,
        )
      : null;

  useEffect(() => {
    if (!applicationStartUtc) return;
    const requestJson = JSON.stringify({ ...activeRequest, applicationStartUtc });
    const saved = persistence.load();
    if (
      saved?.requestJson === requestJson &&
      saved.applicationStartUtc === applicationStartUtc &&
      saved.acknowledgedFingerprint === activeAcknowledgedFingerprint
    ) {
      return;
    }
    persistence.save({
      applicationStartUtc,
      weatherFingerprintAtStart: activeFingerprintAtStart,
      acknowledgedFingerprint: activeAcknowledgedFingerprint ?? saved?.acknowledgedFingerprint ?? null,
      requestJson,
    });
  }, [
    activeAcknowledgedFingerprint,
    activeFingerprintAtStart,
    activeRequest,
    applicationStartUtc,
    persistence,
  ]);

  useEffect(() => {
    const icao = activeRequest.weather.airportIcao.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(icao) || fetchedIcao.current === icao) return;
    fetchedIcao.current = icao;
    let cancelled = false;
    setMetarState("loading");
    setMetarError(null);
    weatherService
      .fetchMetar(icao)
      .then((metar) => {
        if (cancelled) return;
        setSuggestion(metar);
        setWeatherConfirmed(false);
        setReviewOpen(metar.precipitation === null);
        setRequest((current) => ({
          ...current,
          weather: {
            ...current.weather,
            source: "metar",
            airportIcao: metar.airportIcao,
            observedAtUtc: metar.observedAtUtc,
            rawMetar: metar.rawMetar,
            oatC: metar.oatC,
            visibilitySm: metar.visibilitySm,
            precipitation: metar.precipitation,
            intensity: metar.intensity,
            lighting: metar.lighting,
            freezingDrizzlePositivelyIdentified: null,
            snowMixedIntensity: null,
            mixedPrecipIsLightRainOrDrizzle: null,
          },
        }));
        setMetarState("idle");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setMetarState("error");
        setMetarError(error instanceof Error ? error.message : "METAR retrieval failed.");
        setReviewOpen(true);
        setWeatherConfirmed(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeRequest.weather.airportIcao, weatherService]);

  function updateWeather(patch: Partial<LookupRequest["weather"]>) {
    setWeatherConfirmed(false);
    setRequest(() => ({
      ...activeRequest,
      weather: { ...activeRequest.weather, ...patch, source: patch.source ?? "manual" },
    }));
  }

  function updateFluid(patch: Partial<LookupRequest["fluid"]>) {
    setRequest(() => ({
      ...activeRequest,
      fluid: { ...activeRequest.fluid, ...patch },
    }));
  }

  const weather = activeRequest.weather;
  const snowLike = precipitationUsesTable57(weather.precipitation);
  const observationAge = formatObservationAge(weather.observedAtUtc, nowUtc);
  const observationStale = observationAge !== null && observationAge.minutes > 60;
  const needsAmbiguity =
    weather.precipitation === "freezing_drizzle" ||
    weather.precipitation === "snow_mixed_with_rain_or_drizzle" ||
    (suggestion?.weatherCodes.includes("GS") && weather.precipitation === null);
  const weatherReady =
    /^[A-Z]{4}$/.test(weather.airportIcao) &&
    weather.oatC !== null &&
    weather.precipitation !== null &&
    (!snowLike || (weather.visibilitySm !== null && weather.lighting !== null)) &&
    (weather.precipitation !== "freezing_rain" || weather.intensity !== null) &&
    (weather.precipitation !== "freezing_drizzle" || weather.freezingDrizzlePositivelyIdentified !== null) &&
    (weather.precipitation !== "snow_mixed_with_rain_or_drizzle" ||
      weather.mixedPrecipIsLightRainOrDrizzle !== null);

  const rangeLabel = lookup?.holdover
    ? lookup.holdover.display
    : chartRangeUsable
      ? chartRange.display
      : "-- – --";
  const tableNumber = lookup?.selectedTableNumber ?? null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-zinc-100 sm:px-6">
      <header className="grid gap-3">
        <p className="text-xs tracking-[0.18em] text-zinc-400 uppercase">Thrive Aviation</p>
        <h1 className="text-2xl font-medium tracking-tight text-zinc-50">Holdover Time Advisory</h1>
        <p className="text-sm text-zinc-300">ADVISORY USE ONLY — DEPARTURE PLANNING</p>
        <p className="text-sm leading-6 text-zinc-400">{DEVELOPMENT_BANNER}</p>
        <p className="text-sm leading-6 text-zinc-300">{PRIMARY_DISCLAIMER}</p>
        <p className="text-sm leading-6 text-zinc-400">{REGULATORY_LINE}</p>
        <p className="text-xs text-zinc-500">
          {PUBLICATION.title} · {PUBLICATION.revision} · {PUBLICATION.issueDate}
        </p>
      </header>

      {reassessmentRequired ? (
        <div className="border border-amber-500/40 px-4 py-3 text-sm leading-6 text-amber-100">
          <p>Weather changed. Reassessment is required. The stored anti-icing start time was not changed.</p>
          <Button
            type="button"
            className="mt-3 h-11"
            onClick={() => {
              setAcknowledgedFingerprint(fingerprint);
              setWeatherConfirmed(true);
            }}
          >
            Confirm reassessed weather
          </Button>
        </div>
      ) : null}

      <section className="grid gap-3">
        <Label htmlFor="airport" className="text-sm text-zinc-300">
          Departure airport
        </Label>
        <Input
          id="airport"
          className="h-12 max-w-40 text-lg uppercase tracking-[0.2em]"
          value={weather.airportIcao}
          maxLength={4}
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(event) => {
            const airportIcao = event.target.value.toUpperCase();
            setSuggestion(null);
            setWeatherConfirmed(false);
            setMetarState("idle");
            fetchedIcao.current = null;
            setRequest(() => ({
              ...emptyRequest(),
              fluid: activeRequest.fluid,
              weather: { ...emptyRequest().weather, airportIcao },
            }));
          }}
        />
      </section>

      {weather.airportIcao.length === 4 ? (
        <section className="border border-white/10 px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-zinc-400">Weather</p>
              <p className="mt-1 text-base text-zinc-50">
                {suggestion?.airportName ?? weather.airportIcao}
              </p>
            </div>
            <p className="text-xs text-zinc-500">
              {metarState === "loading" ? "Retrieving METAR" : weather.source === "metar" ? "METAR" : "Manual"}
            </p>
          </div>

          {metarError ? <p className="mt-3 text-sm text-amber-200">{metarError}</p> : null}

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
            <SummaryItem label="Observed" value={formatObserved(weather.observedAtUtc)} />
            <SummaryItem label="Age" value={observationAge ? observationAge.label : "—"} />
            <SummaryItem label="OAT" value={weather.oatC === null ? "—" : `${weather.oatC} °C`} />
            <SummaryItem
              label="Visibility"
              value={weather.visibilitySm === null ? "—" : `${weather.visibilitySm} SM`}
            />
            <SummaryItem label="Condition" value={labelFor(PRECIPITATION_OPTIONS, weather.precipitation)} />
            <SummaryItem
              label="Day / night"
              value={weather.lighting ? (weather.lighting === "day" ? "Day" : "Night") : "—"}
            />
          </dl>

          {weather.rawMetar ? (
            <p className="mt-4 font-mono text-xs leading-5 text-zinc-400">{weather.rawMetar}</p>
          ) : null}

          {snowLike ? (
            <p className="mt-3 text-sm text-zinc-400">
              Reported snow intensity is not used. FAA snowfall intensity:{" "}
              {derivedIntensity ? labelIntensity(derivedIntensity) : "pending verified Table 57"}.
            </p>
          ) : null}

          {observationStale ? (
            <p className="mt-3 text-sm text-amber-200">Observation is more than 60 minutes old. Review before confirming.</p>
          ) : null}

          {suggestion?.notes.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-400">
              {suggestion.notes
                .filter((note) => !note.startsWith("METAR values") && !note.startsWith("METAR snowfall") && !note.startsWith("Runway"))
                .map((note) => (
                  <li key={note}>{note}</li>
                ))}
            </ul>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              className="h-11"
              disabled={!weatherReady}
              onClick={() => setWeatherConfirmed(true)}
            >
              {weatherConfirmed ? "Weather confirmed" : "Confirm weather"}
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={() => setReviewOpen((open) => !open)}>
              {reviewOpen ? "Hide corrections" : "Review and correct"}
            </Button>
          </div>

          {reviewOpen || metarState === "error" || needsAmbiguity || !weatherReady ? (
            <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
              <Field label="Outside air temperature (°C)">
                <Input
                  className="h-11"
                  inputMode="decimal"
                  value={weather.oatC ?? ""}
                  onChange={(event) => updateWeather({ oatC: parseOptionalNumber(event.target.value) })}
                />
              </Field>
              <Field label="Prevailing visibility (SM)">
                <Input
                  className="h-11"
                  inputMode="decimal"
                  value={weather.visibilitySm ?? ""}
                  onChange={(event) => updateWeather({ visibilitySm: parseOptionalNumber(event.target.value) })}
                />
              </Field>
              <Field label="Condition">
                <Choice
                  value={weather.precipitation}
                  placeholder="Select condition"
                  options={PRECIPITATION_OPTIONS}
                  onChange={(value) =>
                    updateWeather({
                      precipitation: value as PrecipitationKind,
                      intensity: precipitationUsesTable57(value as PrecipitationKind) ? null : weather.intensity,
                    })
                  }
                />
              </Field>
              <Field label="Day or night">
                <Segmented
                  value={weather.lighting}
                  options={[
                    { value: "day", label: "Day" },
                    { value: "night", label: "Night" },
                  ]}
                  onChange={(value) => updateWeather({ lighting: value as Lighting })}
                />
              </Field>
              {weather.precipitation === "freezing_rain" ||
              weather.precipitation === "ice_pellets" ||
              weather.precipitation === "hail" ||
              weather.precipitation === "small_hail" ? (
                <Field label="Reported intensity">
                  <Choice
                    value={weather.intensity}
                    placeholder="Select intensity"
                    options={[
                      { value: "light", label: "Light" },
                      { value: "moderate", label: "Moderate" },
                      { value: "heavy", label: "Heavy" },
                    ]}
                    onChange={(value) => updateWeather({ intensity: value as Intensity })}
                  />
                </Field>
              ) : null}
              {suggestion?.weatherCodes.includes("GS") ? (
                <Field label="Snow pellets or small hail">
                  <Choice
                    value={weather.precipitation}
                    placeholder="Select observed condition"
                    options={[
                      { value: "snow_pellets", label: "Snow pellets" },
                      { value: "small_hail", label: "Small hail" },
                    ]}
                    onChange={(value) => updateWeather({ precipitation: value as PrecipitationKind })}
                  />
                </Field>
              ) : null}
              {weather.precipitation === "freezing_drizzle" ? (
                <Field label="Freezing drizzle positively identified">
                  <Segmented
                    value={
                      weather.freezingDrizzlePositivelyIdentified === null
                        ? null
                        : weather.freezingDrizzlePositivelyIdentified
                          ? "yes"
                          : "no"
                    }
                    options={[
                      { value: "yes", label: "Yes" },
                      { value: "no", label: "No" },
                    ]}
                    onChange={(value) => updateWeather({ freezingDrizzlePositivelyIdentified: value === "yes" })}
                  />
                </Field>
              ) : null}
              {weather.precipitation === "snow_mixed_with_rain_or_drizzle" ? (
                <Field label="Rain or drizzle is light">
                  <Segmented
                    value={
                      weather.mixedPrecipIsLightRainOrDrizzle === null
                        ? null
                        : weather.mixedPrecipIsLightRainOrDrizzle
                          ? "yes"
                          : "no"
                    }
                    options={[
                      { value: "yes", label: "Yes" },
                      { value: "no", label: "No" },
                    ]}
                    onChange={(value) => updateWeather({ mixedPrecipIsLightRainOrDrizzle: value === "yes" })}
                  />
                </Field>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {weatherConfirmed ? (
        <section className="grid gap-4">
          <p className="text-sm text-zinc-400">Fluid</p>
          <Segmented
            value={activeRequest.fluid.fluidType}
            options={[
              { value: "I", label: "Type I" },
              { value: "IV", label: "Type IV" },
            ]}
            onChange={(value) =>
              updateFluid({
                fluidType: value as FluidType,
                manufacturer: "",
                product: "",
                productPositivelyIdentified: value === "IV" ? null : true,
                typeIvConcentration: null,
                typeIMixture: "",
                typeIFreezePointC: null,
                surfaceMaterial: null,
              })
            }
          />

          {activeRequest.fluid.fluidType === "I" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Critical surfaces">
                <Segmented
                  value={activeRequest.fluid.surfaceMaterial}
                  options={[
                    { value: "aluminum", label: "Aluminum" },
                    { value: "composite", label: "Composite" },
                  ]}
                  onChange={(value) => updateFluid({ surfaceMaterial: value as SurfaceMaterial })}
                />
              </Field>
              <Field label="Type I product">
                <Choice
                  value={
                    activeRequest.fluid.product
                      ? `${activeRequest.fluid.manufacturer}||${activeRequest.fluid.product}`
                      : null
                  }
                  placeholder="Select Type I product"
                  options={TYPE_I_PRODUCT_CATALOG.map((item) => ({
                    value: `${item.manufacturer}||${item.product}`,
                    label: `${item.manufacturer} ${item.product}`,
                  }))}
                  onChange={(value) => {
                    const [manufacturer, product] = value.split("||");
                    const listed = TYPE_I_PRODUCT_CATALOG.find(
                      (item) => item.manufacturer === manufacturer && item.product === product,
                    );
                    updateFluid({
                      manufacturer,
                      product,
                      productPositivelyIdentified: true,
                      typeIMixture: listed?.dilution ?? "",
                    });
                  }}
                />
              </Field>
              <Field label="Listed concentration">
                <Input
                  className="h-11"
                  value={activeRequest.fluid.typeIMixture}
                  readOnly
                  placeholder="Select a product"
                />
              </Field>
              <Field label="Mixture freeze point (°C)">
                <Input
                  className="h-11"
                  inputMode="decimal"
                  value={activeRequest.fluid.typeIFreezePointC ?? ""}
                  onChange={(event) => updateFluid({ typeIFreezePointC: parseOptionalNumber(event.target.value) })}
                />
              </Field>
            </div>
          ) : null}

          {activeRequest.fluid.fluidType === "IV" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Product">
                <Choice
                  value={
                    activeRequest.fluid.productPositivelyIdentified === false
                      ? "generic"
                      : activeRequest.fluid.product
                        ? `${activeRequest.fluid.manufacturer}||${activeRequest.fluid.product}`
                        : null
                  }
                  placeholder="Select product"
                  options={[
                    { value: "generic", label: "Unknown / Generic Type IV" },
                    ...TYPE_IV_PRODUCT_CATALOG.map((item) => ({
                      value: `${item.manufacturer}||${item.product}`,
                      label: `${item.manufacturer} ${item.product}`,
                    })),
                  ]}
                  onChange={(value) => {
                    if (value === "generic") {
                      updateFluid({
                        productPositivelyIdentified: false,
                        manufacturer: "",
                        product: "",
                      });
                      return;
                    }
                    const [manufacturer, product] = value.split("||");
                    updateFluid({
                      productPositivelyIdentified: true,
                      manufacturer,
                      product,
                    });
                  }}
                />
              </Field>
              <Field label="Concentration">
                <Segmented
                  value={activeRequest.fluid.typeIvConcentration}
                  options={[
                    { value: "100/0", label: "100/0" },
                    { value: "75/25", label: "75/25" },
                    { value: "50/50", label: "50/50" },
                  ]}
                  onChange={(value) => updateFluid({ typeIvConcentration: value as TypeIvConcentration })}
                />
              </Field>
            </div>
          ) : null}
        </section>
      ) : null}

      {lookup ? (
        <section className="grid gap-5">
          <div>
            <p className="text-xs tracking-[0.16em] text-zinc-500 uppercase">FAA holdover time range</p>
            <p className="mt-3 text-5xl font-medium tracking-tight text-zinc-50">
              {rangeLabel}
              <span className="ml-2 text-2xl font-normal text-zinc-400">hours:minutes</span>
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {lookup.holdover || chartRangeUsable
                ? CHART_RANGE_DISCLAIMER
                : "The range appears after the FAA chart cell for this temperature and condition is identified."}
            </p>
            {timer ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="border border-white/10 px-3 py-3">
                  <p className="text-xs text-zinc-500">Lower HOT</p>
                  <p className="mt-1 font-mono text-xl">{formatBoundaryClock(timer.lowerBoundaryUtc)}</p>
                </div>
                <div className="border border-white/10 px-3 py-3">
                  <p className="text-xs text-zinc-500">Upper HOT</p>
                  <p className="mt-1 font-mono text-xl">{formatBoundaryClock(timer.upperBoundaryUtc)}</p>
                </div>
              </div>
            ) : null}
          </div>

          <div>
            <p className="text-sm text-zinc-300">Applicable FAA chart</p>
            <p className="mt-1 text-xs text-zinc-500">
              Winter {PUBLICATION.season} · {PUBLICATION.revision} · August 11, 2026
              {lookup.traceability
                ? ` · Table ${lookup.traceability.tableNumber} · page ${lookup.traceability.sourcePage}`
                : ""}
            </p>
            <div className="mt-3">
              <FaaChartViewer
                pdfPage={pdfPageForTable(tableNumber)}
                pageLabel={lookup.traceability?.chart.pageLabel ?? "pending"}
                tableNumber={tableNumber}
                oatC={activeRequest.weather.oatC}
                columnKey={lookup.columnKey}
                fluidType={activeRequest.fluid.fluidType}
                concentration={activeRequest.fluid.typeIvConcentration}
                surfaceMaterial={activeRequest.fluid.surfaceMaterial}
                onChartRange={handleChartRange}
              />
            </div>
          </div>

          <div className="grid gap-2 text-sm leading-6 text-zinc-400">
            <p className="text-zinc-200">
              {chartRangeUsable
                ? "Range read from the FAA chart. This remains an advisory. The pretakeoff contamination check is still required."
                : lookup.summary}
            </p>
            {lookup.missingInputs.length > 0 ? <p>Still needed: {lookup.missingInputs.join(", ")}.</p> : null}
            {lookup.companyFindings.map((finding) => (
              <p key={finding.id}>
                {finding.title}. {finding.detail}
              </p>
            ))}
            {lookup.traceability ? (
              <p>
                {lookup.traceability.publicationTitle}, table {lookup.traceability.tableNumber}, page{" "}
                {lookup.traceability.sourcePage}
                {lookup.columnKey ? `, column ${lookup.columnKey}` : ""}.
              </p>
            ) : null}
            <p>{PRIMARY_DISCLAIMER}</p>
            <p>{CONFIGURATION_DISCLAIMER}</p>
          </div>
        </section>
      ) : null}

      <section className="border-t border-white/10 pt-4">
        <button
          type="button"
          className="h-11 text-sm text-zinc-300 underline-offset-4 hover:underline"
          onClick={() => setTimerOpen((open) => !open)}
        >
          {timerOpen ? "Hide optional timer" : "Optional holdover timer"}
        </button>
        {timerOpen ? (
          <div className="mt-4 grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Start date (UTC)">
                <Input className="h-11" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
              </Field>
              <Field label="Start time (UTC)">
                <Input className="h-11" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="h-11"
                disabled={!weatherConfirmed || !startDate || !startTime}
                onClick={() => {
                  const nextStartUtc = `${startDate}T${startTime}:00.000Z`;
                  const startedFingerprint = weatherFingerprint(activeRequest);
                  const nextRequest = { ...activeRequest, applicationStartUtc: nextStartUtc };
                  setRequest(nextRequest);
                  setFingerprintAtStart(startedFingerprint);
                  setAcknowledgedFingerprint(startedFingerprint);
                }}
              >
                Start timer
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => {
                  persistence.clear();
                  setStartDate("");
                  setStartTime("");
                  setFingerprintAtStart(null);
                  setAcknowledgedFingerprint(null);
                  setRequest(() => ({ ...activeRequest, applicationStartUtc: null }));
                }}
              >
                Clear timer
              </Button>
            </div>
            {timer ? (
              <p className="text-sm text-zinc-300">
                Elapsed {formatDuration(timer.elapsedSeconds)}
                {timer.remainingToLowerSeconds === null
                  ? " · boundaries unavailable until the FAA chart range is identified"
                  : ` · ${formatDuration(timer.remainingToLowerSeconds)} to lower boundary`}
              </p>
            ) : null}
            <p className="text-sm leading-6 text-zinc-400">{TIMER_CHECK_REMINDER}</p>
            <p className="text-sm leading-6 text-zinc-400">{TIMER_DISCLAIMER}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-1 text-zinc-100">{value}</dd>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2 text-sm text-zinc-300">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Segmented({
  value,
  options,
  onChange,
}: {
  value: string | null;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`h-11 min-w-20 flex-1 border px-3 text-sm ${
            value === option.value
              ? "border-zinc-100 bg-zinc-100 text-zinc-950"
              : "border-white/15 bg-transparent text-zinc-200"
          }`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Choice({
  value,
  placeholder,
  options,
  onChange,
}: {
  value: string | null;
  placeholder: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") onChange(next);
      }}
    >
      <SelectTrigger className="!h-auto min-h-11 w-full whitespace-normal">
        <SelectValue placeholder={placeholder}>
          {options.find((option) => option.value === value)?.label ?? placeholder}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-w-[calc(100vw-1.5rem)]">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="min-h-11 items-start py-2">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function labelFor(options: Array<{ value: string; label: string }>, value: string | null): string {
  return options.find((option) => option.value === value)?.label ?? "Confirm condition";
}

function labelIntensity(value: Intensity): string {
  return value.replace("_", " ");
}

function parseOptionalNumber(value: string): number | null {
  if (!value.trim()) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function parseStoredRequest(raw: string | null): LookupRequest | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LookupRequest;
  } catch {
    return null;
  }
}

function formatObserved(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}Z`;
}

function formatBoundaryClock(value: string | null): string {
  return formatObserved(value) === "—" ? "--:--Z" : formatObserved(value);
}

function formatObservationAge(
  observedAtUtc: string | null,
  nowUtc: string,
): { minutes: number; label: string } | null {
  if (!observedAtUtc || !nowUtc) return null;
  const observed = new Date(observedAtUtc).getTime();
  const now = new Date(nowUtc).getTime();
  if (Number.isNaN(observed) || Number.isNaN(now)) return null;
  const minutes = Math.max(0, Math.round((now - observed) / 60000));
  return { minutes, label: `${minutes} min` };
}

let clockSnapshot = "";
const clockListeners = new Set<() => void>();
let clockTimer: number | null = null;

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (clockTimer === null) {
    clockSnapshot = new Date().toISOString();
    clockTimer = window.setInterval(() => {
      clockSnapshot = new Date().toISOString();
      clockListeners.forEach((item) => item());
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer !== null) {
      window.clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClockSnapshot() {
  if (!clockSnapshot) clockSnapshot = new Date().toISOString();
  return clockSnapshot;
}

function getServerClockSnapshot() {
  return "";
}
