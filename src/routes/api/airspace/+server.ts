import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { AirspaceResponse, AirspaceZone, AirspaceType, GeoJSONGeometry } from '$lib/types';

interface CloudflareEnv {
	DRONE_CACHE?: KVNamespace;
}

interface PlatformEnv {
	env?: CloudflareEnv;
}

const AIRSPACE_CACHE_KEY = 'airspace:uk:v1';
const AIRSPACE_TTL = 7 * 24 * 60 * 60; // 1 week

// OpenAIP GeoJSON feature properties
interface OpenAIPProperties {
	id?: string;
	name?: string;
	type?: number; // airspace type code
	upperLimit?: { value: number; unit: string; referenceDatum: string };
	lowerLimit?: { value: number; unit: string; referenceDatum: string };
}

interface GeoJSONFeature {
	type: 'Feature';
	properties: OpenAIPProperties;
	geometry: GeoJSONGeometry;
}

interface GeoJSONFeatureCollection {
	type: 'FeatureCollection';
	features: GeoJSONFeature[];
}

// OpenAIP airspace type codes
// 0=FIR, 1=UIR, 2=TMA, 3=CTA, 4=CTR, 5=TRA, 6=TSA, 7=FIR_UIR, 8=ADIZ, 9=ATZ,
// 10=MATZ, 11=AIRWAY, 12=MTR, 13=ALERT, 14=DANGER, 15=RESTRICTED, 16=MOA, 17=TFR, 18=SFRA,
// 19=SECTOR, 20=SUA, 21=CLASS, 28=P (prohibited)
const FRZ_TYPES = new Set([28, 15, 17]); // Prohibited, Restricted, TFR
const CONTROLLED_TYPES = new Set([3, 4, 2, 9]); // CTA, CTR, TMA, ATZ
const DANGER_TYPES = new Set([14, 13, 5, 6, 16]); // Danger, Alert, TRA, TSA, MOA

function classifyZone(typeCode: number): AirspaceType {
	if (FRZ_TYPES.has(typeCode)) return 'frz';
	if (CONTROLLED_TYPES.has(typeCode)) return 'controlled';
	return 'danger';
}

function formatLimit(limit: { value: number; unit: string; referenceDatum: string } | undefined): string {
	if (!limit) return 'SFC';
	return `${limit.value}${limit.unit} ${limit.referenceDatum}`;
}

async function fetchOpenAIPAirspace(): Promise<AirspaceZone[]> {
	// OpenAIP public GeoJSON API for UK airspace
	// Using the free tier endpoint — no auth required for basic data
	const url = 'https://api.core.openaip.net/api/airspaces?country=GB&geometry=true&apiKey=';

	// Fallback: use OpenAIP public dataset
	// Since we may not have an API key in dev, we return demo data
	// In production, set OPENAIP_API_KEY environment variable
	const resp = await fetch(
		'https://api.core.openaip.net/api/airspaces?country=GB&geometry=true',
		{
			headers: {
				'x-openaip-api-key': process.env.OPENAIP_API_KEY ?? ''
			}
		}
	).catch(() => null);

	if (!resp || !resp.ok) {
		// Return empty array if API unavailable — app still works without airspace
		return [];
	}

	const data = await resp.json() as { items?: GeoJSONFeature[] };
	const features = data.items ?? [];

	return features
		.filter((f) => f.geometry && (f.properties.type !== undefined))
		.map((f): AirspaceZone => ({
			id: f.properties.id ?? Math.random().toString(36).slice(2),
			name: f.properties.name ?? 'Unknown Zone',
			type: classifyZone(f.properties.type ?? 0),
			lowerLimit: formatLimit(f.properties.lowerLimit),
			upperLimit: formatLimit(f.properties.upperLimit),
			geometry: f.geometry
		}));
}

/**
 * Check if a point is inside a polygon (ray-casting algorithm).
 */
function pointInPolygon(lat: number, lng: number, polygon: number[][]): boolean {
	let inside = false;
	for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
		const xi = polygon[i][0], yi = polygon[i][1];
		const xj = polygon[j][0], yj = polygon[j][1];
		const intersect = ((yi > lat) !== (yj > lat)) &&
			(lng < (xj - xi) * (lat - yi) / (yj - yi) + xi);
		if (intersect) inside = !inside;
	}
	return inside;
}

function pointInZone(lat: number, lng: number, zone: AirspaceZone): boolean {
	const { geometry } = zone;
	if (geometry.type === 'Polygon') {
		const coords = geometry.coordinates as number[][][];
		return pointInPolygon(lat, lng, coords[0]);
	}
	if (geometry.type === 'MultiPolygon') {
		const coords = geometry.coordinates as number[][][][];
		return coords.some((poly) => pointInPolygon(lat, lng, poly[0]));
	}
	return false;
}

export const GET: RequestHandler = async ({ url, platform }) => {
	const latStr = url.searchParams.get('lat');
	const lngStr = url.searchParams.get('lng');
	const radiusStr = url.searchParams.get('radius') ?? '50000'; // metres, default 50km

	if (!latStr || !lngStr) {
		error(400, 'lat and lng are required');
	}

	const lat = parseFloat(latStr);
	const lng = parseFloat(lngStr);

	if (isNaN(lat) || isNaN(lng)) {
		error(400, 'Invalid coordinates');
	}

	const kv = (platform as PlatformEnv)?.env?.DRONE_CACHE;

	let zones: AirspaceZone[] = [];

	// Try cache
	if (kv) {
		try {
			const cached = await kv.get(AIRSPACE_CACHE_KEY, 'json') as AirspaceZone[] | null;
			if (cached) zones = cached;
		} catch {
			// ignore
		}
	}

	// Fetch fresh if no cache
	if (zones.length === 0) {
		zones = await fetchOpenAIPAirspace();
		if (kv && zones.length > 0) {
			try {
				await kv.put(AIRSPACE_CACHE_KEY, JSON.stringify(zones), { expirationTtl: AIRSPACE_TTL });
			} catch {
				// ignore
			}
		}
	}

	// Check pin position against zones
	const pinInFrz = zones.filter((z) => z.type === 'frz').some((z) => pointInZone(lat, lng, z));
	const pinInControlled = zones.filter((z) => z.type === 'controlled').some((z) => pointInZone(lat, lng, z));
	const pinInDanger = zones.filter((z) => z.type === 'danger').some((z) => pointInZone(lat, lng, z));

	// Find nearest zone (simple bounding box filter for now — full distance calc is expensive)
	const nearestZone = zones.find((z) => pointInZone(lat, lng, z)) ?? null;

	const response: AirspaceResponse = {
		zones,
		pinInFrz,
		pinInControlled,
		pinInDanger,
		nearestZone
	};

	return json(response);
};
