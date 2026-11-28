<script setup lang="ts">
defineProps<{
	/** The message; undefined while there is nothing to tell. */
	message: string | undefined
	/** What caused it, in front of the message; only for screen readers on narrow phones, where the notice would cover the map. */
	cause?: string
}>()

const emit = defineEmits<{
	/** "Erneut versuchen" was pressed. */
	retry: []
}>()
</script>

<template>
	<!--
		A service the map draws on failed, but the map works on: in the overlay at the top of the map (MapView.vue).
		Always in the page, so that screen readers hear the message when it appears or changes.
	-->
	<div
		class="map-notice"
		:class="{ 'app-visually-hidden': message === undefined }"
	>
		<span
			v-if="message !== undefined"
			class="kern-icon kern-icon--warning map-notice__icon"
			aria-hidden="true"
		/>
		<p
			class="map-notice__message"
			role="status"
		>
			<span
				v-if="message !== undefined && cause"
				class="kern-sr-only-mobile"
			>{{ cause }}</span> {{ message ?? '' }}
		</p>
		<!-- Only the icon on narrow phones (KERN's kern-sr-only-mobile), where the notice would cover the map. -->
		<button
			v-if="message !== undefined"
			class="kern-btn kern-btn--secondary kern-btn--small map-notice__retry"
			type="button"
			@click="emit('retry')"
		>
			<span
				class="kern-icon kern-icon--autorenew"
				aria-hidden="true"
			/>
			<span class="kern-label kern-sr-only-mobile">Erneut versuchen</span>
		</button>
	</div>
</template>

<style scoped>
/*
 * Like the status bar of the page, with the warning color of KERN: the map works, only a part of it is missing or
 * out of date. One row and the size of messages (14 px), so that it covers little of the map.
 */
.map-notice {
	display: flex;
	gap: var(--kern-metric-space-small);
	align-items: center;
	max-width: 100%;
	padding: var(--kern-metric-space-x-small) var(--kern-metric-space-small);
	color: var(--kern-color-layout-text-default);
	background: var(--kern-color-feedback-warning-background);
	border: var(--kern-metric-border-width-light) solid var(--kern-color-layout-border);
	border-left: var(--kern-metric-border-width-bold) solid var(--kern-color-feedback-warning);
	border-radius: var(--kern-metric-border-radius-default);
	box-shadow: var(--kern-shadow-elevation-low);
	pointer-events: auto;
}

.map-notice__message {
	flex: 1 1 auto;
	margin: 0;
	font-size: var(--kern-font-size-14);
}

.map-notice__retry {
	flex: none;
	margin: 0;
}

/* KERN colors its icons with a token it defines only inside its layer containers. */
.map-notice__icon {
	margin: 0;
	background-color: var(--kern-color-layout-text-default);
}
</style>
