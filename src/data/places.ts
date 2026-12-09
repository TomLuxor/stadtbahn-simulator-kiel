import type { Coordinate } from 'ol/coordinate'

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
 * The 65 planned stops, ordered north to south. Source: Landeshauptstadt Kiel, Stadtbahn office, shapefile
 * of the planned stops (data/haltestellen, December 2026). Written by scripts/stops.mjs, which merges the two
 * platforms of a stop into one point between them and corrects a few names; change the script, not this file.
 */
export const PLACES: readonly PlaceDefinition[] = [
	{ id: 'wik-kanal', name: 'Wik Kanal', coordinate: [10.13154, 54.36548] },
	{ id: 'rungholtplatz', name: 'Rungholtplatz', coordinate: [10.07712, 54.36117] },
	{ id: 'auberg', name: 'Auberg', coordinate: [10.13101, 54.36100] },
	{ id: 'sylter-bogen', name: 'Sylter Bogen', coordinate: [10.08276, 54.35801] },
	{ id: 'rehbenitzwinkel', name: 'Rehbenitzwinkel', coordinate: [10.10176, 54.35700] },
	{ id: 'gurlittplatz', name: 'Gurlittplatz', coordinate: [10.11298, 54.35616] },
	{ id: 'steenbeker-weg', name: 'Steenbeker Weg', coordinate: [10.09270, 54.35586] },
	{ id: 'elendsredder', name: 'Elendsredder', coordinate: [10.13070, 54.35563] },
	{ id: 'torfende', name: 'Torfende', coordinate: [10.10568, 54.35487] },
	{ id: 'schneiderkamp', name: 'Schneiderkamp', coordinate: [10.08821, 54.35376] },
	{ id: 'wik-kinderbuecherei', name: 'Wik Kinderbücherei', coordinate: [10.13228, 54.35120] },
	{ id: 'bremerskamp', name: 'Bremerskamp', coordinate: [10.10561, 54.34923] },
	{ id: 'belvedere', name: 'Belvedere', coordinate: [10.13308, 54.34557] },
	{ id: 'leibnizstrasse', name: 'Leibnizstraße', coordinate: [10.10829, 54.34484] },
	{ id: 'uni-sportstaetten', name: 'Uni-Sportstätten', coordinate: [10.11152, 54.34306] },
	{ id: 'hardenbergstrasse', name: 'Hardenbergstraße', coordinate: [10.13339, 54.34255] },
	{ id: 'ipn', name: 'IPN', coordinate: [10.11667, 54.34051] },
	{ id: 'uni-audimax', name: 'Uni-Audimax', coordinate: [10.12430, 54.33888] },
	{ id: 'schauspielhaus', name: 'Schauspielhaus', coordinate: [10.13366, 54.33844] },
	{ id: 'samwerstrasse', name: 'Samwerstraße', coordinate: [10.13003, 54.33745] },
	{ id: 'toni-jensen-schule', name: 'Toni-Jensen-Schule', coordinate: [10.19494, 54.33676] },
	{ id: 'helmut-haensler-platz', name: 'Helmut-Hänsler-Platz', coordinate: [10.19067, 54.33589] },
	{ id: 'ansgarkirche', name: 'Ansgarkirche', coordinate: [10.13340, 54.33582] },
	{ id: 'schauenburgerstrasse', name: 'Schauenburgerstraße', coordinate: [10.13283, 54.33327] },
	{ id: 'haw', name: 'HAW', coordinate: [10.17789, 54.33203] },
	{ id: 'dreiecksplatz', name: 'Dreiecksplatz', coordinate: [10.13216, 54.33045] },
	{ id: 'schwentinestrasse', name: 'Schwentinestraße', coordinate: [10.17978, 54.33003] },
	{ id: 'tiefe-allee-nord', name: 'Tiefe Allee (Nord)', coordinate: [10.19070, 54.32956] },
	{ id: 'tiefe-allee-ost', name: 'Tiefe Allee (Ost)', coordinate: [10.18933, 54.32897] },
	{ id: 'dehnckestrasse', name: 'Dehnckestraße', coordinate: [10.10707, 54.32709] },
	{ id: 'wellingdorf', name: 'Wellingdorf', coordinate: [10.18448, 54.32601] },
	{ id: 'stockholmstrasse', name: 'Stockholmstraße', coordinate: [10.05693, 54.32579] },
	{ id: 'lorentzendamm', name: 'Lorentzendamm', coordinate: [10.13553, 54.32565] },
	{ id: 'seefischmarkt', name: 'Seefischmarkt', coordinate: [10.17961, 54.32535] },
	{ id: 'gravelottestrasse', name: 'Gravelottestraße', coordinate: [10.11279, 54.32521] },
	{ id: 'goeteborgring', name: 'Göteborgring', coordinate: [10.06644, 54.32498] },
	{ id: 'daimlerstrasse', name: 'Daimlerstraße', coordinate: [10.08120, 54.32389] },
	{ id: 'ellerbeker-markt', name: 'Ellerbeker Markt', coordinate: [10.17054, 54.32374] },
	{ id: 'wilhelmplatz', name: 'Wilhelmplatz', coordinate: [10.11996, 54.32322] },
	{ id: 'martensdamm', name: 'Martensdamm', coordinate: [10.13593, 54.32295] },
	{ id: 'kurt-schumacher-platz', name: 'Kurt-Schumacher-Platz', coordinate: [10.05188, 54.32185] },
	{ id: 'exerzierplatz', name: 'Exerzierplatz', coordinate: [10.12746, 54.32090] },
	{ id: 'franziusallee', name: 'Franziusallee', coordinate: [10.16611, 54.31974] },
	{ id: 'andreas-gayk-strasse', name: 'Andreas-Gayk-Straße', coordinate: [10.13414, 54.31919] },
	{ id: 'ziegelteich', name: 'Ziegelteich', coordinate: [10.13243, 54.31870] },
	{ id: 'juetlandring', name: 'Jütlandring', coordinate: [10.04965, 54.31665] },
	{ id: 'tkms-hdw', name: 'TKMS – HDW', coordinate: [10.15195, 54.31609] },
	{ id: 'seelandweg', name: 'Seelandweg', coordinate: [10.04530, 54.31497] },
	{ id: 'hauptbahnhof', name: 'Hauptbahnhof', coordinate: [10.13017, 54.31414] },
	{ id: 'alfons-jonas-platz', name: 'Alfons-Jonas-Platz', coordinate: [10.14811, 54.31384] },
	{ id: 'roskilder-weg', name: 'Roskilder Weg', coordinate: [10.04706, 54.31243] },
	{ id: 'hummelwiese', name: 'Hummelwiese', coordinate: [10.12842, 54.31152] },
	{ id: 'karlstal', name: 'Karlstal', coordinate: [10.14465, 54.31064] },
	{ id: 'kvg-betriebshof', name: 'KVG Betriebshof', coordinate: [10.13890, 54.31057] },
	{ id: 'hoernbad', name: 'Hörnbad', coordinate: [10.13517, 54.30982] },
	{ id: 'helmholtzstrasse', name: 'Helmholtzstraße', coordinate: [10.15005, 54.30909] },
	{ id: 'am-langsee', name: 'Am Langsee', coordinate: [10.15736, 54.30668] },
	{ id: 'sophienhoehe', name: 'Sophienhöhe', coordinate: [10.16268, 54.30320] },
	{ id: 'weinberg', name: 'Weinberg', coordinate: [10.18124, 54.30126] },
	{ id: 'kuckucksweg', name: 'Kuckucksweg', coordinate: [10.16855, 54.29880] },
	{ id: 'andreas-hofer-platz', name: 'Andreas-Hofer-Platz', coordinate: [10.18364, 54.29818] },
	{ id: 'nelkenweg', name: 'Nelkenweg', coordinate: [10.17323, 54.29789] },
	{ id: 'teplitzer-allee', name: 'Teplitzer Allee', coordinate: [10.18544, 54.29416] },
	{ id: 'illerweg', name: 'Illerweg', coordinate: [10.18687, 54.28874] },
	{ id: 'krooger-kamp', name: 'Krooger Kamp', coordinate: [10.19480, 54.28864] },
]
