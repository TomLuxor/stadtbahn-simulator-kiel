import type { Coordinate } from 'ol/coordinate'

import { type LineId, LINES } from '@/data/lines'

import type { ResolvedLine } from './lines'

import { distanceMeters, planarDistance } from './geometry'
import { closestOnLines, type LinePosition, type ResolvedStop } from './stops'

/** A click this close to a line, in screen pixels, chooses a point on it; about half a fingertip. */
export const LINE_PICK_PIXELS = 20

/** A click this close to a stop, in screen pixels, chooses the stop instead of a point next to it. */
export const STOP_PICK_PIXELS = 12

/** Start and destination closer than this count as the same point; a ride needs some distance. */
export const MIN_ROUTE_METERS = 50

/** A start or destination: a named stop, or a point chosen on a line on the map. */
export interface RoutePoint {
	readonly kind: 'stop' | 'point'
	/** The stop ID, or an ID made from the coordinate for a point. */
	readonly id: string
	/** Name in the form: the stop name, or "Punkt auf Linie 2" for a point. */
	readonly name: string
	/** For a point: where it lies, for example "340 m von Belvedere entfernt"; shown above its marker on the map. */
	readonly nearby?: string
	/** Point on the network in the map projection. */
	readonly coordinate: Coordinate
	/** Lines passing through the point, in the order of the line list. */
	readonly lineIds: readonly LineId[]
}

/** The name with where the point lies, for screen readers: "Punkt auf Linie 2, 340 m von Belvedere entfernt". */
export function fullName (point: RoutePoint): string {
	return point.nearby ? `${point.name}, ${point.nearby}` : point.name
}

/** "Linie 2", "Linien 1, 2 und 4", or "alle Linien" ("allen Linien" in the dative, as in "auf allen Linien"). */
export function describeLines (lineIds: readonly LineId[], grammaticalCase: 'nominative' | 'dative' = 'nominative'): string {
	const last = lineIds[lineIds.length - 1] ?? ''
	if (lineIds.length <= 1) {
		return `Linie ${last}`
	}
	if (lineIds.length === LINES.length) {
		return grammaticalCase === 'dative' ? 'allen Linien' : 'alle Linien'
	}
	return `Linien ${lineIds.slice(0, -1).join(', ')} und ${last}`
}

const kilometers = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** "340 m" below one kilometer, otherwise "1,2 km". */
export function formatDistance (meters: number): string {
	const rounded = Math.round(meters / 10) * 10
	return rounded < 1000 ? `${String(rounded)} m` : `${kilometers.format(meters / 1000)} km`
}

export function stopPoint (stop: ResolvedStop): RoutePoint {
	return { kind: 'stop', id: stop.definition.id, name: stop.definition.name, coordinate: stop.coordinate, lineIds: stop.lineIds }
}

/** True if a ride from `a` to `b` would go nowhere. */
export function isSamePoint (a: RoutePoint, b: RoutePoint): boolean {
	return a.id === b.id || distanceMeters(a.coordinate, b.coordinate) < MIN_ROUTE_METERS
}

function nearestStop (stops: readonly ResolvedStop[], coordinate: Coordinate, distance: (a: Coordinate, b: Coordinate) => number):
	{ stop: ResolvedStop, distance: number } | undefined {
	let best: { stop: ResolvedStop, distance: number } | undefined
	for (const stop of stops) {
		const candidate = distance(stop.coordinate, coordinate)
		if (!best || candidate < best.distance) {
			best = { stop, distance: candidate }
		}
	}
	return best
}

/** A point on a line, named after the nearest stop on one of its lines, so that the name says where it is. */
function linePoint (position: LinePosition, stops: readonly ResolvedStop[]): RoutePoint {
	const onSameLine = stops.filter(stop => stop.lineIds.some(lineId => position.lineIds.includes(lineId)))
	const nearest = nearestStop(onSameLine.length > 0 ? onSameLine : stops, position.coordinate, distanceMeters)
	const [x = 0, y = 0] = position.coordinate
	return {
		kind: 'point',
		id: `point-${x.toFixed(0)}-${y.toFixed(0)}`,
		name: `Punkt auf ${describeLines(position.lineIds, 'dative')}`,
		...(nearest ? { nearby: `${formatDistance(nearest.distance)} von ${nearest.stop.definition.name} entfernt` } : {}),
		coordinate: position.coordinate,
		lineIds: position.lineIds,
	}
}

/** A stop this close to a point on the network gives the point its name. */
const SAME_STOP_METERS = 30

/** The named stop at a point on the network (map projection), or else the point named after the nearest stop. */
export function routePointAt (lines: readonly ResolvedLine[], stops: readonly ResolvedStop[], coordinate: Coordinate): RoutePoint | undefined {
	const position = closestOnLines(lines, coordinate)
	if (!position) {
		return undefined
	}
	const stop = nearestStop(stops, position.coordinate, distanceMeters)
	return stop && stop.distance < SAME_STOP_METERS ? stopPoint(stop.stop) : linePoint(position, stops)
}

/** The stop whose dot is at `coordinate` on the screen, else the point at `position` on a line. */
function pointNear (position: LinePosition, stops: readonly ResolvedStop[], coordinate: Coordinate, resolution: number): RoutePoint {
	const stop = nearestStop(stops, coordinate, planarDistance)
	if (stop && stop.distance / resolution <= STOP_PICK_PIXELS) {
		return stopPoint(stop.stop)
	}
	return linePoint(position, stops)
}

/**
 * What a click at `coordinate` chooses at the given map resolution: the stop next to the click, else the
 * nearest point on a line, or undefined if the click is too far from every line.
 */
export function pickPoint (lines: readonly ResolvedLine[], stops: readonly ResolvedStop[], coordinate: Coordinate, resolution: number): RoutePoint | undefined {
	const position = closestOnLines(lines, coordinate)
	if (!position || planarDistance(position.coordinate, coordinate) / resolution > LINE_PICK_PIXELS) {
		return undefined
	}
	return pointNear(position, stops, coordinate, resolution)
}

/** The stops at the two ends of a line, in the direction of its route, and how far each is from its end. */
export interface TerminalStops {
	readonly first: { readonly stop: ResolvedStop, readonly meters: number }
	readonly last: { readonly stop: ResolvedStop, readonly meters: number }
}

/**
 * The first and the last stop of a line: the stops of the line closest to its two ends. A line usually runs a
 * little beyond its last stop (up to 83 m; at the Berufsbildungszentrum Gaarden 385 m, where the stop data
 * has no stop).
 */
export function terminalStops (line: ResolvedLine, stops: readonly ResolvedStop[]): TerminalStops | undefined {
	const onLine = stops.filter(stop => stop.lineIds.includes(line.definition.id))
	const first = line.coordinates[0]
	const last = line.coordinates[line.coordinates.length - 1]
	const nearestTo = (end: Coordinate | undefined): { stop: ResolvedStop, meters: number } | undefined => {
		const nearest = end && nearestStop(onLine, end, distanceMeters)
		return nearest && { stop: nearest.stop, meters: nearest.distance }
	}
	const firstStop = nearestTo(first)
	const lastStop = nearestTo(last)
	return firstStop && lastStop ? { first: firstStop, last: lastStop } : undefined
}

/** Start and destination at the first and the last stop of a line, in the direction of its route: the whole line as a ride. */
export function lineEndPoints (line: ResolvedLine, stops: readonly ResolvedStop[]): { start: RoutePoint, destination: RoutePoint } | undefined {
	const terminal = terminalStops(line, stops)
	return terminal && { start: stopPoint(terminal.first.stop), destination: stopPoint(terminal.last.stop) }
}

/** The line that runs from one of the two points to the other, first stop to last, if there is one. */
export function lineBetween (lines: readonly ResolvedLine[], stops: readonly ResolvedStop[], a: RoutePoint, b: RoutePoint): LineId | undefined {
	return lines.find(line => {
		const terminal = terminalStops(line, stops)
		const first = terminal?.first.stop.definition.id
		const last = terminal?.last.stop.definition.id
		return (first === a.id && last === b.id) || (first === b.id && last === a.id)
	})?.definition.id
}

/**
 * Where a start or destination dragged to `coordinate` goes: onto the nearest line, however far the pointer
 * strays from it, so the marker slides along the line; onto a stop when it passes over the stop's dot.
 */
export function dragPoint (lines: readonly ResolvedLine[], stops: readonly ResolvedStop[], coordinate: Coordinate, resolution: number): RoutePoint | undefined {
	const position = closestOnLines(lines, coordinate)
	return position && pointNear(position, stops, position.coordinate, resolution)
}
