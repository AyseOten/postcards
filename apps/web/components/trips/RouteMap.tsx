'use client';

import { useMemo } from 'react';
import { getMapShapes, getPlaceName, type CountryCode, type Trip } from '@postcards/core';
import { flightKm, tripRouteMap } from '@postcards/core/airports';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './RouteMap.module.css';

/**
 * The small route map on a trip’s page (Phase 3 spec §5.5): the world map cropped to the route,
 * the trip's countries filled, flights as arcs, ground legs dashed and the stops numbered. Not
 * interactive; the list below it holds the details. Hidden when nothing can be placed.
 */
export function RouteMap({ trip }: { trip: Trip }) {
  const messages = useMessages();
  const locale = useLocale();
  const map = useMemo(() => tripRouteMap(trip), [trip]);
  if (!map) return null;

  const countries = new Set<CountryCode>(trip.stops.map((s) => s.countryCode));
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const route = [
    ...trip.stops.map((s) => name(s.countryCode)),
    ...(trip.stops.length === 0 ? map.flights.map((f) => `${f.from}–${f.to}`) : []),
  ].join(' → ');
  const u = map.unit;
  // Airports close together (Narita and Haneda) share one label: "NRT · HND".
  const labels: { x: number; y: number; text: string }[] = [];
  for (const airport of map.airports) {
    const near = labels.find((l) => Math.hypot(l.x - airport.x, l.y - airport.y) < u * 6);
    if (near) near.text = `${near.text} · ${airport.code}`;
    else labels.push({ x: airport.x, y: airport.y, text: airport.code });
  }

  // "IST → NRT · 8.981 km" on the map, from the first flight (Stitch, 2026-12-09).
  const first = trip.flights[0];
  const firstKm = first ? flightKm(first.from, first.to) : undefined;
  const caption = first
    ? [
        `${first.from} → ${first.to}`,
        firstKm !== undefined
          ? format(messages.trips.km, { count: firstKm.toLocaleString(locale) })
          : undefined,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return (
    <figure className={styles.figure}>
      <svg
        className={styles.map}
        viewBox={map.viewBox}
        role="img"
        aria-label={format(messages.trips.routeMap, { route })}
        preserveAspectRatio="xMidYMid slice"
      >
        <g className={styles.land} strokeWidth={u * 0.12}>
          {getMapShapes().map((shape) => (
            <path
              key={`${shape.kind}-${shape.code}`}
              d={shape.d}
              data-trip={countries.has(shape.code) || undefined}
            />
          ))}
        </g>
        {map.legs.map((leg, i) => (
          <line
            key={`leg-${i}`}
            className={styles.leg}
            x1={leg.x1}
            y1={leg.y1}
            x2={leg.x2}
            y2={leg.y2}
            strokeWidth={u * 0.45}
            strokeDasharray={`${u * 1.2} ${u}`}
          />
        ))}
        {map.flights.map((flight) => (
          <path key={flight.id} className={styles.flight} d={flight.d} strokeWidth={u * 0.5} />
        ))}
        {map.airports.map((airport) => (
          <circle
            key={airport.code}
            className={styles.airport}
            cx={airport.x}
            cy={airport.y}
            r={u * 0.8}
          />
        ))}
        {map.stops.map((stop) => (
          <g key={`${stop.code}-${stop.n}`}>
            <circle
              className={styles.stop}
              cx={stop.x}
              cy={stop.y}
              r={u * 2}
              strokeWidth={u * 0.4}
            />
            <text
              className={styles.stopNumber}
              x={stop.x}
              y={stop.y}
              fontSize={u * 2.2}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {stop.n}
            </text>
          </g>
        ))}
        {/* Airport codes last, so stops never cover them. */}
        {labels.map((label) => (
          <text
            key={label.text}
            className={styles.airportCode}
            x={label.x}
            y={label.y - u * 2.6}
            fontSize={u * 2.4}
            strokeWidth={u * 0.5}
            textAnchor="middle"
          >
            {label.text}
          </text>
        ))}
      </svg>
      {caption && (
        <figcaption className={styles.caption} aria-hidden="true">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
