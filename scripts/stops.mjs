// Turns the planned stops of the City of Kiel (data/haltestellen, a point shapefile in ETRS89 / UTM zone 32N,
// EPSG:25832) into src/data/places.ts. Run it again after replacing the shapefile:
//
//     node scripts/stops.mjs
//
// The shapefile has one point per platform, two per stop, one for each direction. The script merges the two
// into one point in between, which the app later moves onto the nearest line. It also corrects the names
// listed in NAMES and leaves out the stops in WITHOUT_LINE.

import { readFileSync, writeFileSync } from 'node:fs'

const SOURCE = new URL('../data/haltestellen/Haltestellen', import.meta.url)
const TARGET = new URL('../src/data/places.ts', import.meta.url)

/**
 * Names as they are in the shapefile, and as the app shows them: spelling mistakes (both platforms of a stop
 * must have the same name), one working title, and the two stops at Tiefe Allee written alike.
 */
const NAMES = {
	'Dreieckesplatz': 'Dreiecksplatz',
	'Station': 'Stadion',
	'Gurilittplatz': 'Gurlittplatz',
	'Rostkilder Weg': 'Roskilder Weg',
	'Ellerbeker Mark': 'Ellerbeker Markt',
	'Kuckuksweg': 'Kuckucksweg',
	'TKMS - HDW': 'TKMS – HDW',
	'Tiefe Allee Nord': 'Tiefe Allee (Nord)',
	// One stop with two platforms in a row on each side, like a double stop.
	'Andreas-Gayk-Straße A': 'Andreas-Gayk-Straße',
	'Andreas-Gayk-Straße B': 'Andreas-Gayk-Straße',
	// A working title ("transfer point"); the stop lies on Steenbeker Weg (OpenStreetMap).
	'Umsteiger': 'Steenbeker Weg',
}

/**
 * Stops on track that no line of the 2022 route study uses: the branch west of Belvedere to the stadium, and
 * the track south of the KVG depot to Am Brook. The app has no line to them, so it leaves them out.
 */
const WITHOUT_LINE = new Set(['Stadion', 'Am Brook'])

/** Side of the name on the map, where the default (right) would cover a neighboring stop. */
const LABEL_LEFT = new Set([])

/** ETRS89 / UTM zone 32N to longitude and latitude (GRS80; the error is far below a meter). */
function toLonLat (easting, northing) {
	const a = 6378137
	const f = 1 / 298.257222101
	const k0 = 0.9996
	const e2 = f * (2 - f)
	const ep2 = e2 / (1 - e2)
	const x = easting - 500000
	const mu = northing / k0 / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256))
	const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2))
	const phi1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu)
		+ (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu)
		+ 151 * e1 ** 3 / 96 * Math.sin(6 * mu)
		+ 1097 * e1 ** 4 / 512 * Math.sin(8 * mu)
	const sin = Math.sin(phi1)
	const cos = Math.cos(phi1)
	const tan = Math.tan(phi1)
	const c1 = ep2 * cos ** 2
	const t1 = tan ** 2
	const n1 = a / Math.sqrt(1 - e2 * sin ** 2)
	const r1 = a * (1 - e2) / (1 - e2 * sin ** 2) ** 1.5
	const d = x / (n1 * k0)
	const lat = phi1 - n1 * tan / r1 * (d ** 2 / 2
		- (5 + 3 * t1 + 10 * c1 - 4 * c1 ** 2 - 9 * ep2) * d ** 4 / 24
		+ (61 + 90 * t1 + 298 * c1 + 45 * t1 ** 2 - 252 * ep2 - 3 * c1 ** 2) * d ** 6 / 720)
	const lon = 9 * Math.PI / 180 + (d - (1 + 2 * t1 + c1) * d ** 3 / 6
		+ (5 - 2 * c1 + 28 * t1 - 3 * c1 ** 2 + 8 * ep2 + 24 * t1 ** 2) * d ** 5 / 120) / cos
	return [lon * 180 / Math.PI, lat * 180 / Math.PI]
}

/** The points of a point shapefile. */
function readPoints (shp) {
	const points = []
	for (let offset = 100; offset < shp.length; offset += 8 + shp.readInt32BE(offset + 4) * 2) {
		if (shp.readInt32LE(offset + 8) !== 1) {
			throw new Error(`Record at byte ${String(offset)} is not a point.`)
		}
		points.push([shp.readDoubleLE(offset + 12), shp.readDoubleLE(offset + 20)])
	}
	return points
}

/** The records of a dBASE table, as objects of trimmed strings. */
function readRecords (dbf) {
	const count = dbf.readUInt32LE(4)
	const headerLength = dbf.readUInt16LE(8)
	const recordLength = dbf.readUInt16LE(10)
	const fields = []
	for (let offset = 32; dbf[offset] !== 0x0d; offset += 32) {
		fields.push({ name: dbf.toString('latin1', offset, offset + 11).replace(/\0.*$/su, ''), length: dbf[offset + 16] })
	}
	const records = []
	for (let index = 0; index < count; index++) {
		// The first byte of a record marks deleted records.
		let offset = headerLength + index * recordLength + 1
		const record = {}
		for (const { name, length } of fields) {
			record[name] = dbf.toString('utf8', offset, offset + length).trim()
			offset += length
		}
		records.push(record)
	}
	return records
}

function slug (name) {
	return name.toLowerCase()
		.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss')
		.replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '')
}

const points = readPoints(readFileSync(`${SOURCE.pathname.replace(/^\/([A-Za-z]:)/u, '$1')}.shp`))
const records = readRecords(readFileSync(`${SOURCE.pathname.replace(/^\/([A-Za-z]:)/u, '$1')}.dbf`))
if (points.length !== records.length) {
	throw new Error(`${String(points.length)} points, but ${String(records.length)} records.`)
}

const platforms = new Map()
records.forEach((record, index) => {
	const name = NAMES[record.Name] ?? record.Name
	platforms.set(name, [...platforms.get(name) ?? [], points[index]])
})

const stops = [...platforms].filter(([name]) => !WITHOUT_LINE.has(name)).map(([name, group]) => {
	if (group.length % 2 !== 0) {
		throw new Error(`${name} has ${String(group.length)} platforms, an odd number.`)
	}
	const easting = group.reduce((sum, [x]) => sum + x, 0) / group.length
	const northing = group.reduce((sum, [, y]) => sum + y, 0) / group.length
	const [lon, lat] = toLonLat(easting, northing)
	return { id: slug(name), name, lon, lat }
}).sort((a, b) => b.lat - a.lat)

const entries = stops.map(({ id, name, lon, lat }) =>
	`\t{ id: '${id}', name: '${name}', coordinate: [${lon.toFixed(5)}, ${lat.toFixed(5)}]${LABEL_LEFT.has(id) ? ', labelSide: \'left\'' : ''} },`)

writeFileSync(TARGET, `import type { Coordinate } from 'ol/coordinate'

/**
 * A planned stop, which keyboard and screen reader users can choose as start or destination. In the code a
 * stop is a place: a named point on the network. Which lines serve it is computed, not stored.
 */
export interface PlaceDefinition {
	readonly id: string
	readonly name: string
	/** Longitude and latitude; the stop is moved onto the nearest line. */
	readonly coordinate: Coordinate
	/** Side of the name on the map, where the default (right) would cover a neighboring stop. */
	readonly labelSide?: 'left'
}

/**
 * The ${String(stops.length)} planned stops, ordered north to south. Source: Landeshauptstadt Kiel, Stadtbahn office, shapefile
 * of the planned stops (data/haltestellen, December 2026). Written by scripts/stops.mjs, which merges the two
 * platforms of a stop into one point between them and corrects a few names; change the script, not this file.
 */
export const PLACES: readonly PlaceDefinition[] = [
${entries.join('\n')}
]
`)
console.log(`${String(stops.length)} stops written to src/data/places.ts.`)
