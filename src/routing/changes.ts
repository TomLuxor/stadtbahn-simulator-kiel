import type { ResolvedStop } from '@/network/stops'

import { closestPosition, polylineLengthMeters, positionIndex, subPolyline } from '@/network/geometry'
import { itemAt } from '@/network/graph'

import type { Route, RouteLeg } from './route'

/** A stop lies on a leg if it comes this close; on a shared track the lines have the same coordinates. */
const ON_LEG_METERS = 1

/** A leg shorter than this after moving the change would be no leg at all: the change is at the stop already. */
const MIN_LEG_METERS = 1

/** The position of the last stop on `leg` that both lines serve, as a fractional vertex index; undefined if there is none. */
function lastSharedStop (leg: RouteLeg, next: RouteLeg, stops: readonly ResolvedStop[]): number | undefined {
	let last: number | undefined
	for (const stop of stops) {
		if (!stop.lineIds.includes(leg.lineId) || !stop.lineIds.includes(next.lineId)) {
			continue
		}
		const position = closestPosition(leg.coordinates, stop.coordinate)
		if (position.distanceMeters <= ON_LEG_METERS && (last === undefined || positionIndex(position) > last)) {
			last = positionIndex(position)
		}
	}
	return last
}

/**
 * Moves every change back to the last stop before it that both lines serve. The route finder changes where
 * the first line turns off, at a junction, but passengers change at a stop. The second line runs from that
 * stop to the junction too (the track is a tree, so two lines share one stretch at most), and the number of
 * changes stays the same. Where the two lines share no stop on the leg, the change stays at the junction.
 */
export function changeAtStops (route: Route, stops: readonly ResolvedStop[]): Route {
	const legs = [...route.legs]
	for (let index = 0; index < legs.length - 1; index++) {
		const leg = itemAt(legs, index)
		const next = itemAt(legs, index + 1)
		const stop = lastSharedStop(leg, next, stops)
		if (stop === undefined) {
			continue
		}
		const before = subPolyline(leg.coordinates, 0, stop)
		const after = subPolyline(leg.coordinates, stop, leg.coordinates.length - 1)
		const beforeMeters = polylineLengthMeters(before)
		if (beforeMeters < MIN_LEG_METERS || polylineLengthMeters(after) < MIN_LEG_METERS) {
			continue
		}
		// The end of the leg is the first coordinate of the next one.
		const nextCoordinates = [...after, ...next.coordinates.slice(1)]
		legs[index] = { ...leg, coordinates: before, lengthMeters: beforeMeters }
		legs[index + 1] = { ...next, coordinates: nextCoordinates, lengthMeters: polylineLengthMeters(nextCoordinates) }
	}
	return { legs, lengthMeters: legs.reduce((sum, leg) => sum + leg.lengthMeters, 0) }
}
