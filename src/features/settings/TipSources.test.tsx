import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/i18n';
import { TipSources } from './TipSources';

describe('Sources for Wellness tips', () => {
  it('lists every source with its credit and a no-endorsement line, linking the Spanish page in Spanish', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="es">
        <TipSources />
      </I18nProvider>,
    );
    const toggle = screen.getByRole('button', { name: 'Fuentes de los consejos de Bienestar' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    const list = await screen.findByTestId('tip-sources');
    expect(list).toHaveTextContent('no respaldan Petalli');
    expect(list).toHaveTextContent('Fuente: MedlinePlus, National Library of Medicine.');
    expect(list).toHaveTextContent('Fuente: CDC. Este material está disponible gratis en cdc.gov.');
    expect(list).toHaveTextContent('NCCIH');
    expect(screen.getByRole('link', { name: 'Dolor menstrual' })).toHaveAttribute('href', 'https://medlineplus.gov/spanish/periodpain.html');
    for (const a of screen.getAllByRole('link')) expect(a).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
