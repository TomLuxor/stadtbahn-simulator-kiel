import type { Coordinate } from 'ol/coordinate'

import { describe, expect, it } from 'vitest'

import { lines, network, placeById, places } from '@/network/__tests__/kielNetwork'
import { distanceMeters, polylineLengthMeters } from '@/network/geometry'
import { itemAt } from '@/network/graph'

import { changeAtStops } from '../changes'
import { nextStop, stopsAlong } from '../ride'
import { findRoute, type Route } from '../route'

function routeBetween (from: string, to: string): Route {
	const route = findRoute(network, lines, placeById(from).coordinate, placeById(to).coordinate)
	if (!route) {
		throw new Error(`No route from ${from} to ${to}.`)
	}
	return route
}

const last = (coordinates: readonly Coordinate[]): Coordinate => itemAt(coordinates, coordinates.length - 1)

describe('changing at a stop', () => {
	it('moves the change from the junction back to the last stop both lines serve: Karlstal', () => {
		const junction = routeBetween('rungholtplatz', 'krooger-kamp')
		const route = changeAtStops(junction, places)
		expect(route.legs.map(leg => leg.lineId)).toEqual(['1', '2'])
		const change = last(itemAt(route.legs, 0).coordinates)
		expect(distanceMeters(change, placeById('karlstal').coordinate)).toBeLessThan(1)
		expect(distanceMeters(last(itemAt(junction.legs, 0).coordinates), placeById('karlstal').coordinate)).toBeGreaterThan(1)
	})

	it('keeps the route the same length and without gaps', () => {
		const junction = routeBetween('rungholtplatz', 'krooger-kamp')
		const route = changeAtStops(junction, places)
		expect(route.lengthMeters).toBeCloseTo(junction.lengthMeters, 3)
		expect(itemAt(route.legs, 1).coordinates[0]).toEqual(last(itemAt(route.legs, 0).coordinates))
		for (const leg of route.legs) {
			expect(leg.lengthMeters).toBeCloseTo(polylineLengthMeters(leg.coordinates), 6)
		}
	})

	it('leaves a change at a junction where the two lines share no stop on the way', () => {
		const junction = routeBetween('wik-kanal', 'juetlandring')
		expect(changeAtStops(junction, places)).toEqual(junction)
	})

	it('leaves a route without a change as it is', () => {
		const route = routeBetween('wik-kanal', 'belvedere')
		expect(changeAtStops(route, places)).toEqual(route)
	})
})

describe('stops along a route', () => {
	it('lists the stops in the order of travel, start and destination included', () => {
		const stops = stopsAlong(routeBetween('wik-kanal', 'belvedere'), places)
		expect(stops.map(stop => stop.name)).toEqual(['Wik Kanal', 'Auberg', 'Elendsredder', 'Wik Kinderbücherei', 'Belvedere'])
		expect(stops[0]?.meters).toBeLessThan(1)
	})

	it('lists the stop of a change once, and the stops of both lines', () => {
		const route = changeAtStops(routeBetween('rungholtplatz', 'krooger-kamp'), places)
		const names = stopsAlong(route, places).map(stop => stop.name)
		expect(names.filter(name => name === 'Karlstal')).toHaveLength(1)
		expect(names.slice(0, 2)).toEqual(['Rungholtplatz', 'Sylter Bogen'])
		expect(names.slice(-2)).toEqual(['Illerweg', 'Krooger Kamp'])
	})

	it('names the next stop ahead of the vehicle, and none after the last', () => {
		const route = routeBetween('wik-kanal', 'belvedere')
		const stops = stopsAlong(route, places)
		expect(nextStop(stops, 0)?.name).toBe('Auberg')
		const auberg = stops[1]?.meters ?? 0
		// Standing at a stop, the next one is the stop after it.
		expect(nextStop(stops, auberg)?.name).toBe('Elendsredder')
		expect(nextStop(stops, auberg - 10)?.name).toBe('Auberg')
		expect(nextStop(stops, route.lengthMeters)).toBeUndefined()
	})
})
