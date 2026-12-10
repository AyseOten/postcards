import { Screen } from '../src/Screen';

/** Step 1 placeholder: Ayarlar is built in step 6 (Phase 6 spec §8). */
export default function Settings() {
  return <Screen />;
}

/** A screen that fails to draw shows "Bir şey ters gitti" with "Yeniden dene", not a crash. */
export { CrashScreen as ErrorBoundary } from '../src/CrashScreen';
