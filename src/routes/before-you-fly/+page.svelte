<script lang="ts">
	// No script needed
</script>

<svelte:head>
	<title>Before You Fly — DroneWindow</title>
</svelte:head>

<div class="h-full overflow-y-auto bg-slate-950">
	<div class="max-w-2xl mx-auto px-4 py-8 space-y-8">
		<!-- Header -->
		<div class="space-y-2">
			<div class="flex items-center gap-3">
				<a href="/" aria-label="Back to map" class="text-slate-500 hover:text-slate-300 transition-colors">
					<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
					</svg>
				</a>
				<h1 class="text-xl font-bold text-white">Before You Fly</h1>
			</div>
			<p class="text-sm text-slate-400 leading-relaxed">
				Flying a drone in the UK is regulated by the Civil Aviation Authority (CAA).
				Before every flight, you must check all of the following.
			</p>
		</div>

		<!-- Legal requirements -->
		<section class="space-y-4">
			<h2 class="text-base font-semibold text-white flex items-center gap-2">
				<span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 text-xs flex items-center justify-center font-bold">1</span>
				UK Legal Requirements
			</h2>
			<div class="card p-5 space-y-3 text-sm text-slate-300">
				<div class="flex items-start gap-3">
					<svg class="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
					</svg>
					<div>
						<p class="font-medium text-white">Operator ID + Flyer ID</p>
						<p class="text-slate-400 text-xs mt-0.5">You must register as a drone operator and complete the online theory test to get your Flyer ID. Required for drones weighing 250g or more.</p>
					</div>
				</div>
				<div class="flex items-start gap-3">
					<svg class="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
					</svg>
					<div>
						<p class="font-medium text-white">Maximum altitude: 120 metres (400 ft)</p>
						<p class="text-slate-400 text-xs mt-0.5">You must not fly above 120m above the ground unless you have specific authorisation.</p>
					</div>
				</div>
				<div class="flex items-start gap-3">
					<svg class="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
					</svg>
					<div>
						<p class="font-medium text-white">Visual Line of Sight (VLOS)</p>
						<p class="text-slate-400 text-xs mt-0.5">Keep your drone within your direct unaided visual line of sight at all times. You must be able to see it clearly enough to maintain safe flight.</p>
					</div>
				</div>
				<div class="flex items-start gap-3">
					<svg class="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
					</svg>
					<div>
						<p class="font-medium text-white">Distance from people and property</p>
						<p class="text-slate-400 text-xs mt-0.5">Keep at least 50m away from uninvolved people, vehicles, and structures. In the A3 category, 150m from residential, commercial, and industrial areas.</p>
					</div>
				</div>
				<div class="flex items-start gap-3">
					<svg class="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
					</svg>
					<div>
						<p class="font-medium text-white">No flying near airports / aerodromes</p>
						<p class="text-slate-400 text-xs mt-0.5">Do not fly within an airport's Flight Restriction Zone (FRZ) without permission from the aerodrome. The FRZ extends 5km around most aerodromes.</p>
					</div>
				</div>
			</div>
		</section>

		<!-- Essential checks -->
		<section class="space-y-4">
			<h2 class="text-base font-semibold text-white flex items-center gap-2">
				<span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 text-xs flex items-center justify-center font-bold">2</span>
				Essential Pre-Flight Checks
			</h2>
			<div class="card p-5 space-y-3 text-sm text-slate-300">
				<p class="text-xs text-slate-500 uppercase tracking-wide font-semibold">Always check before every flight</p>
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
					<div class="flex items-start gap-3">
						<input type="checkbox" class="mt-0.5 accent-sky-500 w-4 h-4 flex-shrink-0" />
						<span class="text-sm">{check}</span>
					</div>
				{/each}
			</div>
		</section>

		<!-- Useful links -->
		<section class="space-y-4">
			<h2 class="text-base font-semibold text-white flex items-center gap-2">
				<span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 text-xs flex items-center justify-center font-bold">3</span>
				Official Resources
			</h2>
			<div class="card divide-y divide-slate-800">
				{#each [
					{
						title: 'CAA Drone Registration',
						desc: 'Register as an Operator and get your Flyer ID',
						url: 'https://register-drones.caa.co.uk/'
					},
					{
						title: 'CAA Drone Code',
						desc: 'Official rules and guidance for drone flyers in the UK',
						url: 'https://www.caa.co.uk/drones'
					},
					{
						title: 'NATS Drone Assist',
						desc: 'Real-time airspace mapping and restriction alerts (app available)',
						url: 'https://dronesafe.uk/drone-assist/'
					},
					{
						title: 'NATS NOTAMs',
						desc: 'Notices to Airmen — temporary restrictions and hazards',
						url: 'https://nats-uk.ead-it.com/cms-nats/opencms/en/Publications/NOTAMs/'
					},
					{
						title: 'OpenAIP Airspace Charts',
						desc: 'Interactive airspace maps for the UK and Europe',
						url: 'https://www.openaip.net/'
					}
				] as link}
					<a
						href={link.url}
						target="_blank"
						rel="noopener noreferrer"
						class="flex items-center gap-4 p-4 hover:bg-slate-800/50 transition-colors group"
					>
						<div class="flex-1 min-w-0">
							<p class="text-sm font-medium text-white group-hover:text-sky-400 transition-colors">{link.title}</p>
							<p class="text-xs text-slate-500 mt-0.5">{link.desc}</p>
						</div>
						<svg class="w-4 h-4 text-slate-600 group-hover:text-slate-400 flex-shrink-0 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
							<path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
						</svg>
					</a>
				{/each}
			</div>
		</section>

		<!-- Disclaimer -->
		<div class="rounded-xl bg-amber-950/30 border border-amber-800/50 p-4 text-xs text-amber-300/80 leading-relaxed">
			<strong class="text-amber-300">Disclaimer:</strong> DroneWindow is an advisory tool only. Weather conditions, airspace classifications, and regulations can change at any time. It is your sole responsibility to ensure compliance with all applicable laws and regulations before flying. This app does not replace official pre-flight checks.
		</div>
	</div>
</div>
