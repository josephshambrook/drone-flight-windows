import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { scoreHour, findBestWindow } from '$lib/scoring/calculator';
import { DEFAULT_SCORING_SETTINGS } from '$lib/scoring/defaults';
import type { HourlyWeather, ForecastResponse, HourScore } from '$lib/types';

interface CloudflareEnv {
	DRONE_CACHE?: KVNamespace;
}

interface PlatformEnv {
	env?: CloudflareEnv;
}

// Round to 2dp for cache key (~1.1km grid)
function roundCoord(n: number): string {
	return n.toFixed(2);
}

function cacheKey(lat: number, lng: number): string {
	return `weather:${roundCoord(lat)}:${roundCoord(lng)}`;
}

interface OpenMeteoResponse {
	hourly: {
		time: string[];
		wind_speed_10m: number[];
		wind_gusts_10m: number[];
		precipitation: number[];
		precipitation_probability: number[];
		visibility: number[];
		cloud_cover: number[];
		temperature_2m: number[];
	};
}

async function fetchOpenMeteo(lat: number, lng: number): Promise<OpenMeteoResponse> {
	const params = new URLSearchParams({
		latitude: String(lat),
		longitude: String(lng),
		hourly: 'wind_speed_10m,wind_gusts_10m,precipitation,precipitation_probability,visibility,cloud_cover,temperature_2m',
		wind_speed_unit: 'kmh',
		forecast_days: '2',
		timezone: 'auto'
	});

	const resp = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
	if (!resp.ok) {
		throw new Error(`Open-Meteo returned ${resp.status}`);
	}
	return resp.json() as Promise<OpenMeteoResponse>;
}

function parseWeatherData(data: OpenMeteoResponse, nowIso: string): HourlyWeather[] {
	const { time, wind_speed_10m, wind_gusts_10m, precipitation, precipitation_probability, visibility, cloud_cover, temperature_2m } = data.hourly;
	const now = new Date(nowIso).getTime();
	const cutoff = now + 24 * 60 * 60 * 1000;

	const hours: HourlyWeather[] = [];
	for (let i = 0; i < time.length; i++) {
		const t = new Date(time[i]).getTime();
		if (t < now || t > cutoff) continue;
		hours.push({
			time: time[i],
			windSpeed: wind_speed_10m[i] ?? 0,
			windGusts: wind_gusts_10m[i] ?? 0,
			precipitation: precipitation[i] ?? 0,
			precipitationProbability: precipitation_probability[i] ?? 0,
			visibility: visibility[i] ?? 10000,
			cloudCover: cloud_cover[i] ?? 0,
			temperature: temperature_2m[i] ?? 15
		});
		if (hours.length >= 24) break;
	}
	return hours;
}

export const GET: RequestHandler = async ({ url, platform }) => {
	const latStr = url.searchParams.get('lat');
	const lngStr = url.searchParams.get('lng');

	if (!latStr || !lngStr) {
		error(400, 'lat and lng are required');
	}

	const lat = parseFloat(latStr);
	const lng = parseFloat(lngStr);

	if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
		error(400, 'Invalid coordinates');
	}

	const kv = (platform as PlatformEnv)?.env?.DRONE_CACHE;
	const key = cacheKey(lat, lng);
	const nowIso = new Date().toISOString();

	// Try cache first
	let weatherData: OpenMeteoResponse | null = null;
	if (kv) {
		try {
			const cached = await kv.get(key, 'json') as OpenMeteoResponse | null;
			if (cached) weatherData = cached;
		} catch {
			// ignore cache errors
		}
	}

	// Fetch fresh if no cache hit
	if (!weatherData) {
		weatherData = await fetchOpenMeteo(lat, lng);
		if (kv) {
			try {
				await kv.put(key, JSON.stringify(weatherData), { expirationTtl: 1800 }); // 30 min TTL
			} catch {
				// ignore cache write errors
			}
		}
	}

	const hourlyWeather = parseWeatherData(weatherData, nowIso);
	const scores: HourScore[] = hourlyWeather.map((w) => scoreHour(w, lat, lng, DEFAULT_SCORING_SETTINGS));
	const bestWindow = findBestWindow(scores);

	const response: ForecastResponse = {
		location: { lat, lng },
		scores,
		bestWindow,
		generatedAt: nowIso
	};

	return json(response, {
		headers: {
			'Cache-Control': 'public, max-age=900' // 15 min browser cache
		}
	});
};
