import { OPublisherSettingTab } from './index';
import { DEFAULT_SETTINGS } from '../types';
import type { App } from 'obsidian';
import type { OPublisherPlugin } from '../plugin';

class MockControl {
  disabled = false;
  value: string | boolean = '';
  desc = '';
  inputEl = { setCustomValidity: jest.fn(), setAttribute: jest.fn() };
  change!: (value: string | boolean) => Promise<void>;

  setValue(value: string | boolean) {
    this.value = value;
    return this;
  }
  setDisabled(disabled: boolean) {
    this.disabled = disabled;
    return this;
  }
  setPlaceholder() {
    return this;
  }
  onChange(change: MockControl['change']) {
    this.change = change;
    return this;
  }
  async enter(value: string | boolean) {
    this.setValue(value);
    await this.change(value);
  }
}

const mockControls: Record<string, MockControl> = {};

jest.mock(
  'obsidian',
  () => ({
    PluginSettingTab: class {
      containerEl = { empty: jest.fn(), createEl: jest.fn() };
    },
    Setting: class {
      control = new MockControl();
      setName(name: string) {
        mockControls[name] = this.control;
        return this;
      }
      setDesc(desc: string) {
        this.control.desc = desc;
        return this;
      }
      addText(add: (control: MockControl) => void) {
        add(this.control);
        return this;
      }
      addToggle = this.addText;
    },
  }),
  { virtual: true }
);

function display(settings = DEFAULT_SETTINGS) {
  const plugin = {
    settings,
    saveSettings: jest.fn(),
  } as unknown as OPublisherPlugin;
  new OPublisherSettingTab({} as App, plugin).display();
  return plugin;
}

describe('Publisher settings', () => {
  const ghost = 'Publish to Ghost';
  const cloudinary = 'Upload images to Cloudinary';

  it('opens with the saved values and ignores changes to disabled fields', async () => {
    const plugin = display({
      ...DEFAULT_SETTINGS,
      ghostSettings: {
        enabled: true,
        adminToken: 'id:secret',
        apiUrl: 'https://example.org/api',
        baseUrl: 'https://example.org',
      },
    });
    const token = mockControls['Ghost Admin Token'];
    expect(token.value).toBe('id:secret');
    expect(token.disabled).toBe(false);
    expect(token.desc).toBe('');
    await mockControls['Cloudinary API Key'].enter('ignored');
    expect(plugin.settings.cloudinarySettings.apiKey).toBe('');
    expect(plugin.saveSettings).not.toHaveBeenCalled();
  });

  it('only disables the selected target and preserves its values', async () => {
    const plugin = display();
    const token = mockControls['Ghost Admin Token'];
    const key = mockControls['Cloudinary API Key'];
    expect(token.disabled).toBe(true);
    expect(key.disabled).toBe(true);
    expect(mockControls[ghost].disabled).toBe(false);
    expect(plugin.saveSettings).not.toHaveBeenCalled();

    await mockControls[ghost].enter(true);
    await token.enter('id:secret');
    expect(token.disabled).toBe(false);
    expect(key.disabled).toBe(true);
    await mockControls[cloudinary].enter(true);
    await mockControls['Cloudinary Cloud Name'].enter('cloud');
    await key.enter('key');
    await mockControls['Cloudinary API Secret'].enter('secret');
    await mockControls[ghost].enter(false);
    expect(token.disabled).toBe(true);
    expect(key.disabled).toBe(false);
    expect(plugin.settings.ghostSettings.adminToken).toBe('id:secret');
    expect(plugin.settings.cloudinarySettings.enabled).toBe(true);
  });

  it('keeps drafts editable but only enables a complete target', async () => {
    const plugin = display();
    await mockControls[ghost].enter(true);
    expect(plugin.settings.ghostSettings.enabled).toBe(false);
    await mockControls['Ghost Site API URL'].enter('https://example.org/api');
    await mockControls['Ghost Site Base URL'].enter('https://example.org');
    const token = mockControls['Ghost Admin Token'];
    await token.enter('id:secret');
    expect(plugin.settings.ghostSettings.enabled).toBe(true);
    await token.enter('id:');
    expect(plugin.settings.ghostSettings.enabled).toBe(false);
    expect(plugin.settings.ghostSettings.adminToken).toBe('id:');
    expect(token.disabled).toBe(false);
    await token.enter('id:other');
    expect(plugin.settings.ghostSettings.enabled).toBe(true);
  });

  it.each([
    [ghost, 'Ghost Admin Token', 'invalid-token', 'id:secret'],
    [ghost, 'Ghost Admin Token', 'id:', 'id:secret'],
    [ghost, 'Ghost Site API URL', 'bad url', 'https://example.org/api/'],
    [ghost, 'Ghost Site Base URL', '/relative', 'https://example.org'],
    [
      ghost,
      'Ghost Site Base URL',
      'mailto:site@example.org',
      'http://localhost:2368',
    ],
    [cloudinary, 'Cloudinary Cloud Name', '   ', 'cloud'],
    [cloudinary, 'Cloudinary API Key', '   ', 'key'],
    [cloudinary, 'Cloudinary API Secret', '   ', 'secret'],
  ])(
    'validates %s / %s as it changes (case %#)',
    async (target, name, invalid, valid) => {
      display();
      const field = mockControls[name];
      expect(field.disabled).toBe(true);
      expect(field.desc).toBe('');
      await mockControls[target].enter(true);
      expect(field.disabled).toBe(false);
      expect(field.desc).not.toBe('');
      await field.enter(invalid);
      expect(field.desc.trim()).not.toBe('');
      expect(field.inputEl.setCustomValidity).toHaveBeenLastCalledWith(
        field.desc
      );
      expect(field.inputEl.setAttribute).toHaveBeenLastCalledWith(
        'aria-invalid',
        'true'
      );
      await mockControls[target].enter(false);
      expect(field.desc).toBe('');
      await mockControls[target].enter(true);
      expect(field.desc).not.toBe('');
      await field.enter(valid);
      expect(field.desc).toBe('');
      expect(field.inputEl.setCustomValidity).toHaveBeenLastCalledWith('');
      expect(field.inputEl.setAttribute).toHaveBeenLastCalledWith(
        'aria-invalid',
        'false'
      );
    }
  );

  it('keeps normalizing values as they are saved', async () => {
    const plugin = display();
    await mockControls[ghost].enter(true);
    await mockControls['Ghost Site API URL'].enter(
      ' https://example.org/api/ '
    );
    await mockControls[cloudinary].enter(true);
    await mockControls['Cloudinary API Secret'].enter(' secret ');
    expect(plugin.settings.ghostSettings.apiUrl).toBe(
      'https://example.org/api'
    );
    expect(plugin.settings.cloudinarySettings.apiSecret).toBe('secret');
    expect(plugin.saveSettings).toHaveBeenCalledTimes(4);
  });
});
