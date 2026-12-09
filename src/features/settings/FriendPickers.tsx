import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ACCESSORY_COLOURS,
  FACEWEAR,
  HEADWEAR,
  MASCOT_KINDS,
  MASCOT_TINTS,
  MASCOT_TINT_NAMES,
  NECKWEAR,
  faceOf,
  neckOf,
  type AccessoryColour,
  type MascotLook,
} from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { MascotAvatar, MascotCloseUp } from '../mascot/Mascot';
import { PAINTS } from '../mascot/accessories';

export interface WheelItem<K extends string> {
  key: K;
  label: string;
  render: ReactNode;
}

const reduceMotion = () => document.documentElement.dataset.motion === 'reduce';

/**
 * A slot-machine style picker: items sit on a scroll-snapped strip and the one
 * that settles in the middle is chosen. Tapping an item chooses it too.
 */
export function SlotWheel<K extends string>({
  items,
  value,
  onChange,
  axis,
  itemSize,
  visible = 3,
  label,
  testId,
}: {
  items: WheelItem<K>[];
  value: K;
  onChange: (key: K) => void;
  axis: 'x' | 'y';
  /** Size of one slot along the axis, in px. */
  itemSize: number;
  /** Slots in view (odd), for vertical wheels. */
  visible?: number;
  label: string;
  testId?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  const first = useRef(true);
  const latest = useRef({ items, value, onChange });
  latest.current = { items, value, onChange };
  const index = Math.max(0, items.findIndex((i) => i.key === value));

  // Keep the chosen item centred (instantly the first time, smoothly after).
  useEffect(() => {
    const el = ref.current;
    if (!el?.scrollTo) return;
    const pos = index * itemSize;
    const current = axis === 'x' ? el.scrollLeft : el.scrollTop;
    if (Math.abs(current - pos) < 2) return;
    const behavior: ScrollBehavior = first.current || reduceMotion() ? 'auto' : 'smooth';
    el.scrollTo(axis === 'x' ? { left: pos, behavior } : { top: pos, behavior });
    first.current = false;
  }, [index, itemSize, axis]);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  const onScroll = () => {
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const { items: list, value: v, onChange: change } = latest.current;
      const pos = axis === 'x' ? el.scrollLeft : el.scrollTop;
      const i = Math.min(list.length - 1, Math.max(0, Math.round(pos / itemSize)));
      const key = list[i]?.key;
      if (key && key !== v) change(key);
    }, 140);
  };

  const pad = axis === 'x' ? `calc(50% - ${itemSize / 2}px)` : `${((visible - 1) / 2) * itemSize}px`;
  return (
    <div className="relative" data-testid={testId}>
      {/* the slot window: a soft frame around the middle item */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-10 rounded-2xl border-2 border-leaf-deep/70 shadow-[var(--shadow-glow)]"
        style={
          axis === 'x'
            ? { left: `calc(50% - ${itemSize / 2}px)`, width: itemSize, top: 0, bottom: 0 }
            : { top: ((visible - 1) / 2) * itemSize, height: itemSize, left: 2, right: 2 }
        }
      />
      <div
        ref={ref}
        role="group"
        aria-label={label}
        onScroll={onScroll}
        className={`wheel ${axis === 'x' ? 'wheel-x flex overflow-x-auto' : 'wheel-y flex flex-col overflow-y-auto'}`}
        style={{
          scrollSnapType: `${axis} mandatory`,
          ...(axis === 'x'
            ? { paddingLeft: pad, paddingRight: pad }
            : { paddingTop: pad, paddingBottom: pad, height: visible * itemSize }),
        }}
      >
        {items.map((item, i) => (
          <button
            key={item.key}
            type="button"
            aria-label={item.label}
            aria-pressed={i === index}
            title={item.label}
            onClick={() => onChange(item.key)}
            className={`flex shrink-0 items-center justify-center transition-opacity ${i === index ? 'opacity-100' : 'opacity-60'}`}
            style={{ scrollSnapAlign: 'center', [axis === 'x' ? 'width' : 'height']: itemSize }}
          >
            {item.render}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The friend type as a horizontal wheel. */
export function KindWheel({ look, setLook }: { look: MascotLook; setLook: (patch: Partial<MascotLook>) => void }) {
  const { t } = useI18n();
  const kind = MASCOT_KINDS.includes(look.kind) ? look.kind : 'ladybug';
  // The previews never change, so they're built once (not on every keystroke in the name).
  const kindItems = useMemo(
    () => MASCOT_KINDS.map((k) => ({ key: k, label: t(`mascot.${k}`), render: <MascotAvatar look={{ kind: k }} size={52} /> })),
    [t],
  );
  return (
    <div>
      <SlotWheel
        axis="x"
        itemSize={68}
        label={t('settings.friendKind')}
        testId="kind-wheel"
        value={kind}
        onChange={(k) => setLook({ kind: k, tint: undefined })}
        items={kindItems}
      />
      <p className="mt-1 text-center text-sm font-bold" aria-hidden="true">
        {t(`mascot.${kind}`)}
      </p>
    </div>
  );
}

type Area = 'head' | 'face' | 'neck';

/** Head, face and neck items as three vertical wheels of close-ups. */
export function AccessoryWheels({ look, setLook }: { look: MascotLook; setLook: (patch: Partial<MascotLook>) => void }) {
  const { t } = useI18n();
  const face = faceOf(look);
  const neck = neckOf(look);
  // Each close-up shows only that slot's item, so it's clear what it is.
  const bare: MascotLook = { kind: look.kind, tint: look.tint, accent: look.accent };
  const columns: {
    area: Area;
    title: string;
    value: string;
    none: string;
    items: readonly string[];
    name: (k: string) => string;
    wear: (k: string | undefined) => Partial<MascotLook>;
  }[] = [
    {
      area: 'head',
      title: t('settings.headwear'),
      value: look.headwear ?? 'none',
      none: t('headwear.none'),
      items: HEADWEAR,
      name: (k) => t(`headwear.${k as (typeof HEADWEAR)[number]}`),
      wear: (k) => ({ headwear: k as (typeof HEADWEAR)[number] | undefined }),
    },
    {
      area: 'face',
      title: t('settings.eyewear'),
      value: face ?? 'none',
      none: t('eyewear.none'),
      items: FACEWEAR,
      name: (k) => t(`eyewear.${k as (typeof FACEWEAR)[number]}`),
      // Choosing a face item also clears the flags older looks used.
      wear: (k) => ({ face: k as (typeof FACEWEAR)[number] | undefined, glasses: undefined, sunglasses: undefined }),
    },
    {
      area: 'neck',
      title: t('settings.extras'),
      value: neck ?? 'none',
      none: t('neck.none'),
      items: NECKWEAR,
      name: (k) => t(`neck.${k as (typeof NECKWEAR)[number]}`),
      wear: (k) => ({ neck: k as (typeof NECKWEAR)[number] | undefined, scarf: undefined }),
    },
  ];
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {columns.map((c) => {
          const slot = (k: string | undefined): Partial<MascotLook> =>
            c.area === 'head' ? { headwear: k as never } : c.area === 'face' ? { face: k as never } : { neck: k as never };
          return (
            <div key={c.area} className="flex min-w-0 flex-col items-center">
              <h3 className="mb-1 flex h-7 items-end justify-center text-center text-[11px] font-bold uppercase leading-tight tracking-wide text-ink-soft">{c.title}</h3>
              <div className="w-full rounded-2xl bg-white/50">
                <SlotWheel
                  axis="y"
                  itemSize={60}
                  visible={3}
                  label={c.title}
                  testId={`wheel-${c.area}`}
                  value={c.value}
                  onChange={(k) => setLook(c.wear(k === 'none' ? undefined : k))}
                  items={[
                    {
                      key: 'none',
                      label: c.none,
                      render: <MascotCloseUp look={bare} area={c.area} size={50} />,
                    },
                    ...c.items.map((k) => ({
                      key: k,
                      label: c.name(k),
                      render: <MascotCloseUp look={{ ...bare, ...slot(k) }} area={c.area} size={50} />,
                    })),
                  ]}
                />
              </div>
              <p className="mt-1 line-clamp-2 min-h-8 text-center text-xs font-semibold leading-tight" data-testid={`worn-${c.area}`}>
                {c.value === 'none' ? c.none : c.name(c.value)}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-1 text-center text-xs text-ink-soft">{t('settings.accessoriesHint')}</p>
    </div>
  );
}

/** Plain accessory colours show as one colour; the others as their two colours. */
const SOLID_ACCENTS = new Set<AccessoryColour>(['pink', 'lilac', 'sky', 'mint', 'sunny']);

export function accentSwatch(c: AccessoryColour): string {
  const p = PAINTS[c];
  if (SOLID_ACCENTS.has(c)) return p.main;
  if (p.pattern === 'stripes')
    return `repeating-linear-gradient(90deg, ${p.main} 0 5px, ${p.second} 5px 10px)`;
  return `linear-gradient(135deg, ${p.main} 0 55%, ${p.second} 55% 100%)`;
}

interface DropdownOption {
  key: string;
  label: string;
  swatch: string;
}

/** A compact colour dropdown: closed it shows the current swatch and name. */
export function ColourDropdown({
  label,
  value,
  options,
  onChange,
  testId,
}: {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (key: string) => void;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = options.find((o) => o.key === value) ?? options[0]!;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={box} className="relative min-w-0 flex-1" data-testid={testId}>
      <span id={`${id}-label`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-soft">
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-2xl border border-white bg-white/70 px-3 py-2 text-left text-sm font-semibold"
      >
        <span className="size-6 shrink-0 rounded-full border-2 border-white shadow-sm" style={{ background: current.swatch }} />
        <span id={`${id}-value`} className="min-w-0 flex-1 truncate">
          {current.label}
        </span>
        <span className={`text-ink-soft transition ${open ? 'rotate-90' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="glass absolute inset-x-0 top-full z-30 mt-1 max-h-72 min-w-48 overflow-y-auto p-1.5"
        >
          {options.map((o) => (
            <li key={o.key}>
              <button
                type="button"
                role="option"
                aria-selected={o.key === value}
                onClick={() => {
                  onChange(o.key);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm font-semibold ${
                  o.key === value ? 'bg-white shadow-sm' : 'hover:bg-white/60'
                }`}
              >
                <span className="size-5 shrink-0 rounded-full border-2 border-white shadow-sm" style={{ background: o.swatch }} />
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Body colour and accessory colour, side by side. */
export function ColourDropdowns({ look, setLook }: { look: MascotLook; setLook: (patch: Partial<MascotLook>) => void }) {
  const { t } = useI18n();
  const ORIGINAL = 'conic-gradient(#f792b8, #fcc08f, #9fdcae, #b4b6f5, #f792b8)';
  return (
    <div className="mt-4 flex gap-2">
      <ColourDropdown
        label={t('settings.mascotColour')}
        testId="tint-dropdown"
        value={look.tint ?? 'default'}
        onChange={(k) => setLook({ tint: k === 'default' ? undefined : k })}
        options={[
          { key: 'default', label: t('settings.mascotColourDefault'), swatch: ORIGINAL },
          ...MASCOT_TINTS.map((c) => ({ key: c, label: t(`settings.tint.${MASCOT_TINT_NAMES[c]}` as never), swatch: c })),
        ]}
      />
      <ColourDropdown
        label={t('settings.accessoryColour')}
        testId="accent-dropdown"
        value={look.accent ?? 'default'}
        onChange={(k) => setLook({ accent: k === 'default' ? undefined : (k as AccessoryColour) })}
        options={[
          { key: 'default', label: t('settings.accessoryColourDefault'), swatch: ORIGINAL },
          ...ACCESSORY_COLOURS.map((c) => ({ key: c, label: t(`accent.${c}`), swatch: accentSwatch(c) })),
        ]}
      />
    </div>
  );
}
