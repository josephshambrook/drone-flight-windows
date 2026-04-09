import SunCalc from 'suncalc';
import type {
	HourlyWeather,
	HourScore,
	FactorScore,
	ScoringSettings,
	FactorKey,
	SunTimes
} from '$lib/types';
import { DEFAULT_SCORING_SETTINGS } from './defaults';

/**
 * Get sun times for a given date and location.
 */
export function getSunTimes(date: Date, lat: number, lng: number): SunTimes {
	const times = SunCalc.getTimes(date, lat, lng);
	const goldenHour = SunCalc.getTimes(date, lat, lng);

	return {
		sunrise: times.sunrise,
		sunset: times.sunset,
		goldenHourStart: times.goldenHour,         // evening golden hour start
		goldenHourEnd: times.goldenHourEnd,         // evening golden hour end (sunset)
		goldenHourDawnStart: times.goldenHourEnd,   // will be overridden below
		goldenHourDawnEnd: times.goldenHour,
		civilDawn: times.civilDawn,
		civilDusk: times.civilDusk,
		nauticalDawn: times.nauticalDawn,
		nauticalDusk: times.nauticalDusk
	};
}

/**
 * Determine the light phase for a given datetime at a location.
 * Returns a score 0–100 for the golden hour factor.
 */
function getGoldenHourScore(dt: Date, lat: number, lng: number): {
	score: number;
	isDaylight: boolean;
	isGoldenHour: boolean;
	isBlueHour: boolean;
} {
	const times = SunCalc.getTimes(dt, lat, lng);
	const t = dt.getTime();

	// Night = outside civil twilight
	const civilDawn = times.civilDawn.getTime();
	const civilDusk = times.civilDusk.getTime();

	if (t < civilDawn || t > civilDusk) {
		return { score: 0, isDaylight: false, isGoldenHour: false, isBlueHour: false };
	}

	// Golden hour (morning): civilDawn → sunrise
	// Blue hour (morning): nauticalDawn → civilDawn
	const nauticalDawn = times.nauticalDawn.getTime();
	const sunrise = times.sunrise.getTime();
	const sunset = times.sunset.getTime();
	const goldenHour = times.goldenHour.getTime();     // evening golden hour start
	const goldenHourEnd = times.goldenHourEnd.getTime(); // evening golden hour end (near sunset)
	const nauticalDusk = times.nauticalDusk.getTime();

	// Morning blue hour
	if (t >= nauticalDawn && t < civilDawn) {
		return { score: 75, isDaylight: false, isGoldenHour: false, isBlueHour: true };
	}

	// Morning golden hour
	if (t >= civilDawn && t < sunrise) {
		return { score: 100, isDaylight: true, isGoldenHour: true, isBlueHour: false };
	}

	// Evening golden hour
	if (t >= goldenHour && t <= goldenHourEnd) {
		return { score: 100, isDaylight: true, isGoldenHour: true, isBlueHour: false };
	}

	// Evening blue hour (after sunset until nautical dusk)
	if (t > goldenHourEnd && t <= nauticalDusk) {
		return { score: 75, isDaylight: false, isGoldenHour: false, isBlueHour: true };
	}

	// Regular daylight
	return { score: 60, isDaylight: true, isGoldenHour: false, isBlueHour: false };
}

/**
 * Score a single factor using linear interpolation.
 * higherIsBetter=true: higher value = better score (e.g. visibility)
 * higherIsBetter=false: lower value = better score (e.g. wind speed)
 */
function scoreLinear(
	value: number,
	ideal: number,
	flyable: number,
	nogo: number,
	higherIsBetter: boolean
): { score: number; isNogo: boolean } {
	if (higherIsBetter) {
		// Higher is better: value >= ideal → 100, value <= nogo → 0
		if (value >= ideal) return { score: 100, isNogo: false };
		if (value <= nogo) return { score: 0, isNogo: true };
		if (value >= flyable) {
			// interpolate between flyable (partial score) and ideal (100)
			const partial = ((value - flyable) / (ideal - flyable)) * 50 + 50;
			return { score: Math.round(partial), isNogo: false };
		}
		// interpolate between nogo (0) and flyable (50)
		const partial = ((value - nogo) / (flyable - nogo)) * 50;
		return { score: Math.round(partial), isNogo: false };
	} else {
		// Lower is better: value <= ideal → 100, value >= nogo → 0
		if (value <= ideal) return { score: 100, isNogo: false };
		if (value >= nogo) return { score: 0, isNogo: true };
		if (value <= flyable) {
			// interpolate between ideal (100) and flyable (50)
			const partial = 100 - ((value - ideal) / (flyable - ideal)) * 50;
			return { score: Math.round(partial), isNogo: false };
		}
		// interpolate between flyable (50) and nogo (0)
		const partial = 50 - ((value - flyable) / (nogo - flyable)) * 50;
		return { score: Math.round(partial), isNogo: false };
	}
}

/**
 * Score temperature using a range-based approach.
 * Ideal: 10–25°C, Flyable: 0–35°C, No-go: <-5°C or >40°C
 */
function scoreTemperature(temp: number): { score: number; isNogo: boolean } {
	const idealMin = 10, idealMax = 25;
	const flyableMin = 0, flyableMax = 35;
	const nogoMin = -5, nogoMax = 40;

	// No-go zones
	if (temp < nogoMin || temp > nogoMax) return { score: 0, isNogo: true };

	// In ideal range
	if (temp >= idealMin && temp <= idealMax) return { score: 100, isNogo: false };

	// Between flyable and ideal (cold side)
	if (temp >= flyableMin && temp < idealMin) {
		const partial = ((temp - flyableMin) / (idealMin - flyableMin)) * 50 + 50;
		return { score: Math.round(partial), isNogo: false };
	}

	// Between flyable and ideal (hot side)
	if (temp > idealMax && temp <= flyableMax) {
		const partial = 100 - ((temp - idealMax) / (flyableMax - idealMax)) * 50;
		return { score: Math.round(partial), isNogo: false };
	}

	// Between nogo and flyable (cold side)
	if (temp >= nogoMin && temp < flyableMin) {
		const partial = ((temp - nogoMin) / (flyableMin - nogoMin)) * 50;
		return { score: Math.round(partial), isNogo: false };
	}

	// Between nogo and flyable (hot side)
	if (temp > flyableMax && temp <= nogoMax) {
		const partial = 50 - ((temp - flyableMax) / (nogoMax - flyableMax)) * 50;
		return { score: Math.round(partial), isNogo: false };
	}

	return { score: 50, isNogo: false };
}

/**
 * Compute the score for a single hour.
 */
export function scoreHour(
	weather: HourlyWeather,
	lat: number,
	lng: number,
	settings: ScoringSettings = DEFAULT_SCORING_SETTINGS
): HourScore {
	const dt = new Date(weather.time);
	const factors: Partial<Record<FactorKey, FactorScore>> = {};
	const nogoReasons: string[] = [];

	// Golden hour / daylight
	const ghResult = getGoldenHourScore(dt, lat, lng);
	const { isDaylight, isGoldenHour, isBlueHour } = ghResult;

	// If completely nighttime, mark as no-go
	if (!isDaylight && !isBlueHour && ghResult.score === 0) {
		nogoReasons.push('Nighttime (outside civil twilight)');
	}

	// Score each factor
	const factorResults: Array<{ key: FactorKey; score: number; weight: number; isNogo: boolean; rawValue: number | string; nogoReason?: string }> = [];

	// Wind speed
	if (settings.windSpeed.enabled) {
		const t = settings.windSpeed.thresholds;
		const { score, isNogo } = scoreLinear(weather.windSpeed, t.ideal as number, t.flyable as number, t.nogo as number, false);
		if (isNogo) nogoReasons.push(`Wind speed too high (${weather.windSpeed} km/h)`);
		factors.windSpeed = { score, rawValue: weather.windSpeed, isNogo, nogoReason: isNogo ? `Wind speed ${weather.windSpeed} km/h exceeds no-go threshold` : undefined };
		factorResults.push({ key: 'windSpeed', score, weight: settings.windSpeed.weight, isNogo, rawValue: weather.windSpeed });
	}

	// Wind gusts
	if (settings.windGusts.enabled) {
		const t = settings.windGusts.thresholds;
		const { score, isNogo } = scoreLinear(weather.windGusts, t.ideal as number, t.flyable as number, t.nogo as number, false);
		if (isNogo) nogoReasons.push(`Wind gusts too strong (${weather.windGusts} km/h)`);
		factors.windGusts = { score, rawValue: weather.windGusts, isNogo, nogoReason: isNogo ? `Wind gusts ${weather.windGusts} km/h exceed no-go threshold` : undefined };
		factorResults.push({ key: 'windGusts', score, weight: settings.windGusts.weight, isNogo, rawValue: weather.windGusts });
	}

	// Precipitation probability
	if (settings.precipitationProbability.enabled) {
		const t = settings.precipitationProbability.thresholds;
		const { score, isNogo } = scoreLinear(weather.precipitationProbability, t.ideal as number, t.flyable as number, t.nogo as number, false);
		if (isNogo) nogoReasons.push(`High rain probability (${weather.precipitationProbability}%)`);
		factors.precipitationProbability = { score, rawValue: weather.precipitationProbability, isNogo, nogoReason: isNogo ? `Rain probability ${weather.precipitationProbability}%` : undefined };
		factorResults.push({ key: 'precipitationProbability', score, weight: settings.precipitationProbability.weight, isNogo, rawValue: weather.precipitationProbability });
	}

	// Visibility
	if (settings.visibility.enabled) {
		const t = settings.visibility.thresholds;
		const { score, isNogo } = scoreLinear(weather.visibility, t.ideal as number, t.flyable as number, t.nogo as number, true);
		if (isNogo) nogoReasons.push(`Poor visibility (${weather.visibility}m)`);
		factors.visibility = { score, rawValue: weather.visibility, isNogo, nogoReason: isNogo ? `Visibility ${weather.visibility}m below minimum` : undefined };
		factorResults.push({ key: 'visibility', score, weight: settings.visibility.weight, isNogo, rawValue: weather.visibility });
	}

	// Cloud cover
	if (settings.cloudCover.enabled) {
		const t = settings.cloudCover.thresholds;
		const { score, isNogo } = scoreLinear(weather.cloudCover, t.ideal as number, t.flyable as number, t.nogo as number, false);
		factors.cloudCover = { score, rawValue: weather.cloudCover, isNogo };
		factorResults.push({ key: 'cloudCover', score, weight: settings.cloudCover.weight, isNogo, rawValue: weather.cloudCover });
	}

	// Temperature
	if (settings.temperature.enabled) {
		const { score, isNogo } = scoreTemperature(weather.temperature);
		if (isNogo) nogoReasons.push(`Temperature out of safe range (${weather.temperature}°C)`);
		factors.temperature = { score, rawValue: weather.temperature, isNogo, nogoReason: isNogo ? `Temperature ${weather.temperature}°C` : undefined };
		factorResults.push({ key: 'temperature', score, weight: settings.temperature.weight, isNogo, rawValue: weather.temperature });
	}

	// Golden hour
	if (settings.goldenHour.enabled) {
		factors.goldenHour = {
			score: ghResult.score,
			rawValue: isGoldenHour ? 'Golden hour' : isBlueHour ? 'Blue hour' : isDaylight ? 'Daylight' : 'Night',
			isNogo: ghResult.score === 0
		};
		factorResults.push({ key: 'goldenHour', score: ghResult.score, weight: settings.goldenHour.weight, isNogo: ghResult.score === 0, rawValue: ghResult.score });
	}

	// Check if any factor is a hard no-go
	const anyNogo = factorResults.some((f) => f.isNogo) || nogoReasons.length > 0;

	let overallScore = 0;
	if (!anyNogo) {
		// Normalise weights
		const totalWeight = factorResults.reduce((sum, f) => sum + f.weight, 0);
		if (totalWeight > 0) {
			overallScore = Math.round(
				factorResults.reduce((sum, f) => sum + (f.score * f.weight) / totalWeight, 0)
			);
		}
	}

	return {
		time: dt,
		hour: dt.getHours(),
		overallScore: anyNogo ? 0 : overallScore,
		isNogo: anyNogo,
		nogoReasons,
		factors,
		weather,
		isDaylight,
		isGoldenHour,
		isBlueHour
	};
}

/**
 * Find the best contiguous 1–2 hour window in the scored hours.
 */
export function findBestWindow(
	scores: HourScore[]
): { startHour: number; endHour: number; score: number } | null {
	if (scores.length === 0) return null;

	let bestScore = -1;
	let bestStart = 0;
	let bestEnd = 0;

	// Check single hours
	for (let i = 0; i < scores.length; i++) {
		if (scores[i].overallScore > bestScore) {
			bestScore = scores[i].overallScore;
			bestStart = scores[i].hour;
			bestEnd = scores[i].hour;
		}
	}

	// Check 2-hour windows
	for (let i = 0; i < scores.length - 1; i++) {
		const avgScore = Math.round((scores[i].overallScore + scores[i + 1].overallScore) / 2);
		if (avgScore > bestScore && scores[i].overallScore > 0 && scores[i + 1].overallScore > 0) {
			bestScore = avgScore;
			bestStart = scores[i].hour;
			bestEnd = scores[i + 1].hour;
		}
	}

	if (bestScore <= 0) return null;

	return { startHour: bestStart, endHour: bestEnd, score: bestScore };
}

/**
 * Format a score as a colour class name.
 */
export function scoreColour(score: number, isNogo: boolean): string {
	if (isNogo || score === 0) return 'score-nogo';
	if (score >= 70) return 'score-good';
	if (score >= 40) return 'score-amber';
	return 'score-bad';
}

/**
 * Format hour for display (e.g. "14:00")
 */
export function formatHour(hour: number): string {
	return `${String(hour).padStart(2, '0')}:00`;
}
