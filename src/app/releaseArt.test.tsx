import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReleaseArt } from './releaseArt';

describe('release art', () => {
  it("draws this release's dessert, labelled for screen readers", () => {
    render(<ReleaseArt name="churro" label="This release's dessert: churro" />);
    expect(screen.getByRole('img', { name: "This release's dessert: churro" })).toHaveAttribute('data-release', 'churro');
  });

  it('draws nothing for a release without a drawing', () => {
    const { container } = render(<ReleaseArt name="no-such-dessert" label="x" />);
    expect(container).toBeEmptyDOMElement();
  });
});
