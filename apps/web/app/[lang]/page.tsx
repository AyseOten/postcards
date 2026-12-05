import { notFound } from 'next/navigation';
import { BRAND } from '@postcards/core';
import { isLocale } from '@postcards/i18n';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { MapView } from '../../components/map/MapView';
import { buildPlaces } from '../../components/map/places';
import { WorldMap } from '../../components/map/WorldMap';
import { ThemeToggle } from '../../components/ThemeToggle';
import styles from './page.module.css';

/** The app opens on the map (SPEC.md §2, ADR 0003). */
export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>{BRAND.name}</h1>
        <div className={styles.controls}>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <MapView places={buildPlaces(lang)}>
        <WorldMap locale={lang} />
      </MapView>
    </main>
  );
}
