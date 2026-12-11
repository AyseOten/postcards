import { useEffect } from 'react';
import { Redirect, router } from 'expo-router';
import { demoJapanLists, demoJapanTrip } from '@postcards/core';
import { stores } from '../src/repositories';
import { Screen } from '../src/Screen';

/**
 * Development only: writes the demo Japan trip and opens it, so the trip page can be checked
 * filled in on the simulator (2026-12-11). In a release build it only goes home.
 */
export default function DevSeed() {
  useEffect(() => {
    if (!__DEV__) return;
    const { trip, memories } = demoJapanTrip(new Date());
    void (async () => {
      await stores.trips.upsert(trip);
      for (const memory of memories) await stores.postcards.upsert(memory);
      for (const list of demoJapanLists(new Date())) await stores.lists.upsert(list);
      router.replace(`/trip/${trip.id}`);
    })();
  }, []);
  if (!__DEV__) return <Redirect href="/" />;
  return <Screen />;
}
