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
  countCountries,
  getTravelStats,
  profileStats,
  toCompareProfile,
  type CompareProfile,
  type CountryCode,
  type CountryMark,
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
import type { Size } from '../map/viewport/view';
import { ZoomControls } from '../map/ZoomControls';
import { CompareLinkForm } from './CompareLinkForm';
import styles from './Compare.module.css';

/** The four map groups, in legend order; names match the compare tokens. */
const GROUPS = ['both', 'me', 'them', 'together'] as const;
type Group = (typeof GROUPS)[number];

const safe = (code: CountryCode) => code.replace(/[^A-Z]/g, '');
const target = (code: CountryCode) =>
  `path[data-code="${safe(code)}"],[data-code="${safe(code)}"]>circle[data-dot]`;

/** Colors the compare groups on the static map; "together" gets a thicker outline. */
function groupStyles(groups: Record<Group, readonly CountryCode[]>, selected?: CountryCode) {
  const rules = GROUPS.flatMap((group) =>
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
  const styleBlock = useMemo(() => groupStyles(groups, menu?.code), [groups, menu?.code]);
  const theirCount = countCountries(them.been);
  const myCount = countCountries(me.been);
  const theirStats = useMemo(() => profileStats(them), [them]);
  const myStats = useMemo(() => getTravelStats(marks), [marks]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  /** Side by side (2026-12-07): each row with the friend's value, then the viewer's. */
  const rows: { key: string; label: string; them: string; me: string; lead?: 'them' | 'me' }[] = [
    {
      key: 'countries',
      label: messages.compare.rows.countries,
      them: number.format(theirStats.countriesVisited),
      me: number.format(myStats.countriesVisited),
      lead: leader(theirStats.countriesVisited, myStats.countriesVisited),
    },
    {
      key: 'world',
      label: messages.compare.rows.world,
      them: format(messages.stats.worldValue, { percent: number.format(theirStats.worldPercent) }),
      me: format(messages.stats.worldValue, { percent: number.format(myStats.worldPercent) }),
      lead: leader(theirStats.worldPercent, myStats.worldPercent),
    },
    {
      key: 'continents',
      label: messages.compare.rows.continents,
      them: format(messages.stats.continentsValue, {
        count: theirStats.continentsVisited.length,
        total: theirStats.continentTotal,
      }),
      me: format(messages.stats.continentsValue, {
        count: myStats.continentsVisited.length,
        total: myStats.continentTotal,
      }),
      lead: leader(theirStats.continentsVisited.length, myStats.continentsVisited.length),
    },
    {
      key: 'favourite',
      label: messages.compare.rows.favourite,
      them: theirStats.mostVisitedContinent
        ? messages.continents[theirStats.mostVisitedContinent]
        : messages.compare.none,
      me: myStats.mostVisitedContinent
        ? messages.continents[myStats.mostVisitedContinent]
        : messages.compare.none,
    },
    {
      key: 'wishlist',
      label: messages.compare.rows.wishlist,
      them: number.format(them.wishlist.length),
      me: number.format(me.wishlist.length),
    },
  ];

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

      <section className={styles.hero} aria-labelledby="compare-heading">
        <h2 id="compare-heading" className={styles.heading}>
          {myCount === 0
            ? format(messages.compare.heading, { name, count: theirCount })
            : format(messages.compare.headingMarked, { name })}
        </h2>
        <table className={styles.sideBySide}>
          <caption className="visually-hidden">{messages.compare.sideBySide}</caption>
          <thead>
            <tr>
              <td />
              <th scope="col" data-side="them">
                <span className={styles.who}>{name}</span>
              </th>
              <th scope="col" data-side="me">
                <span className={styles.who}>{messages.compare.you}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.label}</th>
                <td data-side="them" data-lead={row.lead === 'them' || undefined}>
                  {row.them}
                </td>
                <td data-side="me" data-lead={row.lead === 'me' || undefined}>
                  {row.me}
                </td>
              </tr>
            ))}
            <tr className={styles.common}>
              <th scope="row">{messages.compare.inCommon}</th>
              <td colSpan={2}>{number.format(countCountries(groups.both))}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <div
        ref={canvas}
        className={mapStyles.canvas}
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

      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="compare-together">
          <h2 id="compare-together" className={styles.title}>
            {format(messages.compare.togetherTitle, { count: groups.together.length })}
          </h2>
          {groups.together.length ? (
            <ul className={styles.together}>
              {groups.together.map((code) => (
                <li key={code} className={styles.place}>
                  <span className={styles.flag} aria-hidden="true">
                    <Flag code={code} />
                  </span>
                  {nameOf(code)}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.text}>{messages.compare.togetherNone}</p>
          )}
        </section>

        <section className={styles.card} aria-labelledby="compare-reply">
          <h2 id="compare-reply" className={styles.title}>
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

/** Which side is ahead on a row, so it can be shown in bold; nobody on a tie. */
function leader(them: number, me: number): 'them' | 'me' | undefined {
  if (them === me) return undefined;
  return them > me ? 'them' : 'me';
}
