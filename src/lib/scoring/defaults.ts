import type { ScoringSettings, FactorKey } from '$lib/types';

export const DEFAULT_SCORING_SETTINGS: ScoringSettings = {
	windSpeed: {
		enabled: true,
		weight: 30,
		thresholds: {
			ideal: 15,        // < 15 km/h ideal
			flyable: 30,      // < 30 km/h flyable limit
			nogo: 35,         // >= 35 km/h no-go
			higherIsBetter: false
		}
	},
	windGusts: {
		enabled: true,
		weight: 20,
		thresholds: {
			ideal: 20,        // < 20 km/h ideal
			flyable: 40,      // < 40 km/h flyable limit
			nogo: 45,         // >= 45 km/h no-go
			higherIsBetter: false
		}
	},
	precipitationProbability: {
		enabled: true,
		weight: 15,
		thresholds: {
			ideal: 0,         // 0% ideal
			flyable: 30,      // < 30% flyable
			nogo: 50,         // >= 50% no-go
			higherIsBetter: false
		}
	},
	visibility: {
		enabled: true,
		weight: 10,
		thresholds: {
			ideal: 5000,      // > 5000m ideal
			flyable: 1000,    // > 1000m flyable
			nogo: 500,        // < 500m no-go
			higherIsBetter: true
		}
	},
	cloudCover: {
		enabled: true,
		weight: 5,
		thresholds: {
			ideal: 30,        // < 30% ideal
			flyable: 70,      // < 70% flyable
			nogo: 100,        // 100% optional no-go
			higherIsBetter: false
		}
	},
	temperature: {
		enabled: true,
		weight: 5,
		thresholds: {
			ideal: [10, 25],  // 10–25°C ideal
			flyable: [0, 35], // 0–35°C flyable
			nogo: [-5, 40],   // < -5°C or > 40°C no-go
			higherIsBetter: false // special range logic
		}
	},
	goldenHour: {
		enabled: true,
		weight: 15,
		thresholds: {
			ideal: 1,
			flyable: 0,
			nogo: 0,
			higherIsBetter: true
		}
	}
};

export const FACTOR_LABELS: Record<FactorKey, string> = {
	windSpeed: 'Wind Speed',
	windGusts: 'Wind Gusts',
	precipitationProbability: 'Rain Probability',
	visibility: 'Visibility',
	cloudCover: 'Cloud Cover',
	temperature: 'Temperature',
	goldenHour: 'Golden Hour'
};

export const FACTOR_UNITS: Record<FactorKey, string> = {
	windSpeed: 'km/h',
	windGusts: 'km/h',
	precipitationProbability: '%',
	visibility: 'm',
	cloudCover: '%',
	temperature: '°C',
	goldenHour: ''
};

export const SCORE_THRESHOLDS = {
	good: 70,
	amber: 40
} as const;
