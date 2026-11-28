import type { ProjectionLike } from 'ol/proj'

import { onBeforeUnmount, onMounted, readonly, ref, shallowRef } from 'vue'

import { loadSections, type Section, type SectionSource } from '@/network/sections'

export type LoadStatus = 'loading' | 'ready' | 'error'

/** Loads the route sections when the component mounts and keeps the loading state. */
export function useSections (featureProjection: ProjectionLike) {
	// shallowRef: OpenLayers geometries must not be wrapped in deep reactive proxies.
	const sections = shallowRef<readonly Section[]>([])
	const status = ref<LoadStatus>('loading')
	const errorMessage = ref('')
	const source = ref<SectionSource>('wfs')
	/** The WFS is asked again while the copy is shown. */
	const retrying = ref(false)
	let controller: AbortController | undefined

	/**
	 * Starts loading; a running request is cancelled. Errors end up in `status` and `errorMessage`. While the copy of
	 * the WFS is shown, it stays on the map until the WFS answers, so that trying again does not empty the map.
	 */
	function load (): void {
		controller?.abort()
		const current = new AbortController()
		controller = current
		const shown = sections.value.length > 0
		if (shown) {
			retrying.value = true
		} else {
			status.value = 'loading'
		}
		errorMessage.value = ''
		loadSections(featureProjection, current.signal)
			.then(result => {
				// The WFS failed again: the copy is on the map already, and a new one would fit the view to the network again.
				if (shown && result.source === 'snapshot') {
					return
				}
				sections.value = result.sections
				source.value = result.source
				status.value = 'ready'
			})
			.catch((error: unknown) => {
				if (current.signal.aborted || shown) {
					return
				}
				errorMessage.value = error instanceof Error ? error.message : 'Unknown error.'
				status.value = 'error'
			})
			.finally(() => {
				if (!current.signal.aborted) {
					retrying.value = false
				}
			})
	}

	onMounted(load)
	onBeforeUnmount(() => {
		controller?.abort()
	})

	return {
		sections,
		status: readonly(status),
		errorMessage: readonly(errorMessage),
		source: readonly(source),
		retrying: readonly(retrying),
		load,
	}
}
