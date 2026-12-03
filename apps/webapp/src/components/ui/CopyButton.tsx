'use client';
import { Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslations } from '@/components/LocaleProvider';
import { CheckMark } from './CheckMark';

export function CopyButton({ value }: { value: string }) {
  const { t } = useTranslations();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={() =>
        void navigator.clipboard.writeText(value).then(
          () => setCopied(true),
          () => setCopied(false),
        )
      }
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-2 px-2 py-1 text-xs text-muted transition-[color,transform] duration-150 hover:text-white active:scale-95"
    >
      {copied ? (
        <span className="text-mint">
          <CheckMark className="h-3.5 w-3.5" />
        </span>
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span aria-live="polite">{t(copied ? 'Copied' : 'Copy')}</span>
    </button>
  );
}
