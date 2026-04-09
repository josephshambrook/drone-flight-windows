import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { GeocodeResponse } from '$lib/types';

interface CloudflareEnv {
	DRONE_CACHE?: KVNamespace;
}

interface PlatformEnv {
	env?: CloudflareEnv;
}

function cacheKey(lat: number, lng: number): string {
	return `geocode:${lat.toFixed(3)}:${lng.toFixed(3)}`;
}

interface NominatimResponse {
	display_name?: string;
	address?: {
		village?: string;
		town?: string;
		city?: string;
		county?: string;
		state?: string;
		country?: string;
	};
	error?: string;
}

async function fetchNominatim(lat: number, lng: number): Promise<GeocodeResponse> {
	const params = new URLSearchParams({
		lat: String(lat),
		lon: String(lng),
		format: 'json',
		addressdetails: '1',
		zoom: '14'
	});

	const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
		headers: {
			'User-Agent': 'DroneWindow/1.0 (drone flight planning app)'
		}
	});

	if (!resp.ok) {
		throw new Error(`Nominatim returned ${resp.status}`);
	}

	const data = await resp.json() as NominatimResponse;

	if (data.error) {
		return { placeName: 'Unknown location', displayName: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
	}

	const addr = data.address ?? {};
	const locality = addr.village ?? addr.town ?? addr.city ?? addr.county ?? addr.state ?? '';
	const country = addr.country ?? '';
	const placeName = locality || country || 'Unknown location';
	const displayName = data.display_name ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

	return { placeName, displayName };
}

export const GET: RequestHandler = async ({ url, platform }) => {
	const latStr = url.searchParams.get('lat');
	const lngStr = url.searchParams.get('lng');

	if (!latStr || !lngStr) {
		error(400, 'lat and lng are required');
	}

	const lat = parseFloat(latStr);
	const lng = parseFloat(lngStr);

	if (isNaN(lat) || isNaN(lng)) {
		error(400, 'Invalid coordinates');
	}

	const kv = (platform as PlatformEnv)?.env?.DRONE_CACHE;
	const key = cacheKey(lat, lng);

	// Try cache (24h TTL)
	if (kv) {
		try {
			const cached = await kv.get(key, 'json') as GeocodeResponse | null;
			if (cached) return json(cached);
		} catch {
			// ignore
		}
	}

	const result = await fetchNominatim(lat, lng);

	if (kv) {
		try {
			await kv.put(key, JSON.stringify(result), { expirationTtl: 86400 }); // 24h TTL
		} catch {
			// ignore
		}
	}

	return json(result);
};
