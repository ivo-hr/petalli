import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ReactNode } from 'react';
import {
  PALETTE_IDS,
  PALETTE_PHASES,
  PALETTES,
  paletteColors,
  type Locale,
  type MascotLook,
  type PhaseKey,
  type Preferences,
} from '../../domain/types';
import { repo } from '../../db/repositories';
import { useI18n } from '../../i18n/i18n';
import { Chip, GlassCard } from '../../components/ui';
import { MascotAvatar } from '../mascot/Mascot';
import { AccessoryWheels, ColourDropdowns, KindWheel } from './FriendPickers';
import { mascotName } from '../mascot/greeting';
import { disconnectDevice } from '../../sync/cloud';
import { CloudSection } from './CloudSection';
import { AboutSection } from './AboutSection';
import { NotificationsSection } from './NotificationsSection';
import { disableNotifications, useNotifySettings } from '../../notify/notify';
import { useCloudStatus } from '../../sync/cloud';
import { defaultTempUnit } from '../../domain/recent';
import { VERSION_LABEL } from '../../app/about';
import { DataSection, TrackingSection } from './DataSection';

const SWATCH_PHASES: PhaseKey[] = ['menstruation', 'follicular', 'ovulation', 'luteal'];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <GlassCard>
      <h2 className="mb-3 font-bold">{title}</h2>
      {children}
    </GlassCard>
  );
}

/**
 * A collapsible group of settings cards. Closed, it shows a one-line summary
 * of what's inside; open, its cards appear below it.
 */
function Group({
  id,
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  id: string;
  title: string;
  summary: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="flex flex-col gap-4" aria-labelledby={`group-${id}`} data-testid={`group-${id}`}>
      <button
        type="button"
        id={`group-${id}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="glass puffy flex items-center justify-between gap-3 px-5 py-3.5 text-left transition active:scale-[0.99]"
      >
        <span className="min-w-0">
          <span className="block text-lg font-extrabold">{title}</span>
          <span className="block truncate text-sm text-ink-soft">{summary}</span>
        </span>
        <span className={`text-xl text-ink-soft transition ${open ? 'rotate-90' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>
      {open && children}
    </section>
  );
}

function SubLabel({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-ink-soft">{children}</h3>;
}

/** Colour pickers for the user's own palette (shown while it's chosen). */
function CustomPaletteEditor({ prefs }: { prefs: Preferences }) {
  const { t } = useI18n();
  const colors = prefs.customPalette ?? prefs.phaseColors;
  const set = (phase: PhaseKey, value: string) => {
    const next = { ...colors, [phase]: value };
    repo.savePrefs({ customPalette: next, ...(prefs.palette === 'custom' ? { phaseColors: next } : {}) });
  };
  return (
    <div className="mt-3 rounded-2xl bg-white/50 p-3" data-testid="custom-palette">
      <h3 className="text-sm font-bold">{t('settings.customPalette')}</h3>
      <p className="mb-2 text-xs text-ink-soft">{t('settings.customPaletteHint')}</p>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {PALETTE_PHASES.map((phase) => (
          <label key={phase} className="flex items-center gap-3 rounded-xl px-1 py-1 text-sm font-semibold">
            <input
              type="color"
              value={colors[phase]}
              onChange={(e) => set(phase, e.target.value)}
              className="size-9 shrink-0 cursor-pointer rounded-full border-2 border-white bg-transparent p-0 shadow-sm"
            />
            {t(`phase.${phase}`)}
          </label>
        ))}
      </div>
    </div>
  );
}

export function SettingsScreen({ prefs }: { prefs: Preferences }) {
  const { t } = useI18n();
  const look = prefs.mascot;
  const setLook = (patch: Partial<MascotLook>) => repo.patchMascot(patch);
  const palette = prefs.palette ?? 'garden'; // older installs had no palette id
  const customCount = useLiveQuery(() => repo.db.customSymptoms.filter((c) => !c.archived).count(), []) ?? 0;
  const cloud = useCloudStatus();
  const reminders = useNotifySettings();
  const summaries = {
    look: [mascotName(look, t), t(`palette.${palette}`), t(`settings.theme.${prefs.theme ?? 'system'}`)].join(' · '),
    tracking: t('settings.group.trackingSummary', {
      unit: prefs.tempUnit ?? defaultTempUnit(navigator.languages ?? []),
      count: customCount,
    }),
    data: [
      t(cloud.phase === 'on' ? 'settings.group.cloudOn' : 'settings.group.cloudOff'),
      t(reminders.enabled ? 'settings.group.remindersOn' : 'settings.group.remindersOff'),
    ].join(' · '),
    about: t('about.version', { version: VERSION_LABEL }),
  };

  const deleteAll = async () => {
    if (!window.confirm(t('settings.deleteConfirm'))) return;
    await disconnectDevice(); // stop syncing first; the cloud copy is not touched
    await disableNotifications(); // and remove this device's reminders from the server
    await repo.deleteEverything();
  };

  return (
    <div className="flex flex-col gap-4">
      <Group id="look" title={t('settings.group.look')} summary={summaries.look} defaultOpen>
        <Section title={t('settings.mascot')}>
          <div className="flex items-center gap-4">
            <div className="rounded-3xl bg-white/70 p-1 shadow-inner">
              <MascotAvatar look={look} size={88} cheerOnTap />
            </div>
            <NameInput look={look} onSave={(name) => setLook({ name })} />
          </div>

          <div className="mt-4" />
          <KindWheel look={look} setLook={setLook} />

          <ColourDropdowns look={look} setLook={setLook} />

          <SubLabel>{t('settings.accessories')}</SubLabel>
          <AccessoryWheels look={look} setLook={setLook} />
        </Section>

        <Section title={t('settings.colours')}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[...PALETTE_IDS, 'custom' as const].map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={palette === id}
                onClick={() =>
                  id === 'custom'
                    ? repo.savePrefs({
                        palette: 'custom',
                        // First time: start from the colours in use, ready to tweak.
                        customPalette: prefs.customPalette ?? { ...prefs.phaseColors },
                        phaseColors: paletteColors('custom', prefs.customPalette ?? prefs.phaseColors),
                      })
                    : repo.savePrefs({ palette: id, phaseColors: { ...PALETTES[id] } })
                }
                className={`flex flex-col items-start gap-2 rounded-2xl border p-3 text-left text-sm font-semibold transition ${
                  palette === id
                    ? 'border-leaf-deep bg-white shadow-[var(--shadow-glow)]'
                    : 'border-white/90 bg-white/50 hover:bg-white/80'
                }`}
              >
                <span className="flex gap-1" aria-hidden="true">
                  {SWATCH_PHASES.map((p) => (
                    <svg key={p} viewBox="0 0 12 16" className="h-6 w-4.5">
                      <path
                        d="M 6 15 C 1 11 0.5 6 6 1 C 11.5 6 11 11 6 15 Z"
                        fill={id === 'custom' ? (prefs.customPalette ?? prefs.phaseColors)[p] : PALETTES[id][p]}
                        stroke="white"
                      />
                    </svg>
                  ))}
                </span>
                {t(`palette.${id}`)}
              </button>
            ))}
          </div>
          {palette === 'custom' && <CustomPaletteEditor prefs={prefs} />}
        </Section>

        <Section title={t('settings.language')}>
          <div className="flex gap-2">
            {(['en', 'es'] as Locale[]).map((l) => (
              <Chip key={l} selected={prefs.locale === l} onClick={() => repo.savePrefs({ locale: l })}>
                {l === 'en' ? 'English' : 'Español'}
              </Chip>
            ))}
          </div>
          <SubLabel>{t('settings.weekStart')}</SubLabel>
          <div className="flex flex-wrap gap-2">
            {(['locale', 'monday', 'sunday'] as const).map((w) => (
              <Chip key={w} selected={prefs.weekStart === w} onClick={() => repo.savePrefs({ weekStart: w })}>
                {t(`settings.weekStart.${w}`)}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title={t('settings.theme')}>
          <div className="flex flex-wrap gap-2">
            {(['system', 'light', 'dark'] as const).map((m) => (
              <Chip key={m} selected={(prefs.theme ?? 'system') === m} onClick={() => repo.savePrefs({ theme: m })}>
                {t(`settings.theme.${m}`)}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title={t('settings.motion')}>
          <div className="flex flex-wrap gap-2">
            {(['system', 'on', 'off'] as const).map((m) => (
              <Chip key={m} selected={prefs.reducedMotion === m} onClick={() => repo.savePrefs({ reducedMotion: m })}>
                {t(`settings.motion.${m}`)}
              </Chip>
            ))}
          </div>
        </Section>
      </Group>

      <Group id="tracking" title={t('settings.group.tracking')} summary={summaries.tracking}>
        <TrackingSection prefs={prefs} />
      </Group>

      <Group id="data" title={t('settings.group.data')} summary={summaries.data}>
        <CloudSection />

        <NotificationsSection prefs={prefs} />

        <DataSection />

        <Section title={t('settings.privacy')}>
          <p className="text-sm text-ink-soft">{t('settings.privacyBody')}</p>
          <button
            type="button"
            onClick={deleteAll}
            className="mt-4 rounded-full border border-danger/40 bg-white/70 px-4 py-2 text-sm font-bold text-danger transition hover:bg-white"
          >
            {t('settings.deleteAll')}
          </button>
        </Section>
      </Group>

      <Group id="about" title={t('settings.group.about')} summary={summaries.about}>
        <AboutSection />
      </Group>
    </div>
  );
}

function NameInput({ look, onSave }: { look: MascotLook; onSave: (name: string | undefined) => void }) {
  const { t } = useI18n();
  const [value, setValue] = useState(look.name ?? '');
  return (
    <label className="flex flex-1 flex-col gap-1">
      <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t('settings.mascotName')}</span>
      <input
        type="text"
        maxLength={20}
        value={value}
        placeholder={mascotName({ ...look, name: undefined }, t)}
        onChange={(e) => {
          setValue(e.target.value);
          onSave(e.target.value.trim() || undefined);
        }}
        className="w-full rounded-2xl border border-white bg-white/70 px-4 py-2 font-semibold placeholder:text-ink-soft/70"
      />
    </label>
  );
}
