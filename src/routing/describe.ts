import type { Coordinate } from 'ol/coordinate'

import type { LineDefinition, LineId } from '@/data/lines'
import type { ResolvedLine } from '@/network/lines'
import type { ResolvedStop } from '@/network/stops'

import { distanceMeters } from '@/network/geometry'
import { itemAt } from '@/network/graph'
import { formatDistance, type RoutePoint } from '@/network/routePoints'

import type { Route } from './route'

export interface LegDescription {
	readonly line: LineDefinition
	/** Where the leg starts, with its preposition: "von Wik" or "vom Startpunkt". */
	readonly from: string
	/** Where the leg ends, with its preposition: "bis Karlstal" or "bis zum Zielpunkt". */
	readonly to: string
	readonly distance: string
}

export interface RouteDescription {
	/** For example "6,4 km, 1 Umstieg". */
	readonly summary: string
	/** One sentence for screen readers, for example "Linie 2 von Wik bis Karlstal, dann Linie 3 bis Mettenhof." */
	readonly sentence: string
	readonly legs: readonly LegDescription[]
	/** Names of the start, each change and the destination; a point chosen on the map is "Startpunkt" or "Zielpunkt". */
	readonly waypoints: readonly string[]
	/** Number of changes. */
	readonly changes: number
}

function describeChanges (changes: number): string {
	if (changes === 0) {
		return 'ohne Umstieg'
	}
	return changes === 1 ? '1 Umstieg' : `${String(changes)} Umstiege`
}

/** A stop this close to a change, served by both lines, is where the change happens. */
const AT_CHANGE_METERS = 30

function nearestStop (stops: readonly ResolvedStop[], coordinate: Coordinate): { stop: ResolvedStop, meters: number } | undefined {
	let best: { stop: ResolvedStop, meters: number } | undefined
	for (const stop of stops) {
		const meters = distanceMeters(stop.coordinate, coordinate)
		if (!best || meters < best.meters) {
			best = { stop, meters }
		}
	}
	return best
}

/**
 * The name of a change: the stop there, if both lines serve it (see changeAtStops). A change at a junction
 * without such a stop is named after the nearest stop of each line, as in "Andreas-Gayk-Straße / Ziegelteich".
 */
function changeName (stops: readonly ResolvedStop[], coordinate: Coordinate, from: LineId, to: LineId): string {
	const shared = nearestStop(stops.filter(stop => stop.lineIds.includes(from) && stop.lineIds.includes(to)), coordinate)
	if (shared && shared.meters < AT_CHANGE_METERS) {
		return shared.stop.definition.name
	}
	const fromStop = nearestStop(stops.filter(stop => stop.lineIds.includes(from)), coordinate)?.stop.definition.name
	const toStop = nearestStop(stops.filter(stop => stop.lineIds.includes(to)), coordinate)?.stop.definition.name
	if (!fromStop || !toStop) {
		return 'unbenannter Punkt'
	}
	return fromStop === toStop ? fromStop : `${fromStop} / ${toStop}`
}

/**
 * Names the legs of a route: stops by their names, the changes by the stop where they happen. A point
 * chosen on the map is "Startpunkt" or "Zielpunkt" here; where it lies stands in the form and above its
 * marker, and would make the sentences hard to follow.
 */
export function describeRoute (route: Route, start: RoutePoint, destination: RoutePoint, lines: readonly ResolvedLine[], stops: readonly ResolvedStop[]): RouteDescription {
	const changeNames = route.legs.slice(0, -1).map((leg, index) =>
		changeName(stops, itemAt(leg.coordinates, leg.coordinates.length - 1), leg.lineId, itemAt(route.legs, index + 1).lineId))
	const froms = [start.kind === 'point' ? 'vom Startpunkt' : `von ${start.name}`, ...changeNames.map(name => `von ${name}`)]
	const tos = [...changeNames.map(name => `bis ${name}`), destination.kind === 'point' ? 'bis zum Zielpunkt' : `bis ${destination.name}`]
	const legs = route.legs.map((leg, index) => {
		const line = lines.find(candidate => candidate.definition.id === leg.lineId)
		if (!line) {
			throw new Error(`Unbekannte Linie ${leg.lineId}.`)
		}
		return { line: line.definition, from: itemAt(froms, index), to: itemAt(tos, index), distance: formatDistance(leg.lengthMeters) }
	})
	const sentence = legs.map((leg, index) => index === 0 ? `${leg.line.name} ${leg.from} ${leg.to}` : `dann ${leg.line.name} ${leg.to}`).join(', ')
	const changes = route.legs.length - 1
	const waypoints = [start.kind === 'point' ? 'Startpunkt' : start.name, ...changeNames, destination.kind === 'point' ? 'Zielpunkt' : destination.name]
	return { summary: `${formatDistance(route.lengthMeters)}, ${describeChanges(changes)}`, sentence: `${sentence}.`, legs, waypoints, changes }
}
