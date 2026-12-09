import { describe, expect, it } from 'vitest'

import { planarDistance } from '../geometry'
import { closestOnLines } from '../places'
import { describeLines, dragPoint, formatDistance, isSamePoint, LINE_PICK_PIXELS, lineBetween, lineEndPoints, pickPoint, placePoint, terminalStops } from '../routePoints'
import { at, farFromPlaces, lines, placeById, places } from './kielNetwork'

describe('names of points', () => {
	it.each([
		[['2'], 'Linie 2'],
		[['1', '3'], 'Linien 1 und 3'],
		[['1', '2', '4'], 'Linien 1, 2 und 4'],
		[['1', '2', '3', '4'], 'alle Linien'],
	] as const)('describes the lines %j as "%s"', (lineIds, text) => {
		expect(describeLines(lineIds)).toBe(text)
	})

	it('uses the dative after "auf": Punkt auf allen Linien', () => {
		expect(describeLines(['1', '2', '3', '4'], 'dative')).toBe('allen Linien')
	})

	it.each([
		[4, '0 m'],
		[337, '340 m'],
		[996, '1,0 km'],
		[1234, '1,2 km'],
	])('writes %d meters as "%s"', (meters, text) => {
		expect(formatDistance(meters)).toBe(text)
	})
})

describe('choosing a point with a click', () => {
	it('chooses the stop when the click hits its dot', () => {
		const hauptbahnhof = placeById('hauptbahnhof')
		const [x = 0, y = 0] = hauptbahnhof.coordinate
		// 5 pixels next to the place at 2 m per pixel.
		expect(pickPoint(lines, places, [x + 10, y], 2)).toMatchObject({ kind: 'place', id: 'hauptbahnhof' })
	})

	it('chooses a point on the line between stops and names it after the nearest stop on that line', () => {
		const point = pickPoint(lines, places, farFromPlaces(), 1)
		expect(point).toMatchObject({ kind: 'point', lineIds: ['2'] })
		// The point farthest from all stops lies between Nelkenweg and Weinberg.
		expect(point?.name).toBe('Punkt auf Linie 2')
		expect(point?.nearby).toMatch(/^[\d,]+ k?m von (Nelkenweg|Weinberg) entfernt$/)
	})

	it('reaches a line from up to 20 pixels away, at any zoom', () => {
		const click = at(10.10, 54.34)
		const position = closestOnLines(lines, click)
		const distance = position ? planarDistance(position.coordinate, click) : 0
		expect(distance).toBeGreaterThan(0)
		expect(pickPoint(lines, places, click, distance / (LINE_PICK_PIXELS - 1))).toBeDefined()
		expect(pickPoint(lines, places, click, distance / (LINE_PICK_PIXELS + 1))).toBeUndefined()
	})

	it('keeps a dragged point on the nearest line, however far the pointer strays', () => {
		// Away from the line where it is farthest from every stop, so that the point does not drop onto a stop.
		const [x = 0, y = 0] = farFromPlaces()
		const pointer = [x + 200, y + 200]
		const position = closestOnLines(lines, pointer)
		const distance = position ? planarDistance(position.coordinate, pointer) : 0
		// Far beyond the reach of a click.
		const resolution = distance / (LINE_PICK_PIXELS * 10)
		expect(pickPoint(lines, places, pointer, resolution)).toBeUndefined()
		expect(dragPoint(lines, places, pointer, resolution)?.coordinate).toEqual(position?.coordinate)
	})

	it('drops a dragged point onto a stop when it passes over its dot', () => {
		const [x = 0, y = 0] = placeById('hauptbahnhof').coordinate
		expect(dragPoint(lines, places, [x + 10, y], 2)).toMatchObject({ kind: 'place', id: 'hauptbahnhof' })
		expect(dragPoint(lines, places, farFromPlaces(), 1)).toMatchObject({ kind: 'point' })
	})

	it('puts start and destination of a whole line at its first and last stop, in the direction of its route', () => {
		const endsOf = (lineId: string) => {
			const line = lines.find(candidate => candidate.definition.id === lineId)
			return line && lineEndPoints(line, places)
		}
		expect(endsOf('2')).toMatchObject({ start: { kind: 'place', id: 'krooger-kamp' }, destination: { kind: 'place', id: 'wik-kanal' } })
		// Line 4 runs on for 385 m beyond its first stop, to the Berufsbildungszentrum Gaarden.
		expect(endsOf('4')).toMatchObject({ start: { kind: 'place', id: 'am-langsee' }, destination: { kind: 'place', id: 'gurlittplatz' } })
	})

	it('finds the last stop of every line close to its end, except at the Berufsbildungszentrum Gaarden', () => {
		const meters = lines.flatMap(line => {
			const stops = terminalStops(line, places)
			return stops ? [stops.first.meters, stops.last.meters] : []
		})
		expect(meters).toHaveLength(8)
		expect(meters.filter(distance => distance > 100)).toHaveLength(1)
	})

	it('knows which line runs from one stop to the other, first to last, in either direction', () => {
		const wikKanal = placePoint(placeById('wik-kanal'))
		const kroogerKamp = placePoint(placeById('krooger-kamp'))
		expect(lineBetween(lines, places, kroogerKamp, wikKanal)).toBe('2')
		expect(lineBetween(lines, places, wikKanal, kroogerKamp)).toBe('2')
		expect(lineBetween(lines, places, wikKanal, placePoint(placeById('hauptbahnhof')))).toBeUndefined()
	})

	it('treats a start and destination as the same if they are less than 50 m apart', () => {
		const hauptbahnhof = placePoint(placeById('hauptbahnhof'))
		const [x = 0, y = 0] = hauptbahnhof.coordinate
		const near = { ...hauptbahnhof, kind: 'point', id: 'near' } as const
		expect(isSamePoint(hauptbahnhof, hauptbahnhof)).toBe(true)
		// 30 map units are about 18 m on the ground at Kiel.
		expect(isSamePoint(hauptbahnhof, { ...near, coordinate: [x + 30, y] })).toBe(true)
		expect(isSamePoint(hauptbahnhof, placePoint(placeById('karlstal')))).toBe(false)
	})
})
