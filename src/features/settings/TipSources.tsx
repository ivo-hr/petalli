import { useState } from 'react';
import type { Source } from '../../domain/wellness/types';
import type { MessageKey } from '../../i18n/en';
import { useI18n } from '../../i18n/i18n';
import { useWellnessContent } from '../wellness/useWellnessContent';

/** The credit each organisation asks for (see src/domain/wellness/content/sources.ts). */
const CREDIT: Record<string, MessageKey> = {
  MedlinePlus: 'about.credit.medlineplus',
  NCCIH: 'about.credit.nccih',
  CDC: 'about.credit.cdc',
  'EUR-Lex': 'about.credit.eu',
};

/**
 * Settings → About → "Sources for Wellness tips": every source page with the
 * credit its terms ask for, and a no-endorsement line. The tips content only
 * loads when this opens.
 */
export function TipSources() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full text-left">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-2xl bg-white/60 px-4 py-3 text-sm font-bold transition hover:bg-white"
      >
        {t('about.tipSources')}
        <span aria-hidden="true" className={`transition ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>
      {open && <SourceList />}
    </div>
  );
}

function SourceList() {
  const { t, locale } = useI18n();
  const content = useWellnessContent();
  if (!content) return null;
  const byOrg = new Map<string, Source[]>();
  for (const s of content.sources) byOrg.set(s.shortName, [...(byOrg.get(s.shortName) ?? []), s]);
  return (
    <div className="mt-3 space-y-4 px-1 text-sm" data-testid="tip-sources">
      <p className="text-ink-soft">{t('about.tipSourcesIntro')}</p>
      {[...byOrg].map(([org, list]) => (
        <section key={org}>
          <h3 className="font-extrabold">{org}</h3>
          {CREDIT[org] && <p className="text-xs font-semibold text-ink-soft">{t(CREDIT[org])}</p>}
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {list.map((s) => (
              <li key={s.id}>
                <a
                  href={s.urlByLocale?.[locale] ?? s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-dotted underline-offset-2"
                >
                  {s.titleByLocale?.[locale] ?? s.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
