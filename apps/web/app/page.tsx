import { DEFAULT_LOCALE, getMessages } from '@postcards/i18n';
import { MapView } from '../components/map/MapView';
import { buildPlaces } from '../components/map/places';
import { WorldMap } from '../components/map/WorldMap';
import { ThemeToggle } from '../components/ThemeToggle';
import styles from './page.module.css';

/** The app opens on the map (SPEC.md §2, ADR 0003). */
export default function Home() {
  const messages = getMessages();

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>{messages.app.name}</h1>
        <ThemeToggle />
      </header>
      <MapView places={buildPlaces(DEFAULT_LOCALE)}>
        <WorldMap />
      </MapView>
    </main>
  );
}
