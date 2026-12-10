'use client';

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
  continentBox,
  getStampShape,
  isBeenThere,
  nextMark,
  searchMarkable,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
  getMapDots,
} from '@postcards/core';
import type { MarksRepository, PreferencesRepository } from '@postcards/data';

import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { marksRepository, preferencesRepository } from '../../lib/repositories';
import { Celebration } from '../celebration/Celebration';
import { useCelebrations } from '../celebration/useCelebrations';
import { GlobeLoading } from '../loading/PageLoading';
import { ShareCardDialog } from '../passport/ShareCard';
import { useLocale, useMessages } from '../I18nProvider';
import { CountryDetail } from './CountryDetail';
import { CountryList, type ListFilter } from './CountryList';
import { MapLegend } from './MapLegend';
import dynamic from 'next/dynamic';
import { MapEmpty } from './MapEmpty';
import { MarkStamp } from './MarkStamp';
import styles from './MapView.module.css';
import type { PlaceInfo } from './places';
import { StatusMenu, type MenuAnchor } from './StatusMenu';
import { ThisYear } from './ThisYear';
import { TravelStats } from './TravelStats';
import { statusStyles } from './statusStyles';
import { UndoToast } from './UndoToast';
import { useMarks } from './useMarks';
import { useMapViewport } from './viewport/useMapViewport';
import type { Size } from '@postcards/core/map-view';
import { ViewToggle, type MapMode } from './ViewToggle';
import { ZoomControls } from './ZoomControls';

const DOTS = getMapDots();
/** The box shown around a small place's dot when it is searched, in map units. */
const DOT_BOX = 12;

/** The globe and its ~140 KB of data load only when it is opened (ADR 0017). */
const GlobeMap = dynamic(() => import('./GlobeMap').then((m) => m.GlobeMap), {
  ssr: false,
  loading: () => <GlobeLoading />,
});

interface MapViewProps {
  /** The server-rendered WorldMap SVG. */
  children: ReactNode;
  places: Record<CountryCode, PlaceInfo>;
  /** Size of the map's viewBox (from getMapViewBox). */
  world: Size;
  repository?: MarksRepository;
  /** Remembers flat map or globe between visits. */
  preferences?: PreferencesRepository;
}

interface Undo {
  text: string;
  code: CountryCode;
  previous?: CountryMark;
}

/**
 * Makes the static map interactive (SPEC.md §5.1, ADR 0009):
 * - a tap, a long press or a right click opens the status menu; nothing is marked until a status
 *   is chosen (an unmarked country starts with nothing selected);
 * - pinch, wheel, drag and the zoom buttons move only the map.
 */
export function MapView({
  children,
  places,
  world,
  repository = marksRepository,
  preferences = preferencesRepository,
}: MapViewProps) {
  const messages = useMessages();
  const locale = useLocale();
  const { marks, byCode, loaded, saveFailed, setStatus, remove, restore, saveDetails } =
    useMarks(repository);
  const [menu, setMenu] = useState<{ code: CountryCode; anchor: MenuAnchor }>();
  const [note, setNote] = useState<string>();
  const [undo, setUndo] = useState<Undo>();
  /** The place just marked, so it pops onto the map. */
  const [fresh, setFresh] = useState<CountryCode>();
  const [mode, setMode] = useState<MapMode>('flat');
  useEffect(() => {
    let active = true;
    preferences.getMapView().then((stored) => {
      if (active) setMode(stored);
    });
    return () => {
      active = false;
    };
  }, [preferences]);
  const changeMode = useCallback(
    (next: MapMode) => {
      setMode(next);
      void preferences.setMapView(next);
    },
    [preferences],
  );
  /** The country whose detail is open (SPEC.md §5.2). */
  const [detail, setDetail] = useState<CountryCode>();
  const closeDetail = useCallback(() => setDetail(undefined), []);
  /** The postmark shown where the map was tapped; `key` restarts it on every tap. */
  const [stamp, setStamp] = useState<{ x: number; y: number; status: MarkStatus; key: number }>();
  const [query, setQuery] = useState('');
  /**
   * The open share card (SPEC.md §5.6): from the summary card any time, or from a celebration
   * with that moment's heading.
   */
  const [share, setShare] = useState<{ source: 'map' | 'celebration'; heading?: string }>();
  const closeShare = useCallback(() => setShare(undefined), []);
  const search = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  /**
   * A tap that starts while the status menu is open only closes the menu (the menu closes
   * itself on that pointerdown); it must not also mark the country under the finger.
   */
  const tapClosesMenu = useRef(false);
  const dismissUndo = useCallback(() => setUndo(undefined), []);
  const celebrations = useCelebrations(marks, preferences);
  const { settle } = celebrations;
  /** Closing the menu ends the interaction: now is the time to celebrate (SPEC.md §5.10). */
  const closeMenu = useCallback(() => {
    setMenu(undefined);
    settle();
  }, [settle]);

  const nameOf = (code: CountryCode) => places[code]?.name ?? code;

  /** Opens the menu for a markable place, or explains why a place cannot be marked. */
  const openFor = useCallback(
    (target: Element, x: number, y: number) => {
      const code = target.closest<SVGElement>('[data-code]')?.dataset.code;
      const place = code ? places[code] : undefined;
      if (!code || !place) return;
      if (place.kind !== 'markable') {
        setMenu(undefined);
        setNote(
          place.kind === 'territory'
            ? format(messages.map.territory, { place: place.name, owner: place.owner ?? '' })
            : format(messages.map.disputed, { place: place.name }),
        );
        return;
      }
      setNote(undefined);
      setMenu({ code, anchor: { x, y } });
    },
    [places, messages],
  );

  const viewport = useMapViewport(canvas, world, {
    onLongPress: openFor,
    enabled: mode === 'flat',
  });

  const { focusOn } = viewport;
  /**
   * Moves the flat map to a country (2026-12-09: from the search and from the list), using its
   * outline's box, or its dot for small places.
   */
  const focusCountry = useCallback(
    (code: CountryCode) => {
      const stamp = getStampShape(code);
      const box = stamp?.viewBox.split(' ').map(Number);
      if (box && box.length === 4) {
        focusOn({
          x: box[0] as number,
          y: box[1] as number,
          width: box[2] as number,
          height: box[3] as number,
        });
        return;
      }
      // Small places are dots: a box around the dot from the map data (2026-12-10: "mald" did
      // not move the map; reading the box from the page was unreliable).
      const dot = DOTS.find((d) => d.code === code);
      if (dot)
        focusOn({
          x: dot.x - DOT_BOX / 2,
          y: dot.y - DOT_BOX / 2,
          width: DOT_BOX,
          height: DOT_BOX,
        });
    },
    [focusOn],
  );
  /** The country shown raised on the map: chosen in the list or the search (2026-12-09). */
  const [raised, setRaised] = useState<CountryCode>();
  const resetView = viewport.reset;
  /** Set once a search moved the map, with the view mode it had before. */
  const searchMoved = useRef<{ mode: typeof mode } | undefined>(undefined);

  // Typing a country in the search moves the flat map to it (2026-12-08, a tester's idea): the
  // best match, after a pause, so the map does not jump on every key.
  useEffect(() => {
    // Not on every key (2026-12-08 feedback): from 3 letters, or once one country is left, and
    // only after typing stops for half a second.
    const text = query.trim();
    // The search box emptied after a search moved the map: back to how it was (2026-12-10).
    if (!text && searchMoved.current) {
      const before = searchMoved.current;
      searchMoved.current = undefined;
      setRaised(undefined);
      resetView();
      if (before.mode !== 'flat') setMode(before.mode);
      return;
    }
    const results = text ? searchMarkable(text) : [];
    const code = text.length >= 3 || results.length === 1 ? results[0]?.code : undefined;
    if (!code) return;
    const timer = setTimeout(() => {
      searchMoved.current ??= { mode };
      // Searching shows the place on the flat map, also when the globe was on (2026-12-10);
      // this runs again once the flat map is there.
      if (mode !== 'flat') {
        setMode('flat');
        return;
      }
      focusCountry(code);
      setRaised(code);
    }, 500);
    return () => clearTimeout(timer);
  }, [query, mode, focusCountry, resetView]);

  // The raised country: a copy drawn last (so on top of its neighbours), lifted with a soft
  // shadow. Only a picture; taps still reach the real shape underneath.
  useEffect(() => {
    const code = menu?.code ?? raised;
    if (!code || mode !== 'flat') return;
    const shape = canvas.current?.querySelector<SVGElement>(
      `svg[data-map="flat"] [data-code="${code}"]:not([data-raised])`,
    );
    const parent = shape?.parentNode;
    if (!shape || !parent) return;
    const copy = shape.cloneNode(true) as SVGElement;
    copy.setAttribute('data-raised', '');
    copy.setAttribute('aria-hidden', 'true');
    // Under the names, so its own and its neighbours' names stay readable (2026-12-10: a search
    // for Arjantin covered "Şili" and hid "Arjantin").
    parent.insertBefore(copy, parent.querySelector(':scope > [data-labels]'));
    return () => copy.remove();
  }, [menu?.code, raised, mode, marks]);

  // Web keyboard: "/" focuses the search (SPEC.md §5.3). The menu handles Escape itself.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing =
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select, [contenteditable]');
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        search.current?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  /** Sets a status, or removes it if it is already set; closes the menu and offers undo. */
  function choose(code: CountryCode, status: MarkStatus) {
    const previous = byCode.get(code);
    const others = marks.filter((m) => m.countryCode !== code);
    if (previous?.status === status) {
      void remove(code);
      celebrations.track(marks, others, true);
      setUndo({ text: format(messages.map.removed, { place: nameOf(code) }), code, previous });
    } else {
      void setStatus(code, status);
      track({ name: 'country_marked', status, source: 'map' });
      const added = celebrations.track(marks, [...others, nextMark(previous, code, status)], true);
      setFresh(code);
      const text = format(messages.map.marked, {
        place: nameOf(code),
        status: messages.status[status],
      });
      setUndo({
        // "Japonya · Gittim · 24. ülke!" when this interaction added a country.
        text:
          added?.code === code
            ? format(messages.celebrate.newCountry, { text, count: added.count })
            : text,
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
    const target = event.target as Element;
    const code = target.closest<SVGElement>('[data-code]')?.dataset.code;
    const place = code ? places[code] : undefined;
    if (!code || !place) return;
    // Every tap opens the menu; nothing is marked until a status is chosen (SPEC.md §5.1).
    openFor(target, event.clientX, event.clientY);
  }

  /** The postmark where the country was tapped, when a status newly marks it from the map. */
  function pressStamp(anchor: MenuAnchor, status: MarkStatus) {
    const box = canvas.current?.getBoundingClientRect();
    if (!box || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) return;
    const inside =
      anchor.x >= box.left &&
      anchor.x <= box.right &&
      anchor.y >= box.top &&
      anchor.y <= box.bottom;
    if (inside)
      setStamp({ x: anchor.x - box.left, y: anchor.y - box.top, status, key: Date.now() });
  }

  function handleContextMenu(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target as Element).closest('[data-code]')) return;
    event.preventDefault();
    openFor(event.target as Element, event.clientX, event.clientY);
  }

  /**
   * "Sadece gördüklerim" (SPEC.md §5.1; renamed 2026-12-10): the map paints only visited and lived places, all in
   * one color (Gittim's), so the map reads as one "been there" shape.
   */
  const [beenOnly, setBeenOnly] = useState(false);
  /** The list's status filter also filters the map (2026-12-10, the owner). */
  const [filter, setFilter] = useState<ListFilter>('all');
  const painted = useMemo(() => {
    const shown = filter === 'all' ? marks : marks.filter((mark) => mark.status === filter);
    return beenOnly
      ? shown
          .filter((mark) => mark.status !== 'wishlist')
          .map((mark) => ({ ...mark, status: 'visited' as const }))
      : shown;
  }, [marks, beenOnly, filter]);
  /** The country named on the map and drawn raised: the open menu's, or the one last found. */
  const chosen = menu?.code ?? raised;
  const chosenStatus = chosen ? byCode.get(chosen)?.status : undefined;
  const styleBlock = useMemo(
    () => statusStyles(painted, menu?.code, fresh),
    [painted, menu?.code, fresh],
  );

  return (
    <div className={styles.view}>
      <style>{styleBlock}</style>
      <div className={styles.mapColumn}>
        <TravelStats marks={marks} loaded={loaded} />

        {/* On phones the map, its controls and "Kartını paylaş" sit in one white card (Stitch). */}
        <div className={styles.mapCard}>
          {/* Taps are handled once for the whole map; keyboard users use the list (SPEC.md §5.3). */}
          <div
            ref={canvas}
            className={styles.canvas}
            data-mode={mode}
            onPointerDownCapture={() => {
              tapClosesMenu.current = menu !== undefined;
            }}
            onClick={handleClick}
            onContextMenu={handleContextMenu}
          >
            {children}
            {mode === 'globe' ? (
              <GlobeMap places={places} onLongPress={openFor} />
            ) : (
              <ZoomControls
                canZoomIn={viewport.canZoomIn}
                canZoomOut={viewport.canZoomOut}
                atHome={viewport.atHome}
                onZoomIn={viewport.zoomIn}
                onZoomOut={viewport.zoomOut}
                onReset={viewport.reset}
              />
            )}
            <ViewToggle mode={mode} onChange={changeMode} />
            {mode === 'flat' && chosen && (
              <p className={styles.chosen} aria-hidden="true">
                <span className={styles.chosenDot} data-status={byCode.get(chosen)?.status} />
                {[nameOf(chosen), chosenStatus && messages.status[chosenStatus]]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {loaded && marks.length === 0 ? (
              <MapEmpty />
            ) : (
              <MapLegend beenOnly={beenOnly} only={filter === 'all' ? undefined : filter} />
            )}
            {stamp && (
              <MarkStamp
                key={stamp.key}
                x={stamp.x}
                y={stamp.y}
                status={stamp.status}
                onDone={() => setStamp(undefined)}
              />
            )}
          </div>
          {marks.length > 0 && (
            <div className={styles.below}>
              <label className={styles.switch}>
                <input
                  type="checkbox"
                  role="switch"
                  className={styles.switchInput}
                  checked={beenOnly}
                  onChange={(event) => setBeenOnly(event.target.checked)}
                />
                <span className={styles.switchTrack} aria-hidden="true" />
                {messages.map.beenOnly}
              </label>
              {marks.some(isBeenThere) ? (
                <button
                  type="button"
                  className={styles.share}
                  onClick={() => setShare({ source: 'map' })}
                >
                  <span className={styles.shareIcon} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="0.95rem" height="0.95rem" focusable="false">
                      <path
                        d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  {messages.share.open}
                </button>
              ) : (
                <p className={styles.hint}>
                  <span className={styles.hintMouse}>{messages.map.hintMouse}</span>
                  <span className={styles.hintTouch}>{messages.map.hintTouch}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className={styles.messages} role="status">
          {note && <p className={styles.note}>{note}</p>}
          {saveFailed && <p className={styles.error}>{messages.map.saveError}</p>}
          {undo && (
            <UndoToast
              text={undo.text}
              onDismiss={dismissUndo}
              // "Değiştir" is hidden while the menu for that country is already open.
              onChange={
                menu?.code === undo.code
                  ? undefined
                  : (anchor) => {
                      setMenu({ code: undo.code, anchor });
                      setUndo(undefined);
                    }
              }
              onUndo={() => {
                void restore(undo.code, undo.previous);
                setUndo(undefined);
              }}
            />
          )}
        </div>
      </div>

      <div className={styles.sideColumn}>
        {/* Above the list it searches, on every width (2026-12-10: on phones it sat above the
            map, far from the list it filters). */}
        {/* A borderless search card with a magnifier (2026-12-08 design). */}
        <label className={styles.search}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          <input
            ref={search}
            type="search"
            className={styles.searchInput}
            aria-label={messages.list.search}
            aria-keyshortcuts="/"
            placeholder={messages.list.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('');
            }}
          />
        </label>
        <CountryList
          marks={marks}
          filter={filter}
          onFilter={setFilter}
          byCode={byCode}
          query={query}
          selected={menu?.code}
          onContinent={(continent) => {
            if (mode !== 'flat') return;
            const box = continentBox(continent);
            if (box) focusOn(box);
          }}
          onSelect={(code, anchor) => {
            setNote(undefined);
            setMenu({ code, anchor });
            if (mode === 'flat') {
              focusCountry(code);
              setRaised(code);
            }
          }}
          onChoose={choose}
        />
      </div>

      {/* Under the map on wide screens; after the continents on phones (Stitch, 2026-12-09). */}
      <div className={styles.yearColumn}>
        <ThisYear
          marks={marks}
          nameOf={nameOf}
          loaded={loaded}
          onSetYear={(code, year) => void saveDetails(code, { firstVisitYear: year })}
        />
      </div>

      {menu && (
        <StatusMenu
          placeName={nameOf(menu.code)}
          status={byCode.get(menu.code)?.status}
          anchor={menu.anchor}
          onChoose={(status) => {
            if (!byCode.has(menu.code)) pressStamp(menu.anchor, status);
            choose(menu.code, status);
          }}
          onClose={closeMenu}
          onDetail={() => {
            setDetail(menu.code);
            closeMenu();
          }}
          pageHref={`/${locale}/explore/${menu.code.toLowerCase()}`}
        />
      )}
      {detail && (
        <CountryDetail
          key={detail}
          code={detail}
          name={nameOf(detail)}
          mark={byCode.get(detail)}
          onChoose={(status) => {
            const removing = byCode.get(detail)?.status === status;
            choose(detail, status);
            // Removing the mark leaves nothing to detail: close.
            if (removing) setDetail(undefined);
          }}
          onSave={(details) => saveDetails(detail, details)}
          onClose={closeDetail}
          outline={!places[detail]?.dot}
        />
      )}
      {celebrations.moments.length > 0 && (
        <Celebration
          moments={celebrations.moments}
          onClose={celebrations.close}
          onShare={(heading) => {
            celebrations.close();
            setShare({ source: 'celebration', heading });
          }}
        />
      )}
      {share && (
        <ShareCardDialog
          marks={marks}
          source={share.source}
          {...(share.heading ? { heading: share.heading } : {})}
          onClose={closeShare}
        />
      )}
    </div>
  );
}
