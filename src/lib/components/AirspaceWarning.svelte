<script lang="ts">
	import type { AirspaceResponse } from '$lib/types';

	export let airspace: AirspaceResponse | null = null;
	export let loading = false;
</script>

{#if loading}
	<div class="card p-3 flex items-center gap-2 text-sm text-slate-400">
		<svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
			<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
			<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
		</svg>
		Checking airspace…
	</div>
{:else if airspace?.pinInFrz}
	<div class="rounded-xl border border-red-500 bg-red-950/50 p-4 space-y-2">
		<div class="flex items-start gap-3">
			<svg class="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
			</svg>
			<div>
				<p class="font-semibold text-red-300 text-sm">Flight Restriction Zone</p>
				<p class="text-red-400 text-xs mt-1 leading-relaxed">
					This location is within a Flight Restriction Zone. You must not fly here without
					specific permission from the relevant authority.
					{#if airspace.nearestZone}
						<strong class="text-red-300">{airspace.nearestZone.name}</strong>
						({airspace.nearestZone.lowerLimit} – {airspace.nearestZone.upperLimit})
					{/if}
				</p>
			</div>
		</div>
	</div>
{:else if airspace?.pinInControlled}
	<div class="rounded-xl border border-orange-500 bg-orange-950/50 p-4 space-y-2">
		<div class="flex items-start gap-3">
			<svg class="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
			</svg>
			<div>
				<p class="font-semibold text-orange-300 text-sm">Controlled Airspace</p>
				<p class="text-orange-400 text-xs mt-1 leading-relaxed">
					This location is within controlled airspace. You may need ATC permission to fly.
					Check the NATS Drone Assist app for current restrictions.
					{#if airspace.nearestZone}
						<strong class="text-orange-300">{airspace.nearestZone.name}</strong>
						({airspace.nearestZone.lowerLimit} – {airspace.nearestZone.upperLimit})
					{/if}
				</p>
			</div>
		</div>
	</div>
{:else if airspace?.pinInDanger}
	<div class="rounded-xl border border-yellow-500 bg-yellow-950/50 p-4">
		<div class="flex items-start gap-3">
			<svg class="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
			</svg>
			<div>
				<p class="font-semibold text-yellow-300 text-sm">Danger / Restricted Area</p>
				<p class="text-yellow-400 text-xs mt-1 leading-relaxed">
					This location is within a danger or temporarily restricted area. Check for
					active restrictions before flying.
					{#if airspace.nearestZone}
						<strong class="text-yellow-300">{airspace.nearestZone.name}</strong>
						({airspace.nearestZone.lowerLimit} – {airspace.nearestZone.upperLimit})
					{/if}
				</p>
			</div>
		</div>
	</div>
{:else if airspace}
	<div class="card p-3 flex items-center gap-2 text-sm text-slate-400">
		<svg class="w-4 h-4 text-green-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
		</svg>
		No known flight restrictions at this location
	</div>
{/if}
