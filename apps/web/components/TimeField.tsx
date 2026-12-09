'use client';

import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { cleanTime } from '@postcards/core';
import { useMessages } from './I18nProvider';

/**
 * A time of day, "15:30" (2026-12-09: the desktop browsers' own time picker looked out of
 * place). With a mouse it is our own text field: digits only, the colon added, tidied when
 * leaving it ("930" → "09:30"). On touch screens the system's time wheel is kept, which phones
 * do well.
 */
export function TimeField({
  value,
  onChange,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>) {
  const messages = useMessages();
  const [touch, setTouch] = useState(false);
  const [text, setText] = useState(value);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const id = setTimeout(() => setTouch(coarse), 0);
    return () => clearTimeout(id);
  }, []);

  // A new value from outside (another reservation opened) replaces what was typed.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    setText(value);
    setInvalid(false);
  }

  if (touch) {
    return <input {...rest} type="time" value={value} onChange={(e) => onChange(e.target.value)} />;
  }

  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={messages.timeField.placeholder}
      maxLength={5}
      value={text}
      aria-invalid={invalid || undefined}
      title={invalid ? messages.timeField.invalid : undefined}
      onChange={(event) => {
        // Digits and one colon; the colon comes by itself after two digits.
        let next = event.target.value.replace(/[^\d:.]/g, '').replace('.', ':');
        if (/^\d{3,4}$/.test(next) && next.length > text.length) {
          next = `${next.slice(0, 2)}:${next.slice(2)}`;
        }
        setText(next);
        const clean = cleanTime(next);
        setInvalid(false);
        if (clean !== undefined && (clean === '' || next.length >= 4)) {
          setShown(clean);
          onChange(clean);
        }
      }}
      onBlur={(event) => {
        const clean = cleanTime(text);
        if (clean === undefined) {
          setInvalid(true);
        } else {
          setText(clean);
          setShown(clean);
          onChange(clean);
        }
        rest.onBlur?.(event);
      }}
    />
  );
}
