import type { HoldoverDataset } from "../data/schema";
import type { MetarSuggestion } from "../domain/metar";

/**
 * Weather service boundary. The host supplies an implementation.
 * The module never calls a weather vendor directly from the lookup engine.
 */
export interface WeatherService {
  fetchMetar(icao: string): Promise<MetarSuggestion>;
}

/**
 * Authentication boundary. The host crew website remains the only
 * authentication system. This module does not create accounts, sessions,
 * or passwords.
 */
export interface AuthSession {
  authenticated: boolean;
  subjectId: string | null;
  displayName: string | null;
}

export interface AuthAdapter {
  getSession(): Promise<AuthSession>;
}

/**
 * Database boundary. The default development store reads the bundled
 * placeholder dataset. A SQL implementation can replace it after the
 * migration is applied by the website developer.
 */
export interface HoldoverDatasetStore {
  loadActiveDataset(): Promise<HoldoverDataset>;
}

export interface TimerPersistence {
  load(): PersistedAdvisoryState | null;
  save(state: PersistedAdvisoryState): void;
  clear(): void;
}

export interface PersistedAdvisoryState {
  applicationStartUtc: string | null;
  weatherFingerprintAtStart: string | null;
  acknowledgedFingerprint: string | null;
  requestJson: string | null;
}
