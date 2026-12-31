import { OPublisherPlugin } from './plugin';
import { DEFAULT_SETTINGS } from './types';

jest.mock('obsidian', () => ({ Plugin: class {} }), { virtual: true });
jest.mock('./methods/publish-posts', () => ({}));
jest.mock('./settingTab', () => ({}));

async function load(data: unknown) {
  const plugin = Object.create(OPublisherPlugin.prototype) as OPublisherPlugin;
  plugin.settings = DEFAULT_SETTINGS;
  plugin.loadData = jest.fn().mockResolvedValue(data);
  await plugin.loadSettings();
  return plugin.settings;
}

describe('Loading settings', () => {
  it.each([null, true, 'bad data', [], {}])(
    'falls back to defaults for %p',
    async (data) => {
      expect(await load(data)).toEqual(DEFAULT_SETTINGS);
    }
  );

  it('preserves valid integrations and rejects non-boolean flags', async () => {
    const ghostSettings = {
      enabled: true,
      apiUrl: 'https://example.org/api',
      baseUrl: 'https://example.org',
      adminToken: 'a:b',
    };
    expect(
      await load({
        automaticPublication: 'false',
        ghostSettings,
        cloudinarySettings: { enabled: 'true', cloudName: 'draft' },
      })
    ).toEqual({
      automaticPublication: false,
      ghostSettings,
      cloudinarySettings: {
        ...DEFAULT_SETTINGS.cloudinarySettings,
        cloudName: 'draft',
      },
    });
  });

  it('disables incomplete services without dropping usable fields', async () => {
    const settings = await load({
      automaticPublication: true,
      ghostSettings: {
        enabled: true,
        baseUrl: 'https://example.org',
        adminToken: 42,
      },
      cloudinarySettings: {
        enabled: true,
        cloudName: 'demo',
        apiKey: ' ',
        apiSecret: [],
      },
    });
    expect(settings.automaticPublication).toBe(true);
    expect(settings.ghostSettings.enabled).toBe(false);
    expect(settings.ghostSettings.baseUrl).toBe('https://example.org');
    expect(settings.ghostSettings.adminToken).toBe('');
    expect(settings.cloudinarySettings.enabled).toBe(false);
    expect(settings.cloudinarySettings.apiSecret).toBe('');
  });

  it('keeps a valid Cloudinary configuration if Ghost data is malformed', async () => {
    const cloudinarySettings = {
      enabled: true,
      cloudName: 'demo',
      apiKey: 'key',
      apiSecret: 'secret',
    };
    const settings = await load({ cloudinarySettings, ghostSettings: null });
    expect(settings.ghostSettings).toEqual(DEFAULT_SETTINGS.ghostSettings);
    expect(settings.cloudinarySettings).toEqual(cloudinarySettings);
  });
});
