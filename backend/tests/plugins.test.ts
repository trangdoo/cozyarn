import { renderHomeTopBanner, TRUSTED_PLUGINS } from '../src/modules/plugins/plugins.registry';

describe('Trusted Plugin Registry (P8)', () => {
  it('exposes only trusted static plugins', () => {
    const keys = TRUSTED_PLUGINS.map((p) => p.key);
    expect(keys).toEqual(['welcome_banner', 'discount_code']);
  });

  it('renders home.top banner only when welcome_banner is enabled', () => {
    expect(renderHomeTopBanner(['welcome_banner'])).toEqual(
      expect.objectContaining({ code: 'COZY10' }),
    );
    expect(renderHomeTopBanner(['discount_code'])).toBeNull();
  });
});
