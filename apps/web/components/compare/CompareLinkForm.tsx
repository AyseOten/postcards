'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import {
  NICKNAME_MAX_LENGTH,
  cleanNickname,
  countCountries,
  toCompareProfile,
  type CountryMark,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { compareUrl } from '../../lib/compare-link';
import { useMessages } from '../I18nProvider';
import styles from './Compare.module.css';

const noSubscribe = () => () => {};

interface CompareLinkFormProps {
  marks: readonly CountryMark[];
  /** Which event creating the link counts as: a new compare or a reply. */
  event: 'compare_created' | 'compare_answered';
  /** Label of the create button. */
  action: string;
}

/**
 * Nickname, the privacy note, then the link with Copy and Share (SPEC.md §5.12). The link is
 * built on the device from codes only; nothing is sent anywhere until the user shares it.
 */
export function CompareLinkForm({ marks, event, action }: CompareLinkFormProps) {
  const messages = useMessages();
  const id = useId();
  const [nickname, setNickname] = useState('');
  const [url, setUrl] = useState<string>();
  const [copied, setCopied] = useState(false);
  const length = Array.from(nickname).length;

  function create() {
    const profile = toCompareProfile(nickname, marks);
    setUrl(compareUrl(window.location.origin, profile));
    setCopied(false);
    track({ name: event });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      track({ name: 'compare_shared', method: 'copy' });
    } catch {
      // Clipboard blocked: the link stays selectable in the field.
      document.getElementById(`${id}-link`)?.focus();
    }
  }

  async function share() {
    if (!url) return;
    const count = countCountries(toCompareProfile('', marks).been);
    try {
      await navigator.share({
        title: messages.compare.title,
        text: format(messages.compare.shareText, { count }),
        url,
      });
      track({ name: 'compare_shared', method: 'share' });
    } catch {
      // Closed the share sheet: nothing to do.
    }
  }

  // The share sheet exists on phones; read after hydration so server and client HTML match.
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === 'function',
    () => false,
  );

  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <span className={styles.labelRow}>
          <label className={styles.label} htmlFor={`${id}-nickname`}>
            {messages.compare.nickname}
          </label>
          <span className={styles.count} aria-hidden="true">
            {format(messages.compare.nicknameCount, { count: length, max: NICKNAME_MAX_LENGTH })}
          </span>
        </span>
        <input
          id={`${id}-nickname`}
          className={styles.input}
          value={nickname}
          maxLength={NICKNAME_MAX_LENGTH * 2}
          autoComplete="nickname"
          aria-describedby={`${id}-hint`}
          onChange={(e) => {
            // Count characters, not UTF-16 units, so "ğ" and emoji count as one.
            setNickname(Array.from(e.target.value).slice(0, NICKNAME_MAX_LENGTH).join(''));
            setUrl(undefined);
          }}
          onBlur={() => setNickname(cleanNickname(nickname))}
        />
        <span id={`${id}-hint`} className={styles.hint}>
          {messages.compare.nicknameHint}
        </span>
      </div>

      <p className={styles.privacy}>
        <svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true" focusable="false">
          <path
            d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
        <span>{messages.compare.privacy}</span>
      </p>

      {url ? (
        <div className={styles.result}>
          <label className={styles.field} htmlFor={`${id}-link`}>
            <span className={styles.label}>{messages.compare.link}</span>
            <input
              id={`${id}-link`}
              className={styles.input}
              value={url}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={copy}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
                <path d="M15.5 8.5V6a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
              </svg>
              {messages.compare.copy}
            </button>
            {canShare && (
              <button type="button" className={styles.secondary} onClick={share}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                </svg>
                {messages.compare.share}
              </button>
            )}
            <span className={styles.copied} role="status">
              {copied ? messages.compare.copied : ''}
            </span>
          </div>
        </div>
      ) : (
        <button type="button" className={styles.primary} onClick={create}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
            <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          </svg>
          {action}
        </button>
      )}
    </div>
  );
}
