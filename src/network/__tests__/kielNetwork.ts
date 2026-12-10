import type { Coordinate } from 'ol/coordinate'

import { readFileSync } from 'node:fs'
import { fromLonLat } from 'ol/proj'

import { LINES } from '@/data/lines'
import { STOPS } from '@/data/stops'
import { MAP_PROJECTION } from '@/map/config'

import { planarDistance } from '../geometry'
import { buildNetwork, itemAt } from '../graph'
import { resolveLine } from '../lines'
import { readSections, sectionParts } from '../sections'
import { resolveStop } from '../stops'

/** Longitude and latitude to map coordinates; at Kiel, 0.001° is about 65 m east-west and 111 m north-south. */
export const at = (lon: number, lat: number): Coordinate => fromLonLat([lon, lat], MAP_PROJECTION)

/** The Kiel network built from the copy of the WFS answer that the app falls back on (14 November 2026), as the app builds it. */
const data: unknown = JSON.parse(readFileSync(new URL('../../data/trassenabschnitte.geojson', import.meta.url), 'utf8'))
export const sections = readSections(data, MAP_PROJECTION)
export const network = buildNetwork(sectionParts(sections))
export const lines = LINES.map(line => resolveLine(network, line))
export const stops = STOPS.map(stop => resolveStop(lines, stop))

/** The coordinate of line 2 farthest from every stop (between Nelkenweg and Weinberg). */
export function farFromStops (): Coordinate {
	const line = itemAt(lines, 1)
	let best = itemAt(line.coordinates, 0)
	let bestDistance = 0
	for (const coordinate of line.coordinates) {
		const distance = Math.min(...stops.map(stop => planarDistance(stop.coordinate, coordinate)))
		if (distance > bestDistance) {
			best = coordinate
			bestDistance = distance
		}
	}
	return best
}

export function stopById (id: string): (typeof stops)[number] {
	const stop = stops.find(candidate => candidate.definition.id === id)
	if (!stop) {
		throw new Error(`No stop ${id}.`)
	}
	return stop
}
