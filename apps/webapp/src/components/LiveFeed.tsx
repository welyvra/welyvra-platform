'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { assetLabel, displayAmount, shortAddress } from '@/lib/format';
import type { Deposit, SyncStatus } from '@/types/api';
import { useTranslations } from './LocaleProvider';

const EVERY_MS = 4000;

type Feed = { deposits: Deposit[]; sync: SyncStatus[] };

/**
 * Deposits as the indexer records them. Polls a same-origin route while the tab is visible;
 * when a new deposit arrives it is highlighted and the rest of the page refreshes, so the charts
 * and counts above stay in step with the feed.
 */
export function LiveFeed({ initial, names }: { initial: Feed; names: Record<string, string> }) {
  const { t, tv } = useTranslations();
  const router = useRouter();
  const [feed, setFeed] = useState(initial);
  const [paused, setPaused] = useState(false);
  const [offline, setOffline] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [announcement, setAnnouncement] = useState('');
  const known = useRef(new Set(initial.deposits.map((d) => d.id)));
  const namesRef = useRef(names);
  namesRef.current = names;
  const tRef = useRef({ t, tv });
  tRef.current = { t, tv };

  useEffect(() => {
    if (paused) return;
    let stop = false;
    async function tick() {
      const { t, tv } = tRef.current;
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/live', { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as Feed;
        if (stop) return;
        const added = next.deposits.filter((d) => !known.current.has(d.id)).map((d) => d.id);
        for (const id of added) known.current.add(id);
        setFeed(next);
        setOffline(false);
        if (added.length) {
          setFresh(new Set(added));
          const first = next.deposits.find((d) => d.id === added[0]);
          if (first)
            setAnnouncement(
              added.length === 1
                ? t('New deposit: {amount} {asset}, {owner}', {
                    amount: displayAmount(first.amount),
                    asset: assetLabel(first.token_contract),
                    owner: first.customer_id
                      ? (namesRef.current[first.customer_id] ?? t('Customer'))
                      : tv('unattributed'),
                  })
                : t('{count} new deposits', { count: added.length }),
            );
          router.refresh();
        }
      } catch {
        if (!stop) setOffline(true);
      }
    }
    const timer = setInterval(tick, EVERY_MS);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [paused, router]);

  const lastLedger = Math.max(0, ...feed.sync.map((s) => s.last_ledger));
  const gap = feed.sync.some((s) => s.status !== 'ok');
  const state = paused ? 'paused' : offline ? 'offline' : 'live';

  return (
    <section aria-labelledby="live-title">
      {/* Only new deposits are announced, once, in one short sentence. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="live-title" className="flex items-center gap-2 font-display text-xl font-semibold">
          <span className="relative flex h-2.5 w-2.5" aria-hidden>
            {state === 'live' && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60 motion-reduce:hidden" />
            )}
            <span
              className={cn(
                'relative inline-flex h-2.5 w-2.5 rounded-full',
                state === 'live' ? 'bg-mint' : state === 'offline' ? 'bg-danger' : 'bg-muted',
              )}
            />
          </span>
          {t('Live deposits')}
        </h2>
        <div className="flex items-center gap-3 text-xs text-muted">
          {/* Not a live region: the ledger number changes every few seconds. New deposits are announced by the list. */}
          <span>
            {state === 'live'
              ? t('Listening · ledger {ledger}', { ledger: lastLedger || '—' })
              : state === 'offline'
                ? t('Connection lost, retrying')
                : t('Paused')}
            {gap && <span className="ml-2 text-warning">{t('gap detected')}</span>}
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="rounded-md border border-slate-2 px-2 py-1 text-white transition-colors hover:border-muted"
          >
            {paused ? t('Resume') : t('Pause')}
          </button>
        </div>
      </div>
      {feed.deposits.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          {t('Waiting for the first deposit. Send a testnet payment to a deposit address.')}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-2 border-y border-slate-2">
          {feed.deposits.map((d) => {
            const isNew = fresh.has(d.id);
            const owner = d.customer_id ? (names[d.customer_id] ?? t('Customer')) : null;
            return (
              <li
                key={d.id}
                className={cn(
                  'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 text-sm transition-colors duration-1000',
                  isNew && 'animate-roll bg-mint/5',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-2 w-2 rounded-full',
                    d.status === 'attributed' ? 'bg-mint' : 'bg-warning',
                  )}
                />
                <span className="min-w-0 truncate">
                  <Link href={`/deposits?deposit=${d.id}`} className="hover:text-iris">
                    {owner ?? tv('unattributed')}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-muted">
                    {d.routing_kind ? `${d.routing_kind}:${d.routing_value}` : t('no memo')} ·{' '}
                    {shortAddress(d.tx_hash, 6)}
                  </span>
                  {isNew && (
                    <span className="ml-2 rounded bg-mint/15 px-1.5 py-0.5 text-[11px] text-mint">
                      {t('new')}
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums">
                  {displayAmount(d.amount)}{' '}
                  <span className="text-muted">{assetLabel(d.token_contract)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
