<script lang="ts">
	import type { AirspaceResponse } from '$lib/types';

	export let airspace: AirspaceResponse | null = null;
	export let loading = false;
</script>

{#if loading}
	<div class="card status-row">
		<svg class="spin-icon" fill="none" viewBox="0 0 24 24" aria-hidden="true">
			<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
			<path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
		</svg>
		Checking airspace…
	</div>
{:else if airspace?.pinInFrz}
	<div class="airspace-alert frz">
		<div class="body">
			<svg class="icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
				<path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
			</svg>
			<div>
				<p class="title">Flight Restriction Zone</p>
				<p class="desc">
					This location is within a Flight Restriction Zone. You must not fly here without
					specific permission from the relevant authority.
					{#if airspace.nearestZone}
						<strong>{airspace.nearestZone.name}</strong>
						({airspace.nearestZone.lowerLimit} – {airspace.nearestZone.upperLimit})
					{/if}
				</p>
			</div>
		</div>
	</div>
{:else if airspace?.pinInControlled}
	<div class="airspace-alert controlled">
		<div class="body">
			<svg class="icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
				<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
			</svg>
			<div>
				<p class="title">Controlled Airspace</p>
				<p class="desc">
					This location is within controlled airspace. You may need ATC permission to fly.
					Check the NATS Drone Assist app for current restrictions.
					{#if airspace.nearestZone}
						<strong>{airspace.nearestZone.name}</strong>
						({airspace.nearestZone.lowerLimit} – {airspace.nearestZone.upperLimit})
					{/if}
				</p>
			</div>
		</div>
	</div>
{:else if airspace?.pinInDanger}
	<div class="airspace-alert danger">
		<div class="body">
			<svg class="icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
				<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
			</svg>
			<div>
				<p class="title">Danger / Restricted Area</p>
				<p class="desc">
					This location is within a danger or temporarily restricted area. Check for
					active restrictions before flying.
					{#if airspace.nearestZone}
						<strong>{airspace.nearestZone.name}</strong>
						({airspace.nearestZone.lowerLimit} – {airspace.nearestZone.upperLimit})
					{/if}
				</p>
			</div>
		</div>
	</div>
{:else if airspace}
	<div class="card status-row">
		<svg class="ok-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
			<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
		</svg>
		No known flight restrictions at this location
	</div>
{/if}

<style>
	.status-row {
		padding: var(--space-3);
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		color: var(--text-muted);
	}

	.spin-icon {
		width: 1rem;
		height: 1rem;
		animation: spin 1s linear infinite;
		flex-shrink: 0;
	}

	.ok-icon {
		width: 1rem;
		height: 1rem;
		color: var(--score-good-text);
		flex-shrink: 0;
	}

	/* Alert base */
	.airspace-alert {
		border-radius: var(--radius-xl);
		border: 1px solid;
		padding: var(--space-4);

		& .body {
			display: flex;
			align-items: flex-start;
			gap: var(--space-3);
		}

		& .icon {
			width: 1.25rem;
			height: 1.25rem;
			flex-shrink: 0;
			margin-top: 0.125rem;
		}

		& .title {
			font-weight: var(--font-semibold);
			font-size: var(--text-sm);
		}

		& .desc {
			font-size: var(--text-xs);
			margin-top: var(--space-1);
			line-height: var(--leading-relaxed);
		}

		/* FRZ — red */
		&.frz {
			border-color: var(--color-red-500);
			background-color: color-mix(in srgb, var(--color-red-950) 50%, transparent);

			& .icon  { color: var(--color-red-400); }
			& .title { color: var(--color-red-300); }
			& .desc  { color: var(--color-red-400); }
			& strong { color: var(--color-red-300); }
		}

		/* Controlled — orange */
		&.controlled {
			border-color: var(--color-orange-500);
			background-color: color-mix(in srgb, var(--color-orange-950) 50%, transparent);

			& .icon  { color: var(--color-orange-400); }
			& .title { color: var(--color-orange-300); }
			& .desc  { color: var(--color-orange-400); }
			& strong { color: var(--color-orange-300); }
		}

		/* Danger — yellow */
		&.danger {
			border-color: var(--color-yellow-500);
			background-color: color-mix(in srgb, var(--color-yellow-950) 50%, transparent);

			& .icon  { color: var(--color-yellow-400); }
			& .title { color: var(--color-yellow-300); }
			& .desc  { color: var(--color-yellow-400); }
			& strong { color: var(--color-yellow-300); }
		}
	}
</style>
