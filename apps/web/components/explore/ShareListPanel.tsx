'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import {
  getPlaceName,
  LIST_LINK_MAX_LENGTH,
  listShareQuery,
  NICKNAME_MAX_LENGTH,
  toSharedList,
  type TravelList,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { listUrl } from '../../lib/list-link';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './ListsPanel.module.css';

const noSubscribe = () => () => {};

/**
 * "Paylaş" for a list or route (Phase 2 spec §5.4): an optional name, the privacy note, then
 * the link with Copy and Share. The link is built on the device; nothing is sent anywhere.
 */
export function ShareListPanel({ list, onClose }: { list: TravelList; onClose: () => void }) {
  const messages = useMessages();
  const locale = useLocale();
  const id = useId();
  const [nickname, setNickname] = useState('');
  const [url, setUrl] = useState<string>();
  const [tooLong, setTooLong] = useState(false);
  const [copied, setCopied] = useState(false);
  const listName = list.kind === 'route' ? (list.title ?? '') : messages.lists.kinds[list.kind];
  const country = getPlaceName(list.countryCode)?.[locale] ?? list.countryCode;
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === 'function',
    () => false,
  );

  function create() {
    const shared = toSharedList(nickname, list);
    if (listShareQuery(shared).length > LIST_LINK_MAX_LENGTH) {
      setTooLong(true);
      setUrl(undefined);
      return;
    }
    setTooLong(false);
    setUrl(listUrl(window.location.origin, shared));
    setCopied(false);
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      track({ name: 'list_shared', kind: list.kind, method: 'copy' });
    } catch {
      document.getElementById(`${id}-link`)?.focus();
    }
  }

  async function share() {
    if (!url) return;
    try {
      await navigator.share({
        title: `${country} · ${listName}`,
        text: format(messages.share_list.shareText, { country, list: listName }),
        url,
      });
      track({ name: 'list_shared', kind: list.kind, method: 'share' });
    } catch {
      // Closed the share sheet: nothing to do.
    }
  }

  return (
    <div className={styles.fromText} role="group" aria-labelledby={`${id}-title`}>
      <p id={`${id}-title`} className={styles.fromTextTitle}>
        {messages.share_list.title}
      </p>
      <label className={styles.field}>
        <span>{messages.share_list.nickname}</span>
        <input
          className={styles.input}
          value={nickname}
          maxLength={NICKNAME_MAX_LENGTH * 2}
          placeholder={messages.share_list.nicknamePlaceholder}
          onChange={(event) => {
            setNickname(event.target.value);
            setUrl(undefined);
          }}
        />
      </label>
      <p className={styles.help}>{messages.share_list.privacy}</p>
      {tooLong && <p className={styles.error}>{messages.share_list.tooLong}</p>}
      {url ? (
        <>
          <label htmlFor={`${id}-link`} className="visually-hidden">
            {messages.share_list.link}
          </label>
          <input
            id={`${id}-link`}
            className={styles.input}
            value={url}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className={styles.editButtons}>
            <button type="button" className={styles.secondary} onClick={onClose}>
              {messages.share_list.close}
            </button>
            <button type="button" className={styles.secondary} onClick={() => void copy()}>
              {copied ? messages.share_list.copied : messages.share_list.copy}
            </button>
            {canShare && (
              <button type="button" className={styles.addButton} onClick={() => void share()}>
                {messages.share_list.share}
              </button>
            )}
          </div>
          <p className={styles.help} role="status">
            {copied ? messages.share_list.copied : ''}
          </p>
        </>
      ) : (
        <div className={styles.editButtons}>
          <button type="button" className={styles.secondary} onClick={onClose}>
            {messages.share_list.close}
          </button>
          <button type="button" className={styles.addButton} onClick={create}>
            {messages.share_list.create}
          </button>
        </div>
      )}
    </div>
  );
}
