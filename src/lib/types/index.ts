// Core location types
export interface LatLng {
	lat: number;
	lng: number;
}

export interface Location extends LatLng {
	placeName?: string;
}

// Weather data from Open-Meteo
export interface HourlyWeather {
	time: string; // ISO datetime
	windSpeed: number; // km/h
	windGusts: number; // km/h
	precipitationProbability: number; // %
	precipitation: number; // mm
	visibility: number; // metres
	cloudCover: number; // %
	temperature: number; // °C
}

// Scoring factor names
export type FactorKey =
	| 'windSpeed'
	| 'windGusts'
	| 'precipitationProbability'
	| 'visibility'
	| 'cloudCover'
	| 'temperature'
	| 'goldenHour';

// Per-factor thresholds
export interface FactorThresholds {
	ideal: number | [number, number]; // single value or [min, max] range
	flyable: number | [number, number];
	nogo: number | [number, number];
	higherIsBetter?: boolean; // default true for visibility
}

// User-configurable factor settings
export interface FactorSettings {
	enabled: boolean;
	weight: number; // 0–100 (will be normalised)
	thresholds: FactorThresholds;
}

export type ScoringSettings = Record<FactorKey, FactorSettings>;

// Per-hour scoring output
export interface FactorScore {
	score: number; // 0–100
	rawValue: number | string;
	isNogo: boolean;
	nogoReason?: string;
}

export interface HourScore {
	time: Date;
	hour: number; // 0–23
	overallScore: number; // 0–100
	isNogo: boolean;
	nogoReasons: string[];
	factors: Partial<Record<FactorKey, FactorScore>>;
	weather: HourlyWeather;
	isDaylight: boolean;
	isGoldenHour: boolean;
	isBlueHour: boolean;
}

// Forecast response from API
export interface ForecastResponse {
	location: Location;
	scores: HourScore[];
	bestWindow: { startHour: number; endHour: number; score: number } | null;
	generatedAt: string;
}

// Airspace zone types
export type AirspaceType = 'frz' | 'controlled' | 'danger';

export interface AirspaceZone {
	id: string;
	name: string;
	type: AirspaceType;
	lowerLimit: string;
	upperLimit: string;
	geometry: GeoJSONGeometry;
}

export interface GeoJSONGeometry {
	type: 'Polygon' | 'MultiPolygon';
	coordinates: number[][][] | number[][][][];
}

export interface AirspaceResponse {
	zones: AirspaceZone[];
	pinInFrz: boolean;
	pinInControlled: boolean;
	pinInDanger: boolean;
	nearestZone: AirspaceZone | null;
}

// Geocode response
export interface GeocodeResponse {
	placeName: string;
	displayName: string;
}

// App settings stored in localStorage
export interface AppSettings {
	scoringSettings: ScoringSettings;
	disclaimerAccepted: boolean;
	lastLocation: Location | null;
}

// Sun times for a given date/location
export interface SunTimes {
	sunrise: Date;
	sunset: Date;
	goldenHourStart: Date;
	goldenHourEnd: Date;
	goldenHourDawnStart: Date;
	goldenHourDawnEnd: Date;
	civilDawn: Date;
	civilDusk: Date;
	nauticalDawn: Date;
	nauticalDusk: Date;
}
