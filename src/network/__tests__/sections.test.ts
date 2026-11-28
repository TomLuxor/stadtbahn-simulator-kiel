import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MAP_PROJECTION } from '@/map/config'

import { loadSections } from '../sections'

const copy = readFileSync(new URL('../../data/trassenabschnitte.geojson', import.meta.url), 'utf8')

/** Answers like the browser: the WFS (its URL holds "WFSServer") with `wfs`, everything else with the copy. */
function stubFetch (wfs: () => Promise<Response>, snapshot = () => Promise.resolve(new Response(copy))) {
	const fetch = vi.fn((url: URL | string) => String(url).includes('WFSServer') ? wfs() : snapshot())
	vi.stubGlobal('fetch', fetch)
	return fetch
}

/** A server in maintenance: its page has no CORS header, so the browser reports a network error. */
const unreachable = (): Promise<Response> => Promise.reject(new TypeError('Failed to fetch'))

const answer = (body: string, init?: ResponseInit): Promise<Response> => Promise.resolve(new Response(body, init))

afterEach(() => {
	vi.unstubAllGlobals()
})

describe('loadSections', () => {
	it('takes the sections from the WFS when it answers', async () => {
		const fetch = stubFetch(() => answer(copy))
		const result = await loadSections(MAP_PROJECTION)
		expect(result.source).toBe('wfs')
		expect(result.sections).toHaveLength(16)
		expect(fetch).toHaveBeenCalledTimes(1)
	})

	it('falls back on the copy when the WFS is unreachable', async () => {
		stubFetch(unreachable)
		const result = await loadSections(MAP_PROJECTION)
		expect(result.source).toBe('snapshot')
		expect(result.sections).toHaveLength(16)
	})

	it('falls back on the copy when the WFS answers with an error or something else than GeoJSON', async () => {
		stubFetch(() => answer('', { status: 503 }))
		expect((await loadSections(MAP_PROJECTION)).source).toBe('snapshot')
		stubFetch(() => answer('<html>Derzeit finden Wartungsarbeiten statt.</html>'))
		expect((await loadSections(MAP_PROJECTION)).source).toBe('snapshot')
	})

	it('reports the error of the WFS when the copy fails too', async () => {
		stubFetch(unreachable, () => answer('', { status: 404 }))
		await expect(loadSections(MAP_PROJECTION)).rejects.toThrow('Der Kartenserver der Landeshauptstadt Kiel ist nicht erreichbar.')
	})

	it('does not load the copy for a request cancelled by the caller', async () => {
		const controller = new AbortController()
		const fetch = stubFetch(() => {
			controller.abort()
			return Promise.reject(new DOMException('Aborted', 'AbortError'))
		})
		await expect(loadSections(MAP_PROJECTION, controller.signal)).rejects.toThrow('Aborted')
		expect(fetch).toHaveBeenCalledTimes(1)
	})
})
