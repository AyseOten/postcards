'use client';

import type { FormEvent, FormHTMLAttributes, ReactNode } from 'react';
import { useBusy } from '@postcards/app';

type Props = Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> & {
  /** The save; when it returns a promise, the form is busy until it ends. */
  onSubmit: (event: FormEvent<HTMLFormElement>) => unknown;
  children: ReactNode;
};

/**
 * A form that saves once at a time (2026-12-10, the owner: every save shows it is working, and a
 * second tap does nothing). While the save runs, a `<fieldset disabled>` turns off every field
 * and button inside, the form is `aria-busy`, and its submit button shows a spinner
 * (globals.css). The fieldset takes no room (`display: contents`), so layouts stay as they are.
 */
export function BusyForm({ onSubmit, children, ...props }: Props) {
  const { busy, run, isBusy } = useBusy();
  return (
    <form
      {...props}
      aria-busy={busy || undefined}
      onSubmit={(event) => {
        if (isBusy()) {
          event.preventDefault();
          return;
        }
        // Runs at once, so the handler's own preventDefault happens in time.
        void run(() => onSubmit(event)).catch(() => undefined);
      }}
    >
      <fieldset className="busy-fieldset" disabled={busy}>
        {children}
      </fieldset>
    </form>
  );
}
