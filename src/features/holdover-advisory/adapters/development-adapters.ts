import { PLACEHOLDER_DATASET } from "../data/placeholder-dataset";
import type {
  AuthAdapter,
  HoldoverDatasetStore,
  PersistedAdvisoryState,
  TimerPersistence,
  WeatherService,
} from "./contracts";
import type { MetarSuggestion } from "../domain/metar";

const STORAGE_KEY = "thrive-holdover-advisory-v1";
const persistenceListeners = new Set<() => void>();

export function subscribeTimerPersistence(listener: () => void): () => void {
  persistenceListeners.add(listener);
  return () => {
    persistenceListeners.delete(listener);
  };
}

function notifyTimerPersistence() {
  persistenceListeners.forEach((listener) => listener());
}

export const developmentAuthAdapter: AuthAdapter = {
  async getSession() {
    return {
      authenticated: true,
      subjectId: "development-preview",
      displayName: "Development session",
    };
  },
};

export const bundledDatasetStore: HoldoverDatasetStore = {
  async loadActiveDataset() {
    return PLACEHOLDER_DATASET;
  },
};

export function createBrowserTimerPersistence(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): TimerPersistence {
  return {
    load() {
      if (!storage) return null;
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as PersistedAdvisoryState;
      } catch {
        return null;
      }
    },
    save(state) {
      storage?.setItem(STORAGE_KEY, JSON.stringify(state));
      notifyTimerPersistence();
    },
    clear() {
      storage?.removeItem(STORAGE_KEY);
      notifyTimerPersistence();
    },
  };
}

export function createHttpWeatherService(endpoint = "/api/holdover/metar"): WeatherService {
  return {
    async fetchMetar(icao: string): Promise<MetarSuggestion> {
      const response = await fetch(`${endpoint}?icao=${encodeURIComponent(icao)}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const body = (await response.json()) as MetarSuggestion & { error?: string };
      if (!response.ok) {
        throw new Error(body.error || "METAR retrieval failed.");
      }
      return body;
    },
  };
}
