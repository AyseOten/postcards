'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  compareMaps,
  compatibility,
  continentComparison,
  countCountries,
  arcPath,
  getMarkable,
  getTravelStats,
  profileStats,
  sharedRegions,
  sharedWishContinent,
  toCompareProfile,
  type CompareProfile,
  type CountryCode,
  type CountryMark,
  type MapPoint,
  type MarkStatus,
} from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { marksRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import mapStyles from '../map/MapView.module.css';
import type { PlaceInfo } from '../map/places';
import { StatusMenu, type MenuAnchor } from '../map/StatusMenu';
import { UndoToast } from '../map/UndoToast';
import { useMarks } from '../map/useMarks';
import { useMapViewport } from '../map/viewport/useMapViewport';
import type { Size } from '@postcards/core/map-view';
import { ZoomControls } from '../map/ZoomControls';
import type { CardPhoto } from '../explore/ExploreView';
import { CompareLinkForm } from './CompareLinkForm';
import styles from './Compare.module.css';

/** The four map groups, in legend order; names match the compare tokens. */
const GROUPS = ['both', 'me', 'them', 'together'] as const;
type Group = (typeof GROUPS)[number];

const safe = (code: CountryCode) => code.replace(/[^A-Z]/g, '');
const target = (code: CountryCode) =>
  `path[data-code="${safe(code)}"],[data-code="${safe(code)}"]>circle[data-dot]`;

/** Colors the compare groups on the static map; "together" gets a thicker outline. */
function groupStyles(
  groups: Record<Group, readonly CountryCode[]>,
  selected?: CountryCode,
  only?: Group,
) {
  // A map filter (2026-12-08 design) shows one group and leaves the others as plain land.
  const rules = (only ? [only] : GROUPS).flatMap((group) =>
    groups[group].map(
      (code) =>
        `${target(code)}{fill:var(--compare-${group}-map-fill);stroke:var(--compare-${group}-map-stroke);stroke-width:${group === 'together' ? 'var(--select-stroke,2.5px)' : 'var(--mark-stroke,1.5px)'};vector-effect:non-scaling-stroke}`,
    ),
  );
  if (selected) {
    rules.push(
      `${target(selected)}{stroke:var(--color-focus-ring);stroke-width:var(--select-stroke,3px);vector-effect:non-scaling-stroke}`,
    );
  }
  return rules.join('\n');
}

interface CompareViewProps {
  them: CompareProfile;
  /** Where each place sits on the flat map (its label point), for the dream routes. */
  points?: Readonly<Record<string, MapPoint>>;
  /** Small country photos, for the polaroids in the header. */
  photos?: Readonly<Record<string, CardPhoto>>;
  places: Record<CountryCode, PlaceInfo>;
  world: Size;
  /** The server-rendered WorldMap SVG. */
  children: ReactNode;
  repository?: MarksRepository;
}

/**
 * A compare link, opened (SPEC.md §5.12): "Ayşe 23 ülke gezdi. Sen kaç tane?", one map in four
 * colors, the countries you could visit together and a reply link. The friend's countries are
 * only shown; the viewer's own marks change only when they mark something themselves.
 */
export function CompareView({
  them,
  places,
  world,
  children,
  points = {},
  photos = {},
  repository = marksRepository,
}: CompareViewProps) {
  const messages = useMessages();
  const locale = useLocale();
  const { marks, byCode, loaded, setStatus, remove, restore } = useMarks(repository);
  const [menu, setMenu] = useState<{ code: CountryCode; anchor: MenuAnchor }>();
  const [undo, setUndo] = useState<{ text: string; code: CountryCode; previous?: CountryMark }>();
  const canvas = useRef<HTMLDivElement>(null);
  /** A tap that starts while the menu is open only closes it (see MapView). */
  const tapClosesMenu = useRef(false);
  const closeMenu = useCallback(() => setMenu(undefined), []);
  const dismissUndo = useCallback(() => setUndo(undefined), []);
  const nameOf = (code: CountryCode) => places[code]?.name ?? code;
  const name = them.nickname || messages.compare.friend;

  const openFor = useCallback(
    (element: Element, x: number, y: number) => {
      const code = element.closest<SVGElement>('[data-code]')?.dataset.code;
      if (code && places[code]?.kind === 'markable') setMenu({ code, anchor: { x, y } });
    },
    [places],
  );
  const viewport = useMapViewport(canvas, world, { onLongPress: openFor });

  // Counted once per page view, when the viewer's own marks are known.
  const opened = useRef(false);
  useEffect(() => {
    if (!loaded || opened.current) return;
    opened.current = true;
    track({ name: 'compare_opened', hasMarks: marks.length > 0 });
  }, [loaded, marks.length]);

  const me = useMemo(() => toCompareProfile('', marks), [marks]);
  const groups = useMemo(() => {
    const c = compareMaps(me, them);
    return { both: c.both, me: c.onlyMe, them: c.onlyThem, together: c.bothWant };
  }, [me, them]);
  const [filter, setFilter] = useState<Group>();
  const [unit, setUnit] = useState<'percent' | 'count'>('percent');
  const styleBlock = useMemo(
    () => groupStyles(groups, menu?.code, filter),
    [groups, menu?.code, filter],
  );
  const match = useMemo(() => compatibility(me, them), [me, them]);
  /** "Yol arkadaşı eşleşmesi · İkiniz de Akdeniz rotalarını seviyorsunuz" (Stitch design). */
  const regions = sharedRegions(groups.both);
  const matchLine = [
    match >= 0.4 ? messages.compare.buddies : undefined,
    regions.length
      ? format(messages.compare.sharedRegions, {
          regions: regions.map((r) => messages.regions[r]).join(', '),
        })
      : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
  /** Dream routes (2026-12-08 design): from the viewer's home, their first "Yaşadım" country. */
  const home = marks.find((m) => m.status === 'lived')?.countryCode;
  const arcs = useMemo(() => {
    const from = home ? points[home] : undefined;
    if (!from) return [];
    return groups.together.flatMap((code) => {
      const to = points[code];
      return to ? [{ code, d: arcPath(from, to), to }] : [];
    });
  }, [home, points, groups.together]);
  /** Two shared countries with a photo, as tilted polaroids beside the match. */
  const polaroids = groups.both.filter((code) => photos[code]).slice(0, 2);
  const continentRows = useMemo(() => continentComparison(me, them), [me, them]);
  const wishContinent = useMemo(() => sharedWishContinent(groups.together), [groups.together]);
  const theirCount = countCountries(them.been);
  const myCount = countCountries(me.been);
  const theirStats = useMemo(() => profileStats(them), [them]);
  const myStats = useMemo(() => getTravelStats(marks), [marks]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = (share: number) =>
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(share);
  const initial = (text: string) => text.trim().charAt(0).toLocaleUpperCase(locale);
  /** "%13" or "6": a row's value for the chosen unit. */
  const value = (count: number, share: number) =>
    unit === 'percent' ? percent(share) : number.format(count);
  const tableRows = [
    {
      key: 'world',
      label: messages.compare.rows.world,
      me: myStats.countriesVisited,
      them: theirStats.countriesVisited,
      meShare: myStats.worldPercent / 100,
      themShare: theirStats.worldPercent / 100,
    },
    ...continentRows.map((row) => ({
      key: row.continent,
      label: messages.continents[row.continent],
      me: row.me,
      them: row.them,
      meShare: row.total ? row.me / row.total : 0,
      themShare: row.total ? row.them / row.total : 0,
    })),
  ];
  /** Bars are drawn against the largest share in the table, so small numbers still show. */
  const largest = Math.max(0.01, ...tableRows.flatMap((r) => [r.meShare, r.themShare]));
  const sameContinent =
    myStats.mostVisitedContinent && myStats.mostVisitedContinent === theirStats.mostVisitedContinent
      ? myStats.mostVisitedContinent
      : undefined;
  const insight =
    sameContinent && wishContinent && wishContinent !== sameContinent
      ? format(messages.compare.insightNext, {
          continent: messages.continents[sameContinent],
          next: messages.continents[wishContinent],
        })
      : sameContinent
        ? format(messages.compare.insightSame, { continent: messages.continents[sameContinent] })
        : wishContinent
        ? format(messages.compare.insightWish, { continent: messages.continents[wishContinent] })
        : undefined;

  function choose(code: CountryCode, status: MarkStatus) {
    const previous = byCode.get(code);
    if (previous?.status === status) {
      void remove(code);
      setUndo({ text: format(messages.map.removed, { place: nameOf(code) }), code, previous });
    } else {
      void setStatus(code, status);
      track({ name: 'country_marked', status, source: 'compare' });
      setUndo({
        text: format(messages.map.marked, { place: nameOf(code), status: messages.status[status] }),
        code,
        previous,
      });
    }
    setMenu(undefined);
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (viewport.takeSuppressedClick()) return;
    if (tapClosesMenu.current) {
      tapClosesMenu.current = false;
      return;
    }
    const element = event.target as Element;
    const code = element.closest<SVGElement>('[data-code]')?.dataset.code;
    if (!code || places[code]?.kind !== 'markable') return;
    // Same as the map tab: a tap opens the menu; nothing is marked until a status is chosen.
    setMenu({ code, anchor: { x: event.clientX, y: event.clientY } });
  }

  const label = (group: Group) =>
    group === 'them' ? format(messages.compare.them, { name }) : messages.compare[group];

  return (
    <div className={styles.view}>
      <style>{styleBlock}</style>

      {/* The two of you side by side (2026-12-08 design). */}
      <section className={styles.pair} aria-label={messages.compare.sideBySide}>
        <div className={styles.people}>
          <span className={styles.person} data-side="me">
            <span className={styles.avatar} aria-hidden="true">
              {initial(messages.compare.you)}
            </span>
            <span className={styles.personText}>
              <span className={styles.personName}>{messages.compare.you}</span>
              <span className={styles.personMeta}>
                {format(messages.compare.pillLine, {
                  count: number.format(myStats.countriesVisited),
                  percent: percent(myStats.worldPercent / 100),
                })}
              </span>
            </span>
          </span>
          <span className={styles.versus} aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M4 8h14m-3-3 3 3-3 3M20 16H6m3-3-3 3 3 3" />
            </svg>
          </span>
          <span className={styles.person} data-side="them">
            <span className={styles.avatar} aria-hidden="true">
              {initial(name)}
            </span>
            <span className={styles.personText}>
              <span className={styles.personName}>{name}</span>
              <span className={styles.personMeta}>
                {format(messages.compare.pillLine, {
                  count: number.format(theirStats.countriesVisited),
                  percent: percent(theirStats.worldPercent / 100),
                })}
              </span>
            </span>
          </span>
        </div>
        <div className={styles.matchBox}>
          <p className={styles.chips}>
            <span className={styles.matchChip}>
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="m4 8.5 2.5 2.5L12 5.5" />
              </svg>
              {format(messages.compare.match, {
                percent: percent(match),
                count: number.format(countCountries(groups.both)),
              })}
            </span>
            <span className={styles.wishChip}>
              <span className={styles.dot} aria-hidden="true" />
              {format(messages.compare.sharedWishes, { count: groups.together.length })}
            </span>
          </p>
          {matchLine && <p className={styles.matchLine}>{matchLine}</p>}
        </div>
        {polaroids.length > 0 && (
          <span className={styles.polaroids} aria-hidden="true">
            {polaroids.map((code) => (
              <span key={code} className={styles.polaroid}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static copy, like the cards */}
                <img src={photos[code]?.src} alt="" loading="lazy" decoding="async" />
              </span>
            ))}
          </span>
        )}
        <a href="#compare-reply" className={styles.secondary}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          </svg>
          {messages.compare.newLink}
        </a>
      </section>

      <div className={styles.workspace}>
        <section className={styles.mapCard} aria-labelledby="compare-heading">
          <div className={styles.mapHead}>
            <h2 id="compare-heading" className={styles.title}>
              {myCount === 0
                ? format(messages.compare.heading, { name, count: theirCount })
                : format(messages.compare.headingMarked, { name })}
            </h2>
            <div className={styles.filters} role="group" aria-label={messages.compare.mapFilter}>
              <button
                type="button"
                className={styles.filter}
                aria-pressed={!filter}
                onClick={() => setFilter(undefined)}
              >
                {messages.compare.filterAll}{' '}
                <span className={styles.filterCount}>
                  ({GROUPS.reduce((sum, g) => sum + groups[g].length, 0)})
                </span>
              </button>
              {GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  className={styles.filter}
                  aria-pressed={filter === group}
                  onClick={() => setFilter(filter === group ? undefined : group)}
                >
                  {label(group)}{' '}
                  <span className={styles.filterCount}>({groups[group].length})</span>
                </button>
              ))}
            </div>
          </div>

          <div
            ref={canvas}
            className={`${mapStyles.canvas} ${styles.canvas}`}
            data-mode="flat"
            onPointerDownCapture={() => {
              tapClosesMenu.current = menu !== undefined;
            }}
            onClick={handleClick}
            onContextMenu={(event) => {
              if (!(event.target as Element).closest('[data-code]')) return;
              event.preventDefault();
              openFor(event.target as Element, event.clientX, event.clientY);
            }}
          >
            {children}
            {arcs.length > 0 && (!filter || filter === 'together') && (
              <svg
                className={styles.arcs}
                data-map-overlay
                viewBox={`0 0 ${world.width} ${world.height}`}
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
                focusable="false"
              >
                {arcs.map((arc) => (
                  <path key={arc.code} d={arc.d} />
                ))}
                {home && points[home] && (
                  <circle
                    cx={points[home].x}
                    cy={points[home].y}
                    r={world.width * 0.004}
                    data-end="home"
                  />
                )}
                {arcs.map((arc) => (
                  <circle
                    key={`${arc.code}-end`}
                    cx={arc.to.x}
                    cy={arc.to.y}
                    r={world.width * 0.004}
                  />
                ))}
              </svg>
            )}
            <ZoomControls
              canZoomIn={viewport.canZoomIn}
              canZoomOut={viewport.canZoomOut}
              atHome={viewport.atHome}
              onZoomIn={viewport.zoomIn}
              onZoomOut={viewport.zoomOut}
              onReset={viewport.reset}
            />
            <ul className={styles.legend} aria-label={messages.compare.legend}>
              {GROUPS.map((group) => (
                <li key={group} className={styles.legendItem}>
                  <span className={styles.swatch} data-group={group} aria-hidden="true" />
                  {label(group)} <span className={styles.legendCount}>{groups[group].length}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className={styles.mapHint}>
            <span className={mapStyles.hintMouse}>{messages.compare.hintMouse}</span>
            <span className={mapStyles.hintTouch}>{messages.compare.hintTouch}</span>{' '}
            {messages.compare.notAdded}
          </p>

          {groups.both.length > 0 && (
            <div className={styles.stamps}>
              <p className={styles.stampsHead}>
                <span>{format(messages.compare.sharedStamps, { count: groups.both.length })}</span>
                <span className={styles.stampsHint}>{messages.compare.sharedStampsHint}</span>
              </p>
              <ul className={styles.stampChips}>
                {groups.both.map((code) => (
                  <li key={code} className={styles.stampChip}>
                    <span className={styles.flag} aria-hidden="true">
                      <Flag code={code} />
                    </span>
                    {nameOf(code)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className={styles.side}>
          <section className={styles.card} aria-labelledby="compare-continents">
            <div className={styles.cardHead}>
              <h2 id="compare-continents" className={styles.title}>
                {messages.compare.continentsTitle}
              </h2>
              <div className={styles.unit} role="group" aria-label={messages.compare.unit}>
                <button
                  type="button"
                  aria-pressed={unit === 'percent'}
                  aria-label={messages.compare.unitPercent}
                  onClick={() => setUnit('percent')}
                >
                  %
                </button>
                <button
                  type="button"
                  aria-pressed={unit === 'count'}
                  aria-label={messages.compare.unitCount}
                  onClick={() => setUnit('count')}
                >
                  #
                </button>
              </div>
            </div>
            <table className={styles.continents}>
              <caption className="visually-hidden">{messages.compare.continentsTitle}</caption>
              <thead className="visually-hidden">
                <tr>
                  <th scope="col">{messages.compare.you}</th>
                  <th scope="col" />
                  <th scope="col">{name}</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.key}>
                    <td data-side="me">{value(row.me, row.meShare)}</td>
                    <th scope="row">
                      {row.label}
                      <span className={styles.bars} aria-hidden="true">
                        <span data-side="me">
                          <span style={{ inlineSize: `${(row.meShare / largest) * 100}%` }} />
                        </span>
                        <span data-side="them">
                          <span style={{ inlineSize: `${(row.themShare / largest) * 100}%` }} />
                        </span>
                      </span>
                    </th>
                    <td data-side="them">{value(row.them, row.themShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {insight && (
              <p className={styles.insightBox}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2" />
                </svg>
                <span>{insight}</span>
              </p>
            )}
          </section>

          <section className={styles.card} aria-labelledby="compare-together">
            <div className={styles.togetherHead}>
              <h2 id="compare-together" className={styles.title}>
                {messages.compare.togetherTitle}
              </h2>
              <span className={styles.coralDot} aria-hidden="true" />
            </div>
            {groups.together.length ? (
              <ul className={styles.together}>
                {groups.together.map((code) => (
                  <li key={code} className={styles.place} data-photo={!!photos[code] || undefined}>
                    {photos[code] && (
                      // eslint-disable-next-line @next/next/no-img-element -- a small static copy, like the cards
                      <img
                        className={styles.placePhoto}
                        src={photos[code]?.src}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <span className={styles.flag} aria-hidden="true">
                      <Flag code={code} />
                    </span>
                    <span className={styles.placeName}>{nameOf(code)}</span>
                    {(() => {
                      const continent = getMarkable(code)?.continent;
                      return continent ? (
                        <span className={styles.placeMeta}>{messages.continents[continent]}</span>
                      ) : null;
                    })()}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.text}>{messages.compare.togetherNone}</p>
            )}
            {groups.together.length > 0 && (
              <Link href={`/${locale}/trips`} className={styles.primaryWide}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M2.5 13.5 21 6l-5.5 13-3-6.5z" />
                </svg>
                {messages.compare.planTogether}
              </Link>
            )}
          </section>

          <section id="compare-reply" className={styles.card} aria-labelledby="compare-reply-title">
            <h2 id="compare-reply-title" className={styles.title}>
              {messages.compare.reply}
            </h2>
            <p className={styles.text}>{messages.compare.replyText}</p>
            {loaded && (
              <CompareLinkForm
                marks={marks}
                event="compare_answered"
                action={messages.compare.reply}
              />
            )}
            <Link href={`/${locale}`} className={styles.link}>
              {messages.compare.ownMap}
            </Link>
          </section>
        </div>
      </div>

      <div className={mapStyles.messages} role="status">
        {undo && (
          <UndoToast
            text={undo.text}
            onDismiss={dismissUndo}
            onUndo={() => {
              void restore(undo.code, undo.previous);
              setUndo(undefined);
            }}
          />
        )}
      </div>

      {menu && (
        <StatusMenu
          placeName={nameOf(menu.code)}
          status={byCode.get(menu.code)?.status}
          anchor={menu.anchor}
          onChoose={(status) => choose(menu.code, status)}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
