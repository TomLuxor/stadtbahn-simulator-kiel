import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { LINES } from '@/data/lines'

/** The texts that describe the app without running it: the page without JavaScript and the summary for language models. */
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const llmsTxt = readFileSync(new URL('../../public/llms.txt', import.meta.url), 'utf8')

/** The only address the app is published at. */
const SITE = 'https://tomluxor.github.io/kiel-transit-route-simulator/'

/** The content of the first meta tag with this name or property in index.html. */
function meta (key: string): string | undefined {
	return new RegExp(`<meta (?:name|property)="${key}" content="(?<content>[^"]*)">`, 'u').exec(indexHtml)?.groups?.content
}

/** The structured data of index.html (schema.org, JSON-LD). */
function structuredData (): unknown {
	return JSON.parse(/<script type="application\/ld\+json">(?<json>[\s\S]*?)<\/script>/u.exec(indexHtml)?.groups?.json ?? '')
}

/** Width and height of a JPEG image, from its frame header (markers C0 to CF, except C4, C8 and CC). */
function jpegSize (bytes: Buffer): { width: number, height: number } | undefined {
	let offset = 2
	while (offset + 9 < bytes.length && bytes[offset] === 0xFF) {
		const marker = bytes[offset + 1] ?? 0
		if (marker >= 0xC0 && marker <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(marker)) {
			return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) }
		}
		offset += 2 + bytes.readUInt16BE(offset + 2)
	}
	return undefined
}

describe('index.html', () => {
	const description = meta('description') ?? ''

	it('has a description of the length search engines show', () => {
		expect(description.length).toBeGreaterThanOrEqual(70)
		expect(description.length).toBeLessThanOrEqual(160)
	})

	it('gives link previews the same title and description', () => {
		expect(meta('og:title')).toBe('Stadtbahn-Simulator Kiel')
		expect(meta('og:description')).toBe(description)
	})

	it('names the published address as canonical URL and for link previews', () => {
		expect(indexHtml).toContain(`<link rel="canonical" href="${SITE}">`)
		expect(meta('og:url')).toBe(SITE)
	})

	it('points link previews to the preview image in public/, with its real size', () => {
		expect(meta('og:image')).toBe(`${SITE}og-image.jpg`)
		const size = jpegSize(readFileSync(new URL('../../public/og-image.jpg', import.meta.url)))
		expect(size).toEqual({ width: Number(meta('og:image:width')), height: Number(meta('og:image:height')) })
		expect(meta('og:image:alt')).toMatch(/\S/u)
	})

	it('has structured data that parses, with the same description, address and image', () => {
		const data = structuredData()
		expect(data).toHaveProperty(['@context'], 'https://schema.org')
		expect(data).toHaveProperty(['@type'], 'WebApplication')
		expect(data).toHaveProperty(['description'], description)
		expect(data).toHaveProperty(['url'], SITE)
		expect(data).toHaveProperty(['image'], meta('og:image'))
	})
})

describe('the descriptions of the lines', () => {
	it.each(LINES)('name line $id with its length and route as the app does', line => {
		const length = `${line.officialLengthKm.toLocaleString('de-DE')} km`
		expect(indexHtml).toContain(`<strong>${line.name}</strong> (${length}): ${line.route}</li>`)
		expect(llmsTxt).toContain(`- ${line.name} (${length}): ${line.route}\n`)
	})
})

describe('llms.txt', () => {
	it('starts with a title and links to the app, as llmstxt.org asks', () => {
		expect(llmsTxt.startsWith('# Stadtbahn-Simulator Kiel\n')).toBe(true)
		expect(llmsTxt).toContain(`](${SITE})`)
	})
})
