<script lang="ts">
	// No script needed
</script>

<svelte:head>
	<title>Before You Fly — DroneWindow</title>
</svelte:head>

<div class="page">
	<div class="content">
		<!-- Header -->
		<div class="page-header">
			<a href="/" aria-label="Back to map" class="back-link">
				<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
				</svg>
			</a>
			<h1>Before You Fly</h1>
		</div>
		<p class="page-subtitle">
			Flying a drone in the UK is regulated by the Civil Aviation Authority (CAA).
			Before every flight, you must check all of the following.
		</p>

		<!-- Legal requirements -->
		<section class="section">
			<h2 class="section-heading">
				<span class="section-number" aria-hidden="true">1</span>
				UK Legal Requirements
			</h2>
			<div class="card requirement-card">
				{#each [
					{
						icon: 'check',
						title: 'Operator ID + Flyer ID',
						desc: 'You must register as a drone operator and complete the online theory test to get your Flyer ID. Required for drones weighing 250g or more.'
					},
					{
						icon: 'check',
						title: 'Maximum altitude: 120 metres (400 ft)',
						desc: 'You must not fly above 120m above the ground unless you have specific authorisation.'
					},
					{
						icon: 'check',
						title: 'Visual Line of Sight (VLOS)',
						desc: 'Keep your drone within your direct unaided visual line of sight at all times.'
					},
					{
						icon: 'check',
						title: 'Distance from people and property',
						desc: 'Keep at least 50m away from uninvolved people, vehicles, and structures.'
					},
					{
						icon: 'warn',
						title: 'No flying near airports / aerodromes',
						desc: 'Do not fly within an airport\'s Flight Restriction Zone (FRZ) without permission. The FRZ extends 5km around most aerodromes.'
					}
				] as item}
					<div class="requirement-item">
						{#if item.icon === 'check'}
							<svg class="item-icon item-icon--check" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
								<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
							</svg>
						{:else}
							<svg class="item-icon item-icon--warn" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
								<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
							</svg>
						{/if}
						<div>
							<p class="item-title">{item.title}</p>
							<p class="item-desc">{item.desc}</p>
						</div>
					</div>
				{/each}
			</div>
		</section>

		<!-- Pre-flight checklist -->
		<section class="section">
			<h2 class="section-heading">
				<span class="section-number" aria-hidden="true">2</span>
				Essential Pre-Flight Checks
			</h2>
			<div class="card checklist-card">
				<p class="checklist-label">Always check before every flight</p>
				{#each [
					'Check NOTAMs for your area on the NATS website',
					'Open the NATS Drone Assist app for real-time restrictions',
					'Verify you are not in a Flight Restriction Zone (FRZ)',
					'Check local bylaws — many parks and areas have drone bans',
					'Confirm weather is within safe limits (this app helps with this)',
					'Ensure drone is registered and Operator ID label is attached',
					'Check battery levels and drone firmware is up to date',
					'Brief any observers and establish emergency procedures'
				] as check}
					<label class="checklist-item">
						<input type="checkbox" />
						<span>{check}</span>
					</label>
				{/each}
			</div>
		</section>

		<!-- Official resources -->
		<section class="section">
			<h2 class="section-heading">
				<span class="section-number" aria-hidden="true">3</span>
				Official Resources
			</h2>
			<div class="card resource-list">
				{#each [
					{ title: 'CAA Drone Registration', desc: 'Register as an Operator and get your Flyer ID', url: 'https://register-drones.caa.co.uk/' },
					{ title: 'CAA Drone Code', desc: 'Official rules and guidance for drone flyers in the UK', url: 'https://www.caa.co.uk/drones' },
					{ title: 'NATS Drone Assist', desc: 'Real-time airspace mapping and restriction alerts', url: 'https://dronesafe.uk/drone-assist/' },
					{ title: 'NATS NOTAMs', desc: 'Notices to Airmen — temporary restrictions and hazards', url: 'https://nats-uk.ead-it.com/cms-nats/opencms/en/Publications/NOTAMs/' },
					{ title: 'OpenAIP Airspace Charts', desc: 'Interactive airspace maps for the UK and Europe', url: 'https://www.openaip.net/' }
				] as link}
					<a href={link.url} target="_blank" rel="noopener noreferrer" class="resource-link">
						<div class="resource-text">
							<p class="resource-title">{link.title}</p>
							<p class="resource-desc">{link.desc}</p>
						</div>
						<svg class="resource-arrow" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
						</svg>
					</a>
				{/each}
			</div>
		</section>

		<!-- Disclaimer -->
		<div class="disclaimer-box">
			<strong>Disclaimer:</strong> DroneWindow is an advisory tool only. Weather conditions,
			airspace classifications, and regulations can change at any time. It is your sole
			responsibility to ensure compliance with all applicable laws and regulations before flying.
			This app does not replace official pre-flight checks.
		</div>
	</div>
</div>

<style>
	.page {
		height: 100%;
		overflow-y: auto;
		background-color: var(--surface-base);
	}

	.content {
		max-width: 42rem;
		margin-inline: auto;
		padding: var(--space-8) var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-8);
	}

	/* Page header */
	.page-header {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.back-link {
		color: var(--text-faint);
		transition: color var(--duration-fast);
		display: flex;

		& svg { width: 1.25rem; height: 1.25rem; }
		&:hover { color: var(--text-secondary); }
	}

	h1 {
		font-size: var(--text-xl);
		font-weight: var(--font-bold);
		color: var(--text-primary);
	}

	.page-subtitle {
		font-size: var(--text-sm);
		color: var(--text-muted);
		line-height: var(--leading-relaxed);
		margin-top: calc(var(--space-2) * -1); /* tighten gap from header */
	}

	/* Sections */
	.section {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.section-heading {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-base);
		font-weight: var(--font-semibold);
		color: var(--text-primary);
	}

	.section-number {
		width: 1.5rem;
		height: 1.5rem;
		border-radius: var(--radius-full);
		background-color: color-mix(in srgb, var(--brand) 20%, transparent);
		color: var(--brand);
		font-size: var(--text-xs);
		font-weight: var(--font-bold);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	/* Requirement card */
	.requirement-card {
		padding: var(--space-5);
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		font-size: var(--text-sm);
		color: var(--text-secondary);
	}

	.requirement-item {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
	}

	.item-icon {
		width: 1rem;
		height: 1rem;
		flex-shrink: 0;
		margin-top: 0.125rem;

		&.item-icon--check { color: var(--score-good-text); }
		&.item-icon--warn  { color: var(--color-amber-400); }
	}

	.item-title {
		font-weight: var(--font-medium);
		color: var(--text-primary);
	}

	.item-desc {
		font-size: var(--text-xs);
		color: var(--text-muted);
		margin-top: var(--space-0-5);
		line-height: var(--leading-relaxed);
	}

	/* Checklist */
	.checklist-card {
		padding: var(--space-5);
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	.checklist-label {
		font-size: var(--text-xs);
		font-weight: var(--font-semibold);
		color: var(--text-faint);
		text-transform: uppercase;
		letter-spacing: var(--tracking-wide);
	}

	.checklist-item {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		cursor: pointer;
		font-size: var(--text-sm);
		color: var(--text-secondary);

		& input { margin-top: 0.125rem; }
	}

	/* Resource list */
	.resource-list {
		overflow: hidden;

		& > * + * {
			border-top: 1px solid var(--border-subtle);
		}
	}

	.resource-link {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		padding: var(--space-4);
		transition: background-color var(--duration-fast);

		&:hover {
			background-color: color-mix(in srgb, var(--surface-overlay) 50%, transparent);

			& .resource-title { color: var(--brand-hover); }
			& .resource-arrow { color: var(--text-muted); }
		}
	}

	.resource-text { flex: 1; min-width: 0; }

	.resource-title {
		font-size: var(--text-sm);
		font-weight: var(--font-medium);
		color: var(--text-primary);
		transition: color var(--duration-fast);
	}

	.resource-desc {
		font-size: var(--text-xs);
		color: var(--text-faint);
		margin-top: var(--space-0-5);
	}

	.resource-arrow {
		width: 1rem;
		height: 1rem;
		flex-shrink: 0;
		color: var(--text-faint);
		transition: color var(--duration-fast);
	}

	/* Disclaimer box */
	.disclaimer-box {
		border-radius: var(--radius-xl);
		background-color: color-mix(in srgb, var(--color-amber-950, #1c1400) 30%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-amber-800, #854d0e) 50%, transparent);
		padding: var(--space-4);
		font-size: var(--text-xs);
		color: color-mix(in srgb, var(--color-amber-300) 80%, transparent);
		line-height: var(--leading-relaxed);

		& strong { color: var(--color-amber-300); }
	}
</style>
