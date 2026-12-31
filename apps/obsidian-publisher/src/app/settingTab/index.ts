import { App, PluginSettingTab, Setting } from 'obsidian';
import { OPublisherPlugin } from '../plugin';
import * as pluginManifest from '../../assets/manifest.json';
import produce from 'immer';
import { OPublisherSettings } from '../types';
import { isValidUrl } from '../utils/is-valid-url';
import { stripTrailingSlash } from '../utils/strip-trailing-slash';

interface TextField<K> {
  key: K;
  name: string;
  error: string;
  placeholder?: string;
  normalize?: (value: string) => string;
  isValid?: (value: string) => boolean;
}

const siteUrl = {
  placeholder: 'https://...',
  normalize: (value: string) => stripTrailingSlash(value.trim()),
  isValid: (value: string) => /^https?:\/\//i.test(value) && isValidUrl(value),
  error: 'Enter a full HTTP or HTTPS URL.',
};

export class OPublisherSettingTab extends PluginSettingTab {
  plugin: OPublisherPlugin;

  constructor(app: App, plugin: OPublisherPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;

    containerEl.empty();
    containerEl.createEl('h1', { text: pluginManifest.name });

    this.addTarget(
      'Ghost settings',
      'Publish to Ghost',
      (settings) => settings.ghostSettings,
      [
        {
          key: 'adminToken',
          name: 'Ghost Admin Token',
          isValid: (value) => /^[^:\s]+:[^:\s]+$/.test(value),
          error: 'Enter the Ghost Admin API key in the form id:secret.',
        },
        { key: 'apiUrl', name: 'Ghost Site API URL', ...siteUrl },
        { key: 'baseUrl', name: 'Ghost Site Base URL', ...siteUrl },
      ]
    );

    this.addTarget(
      'Cloudinary settings',
      'Upload images to Cloudinary',
      (settings) => settings.cloudinarySettings,
      [
        {
          key: 'cloudName',
          name: 'Cloudinary Cloud Name',
          error: 'Enter the cloud name from your Cloudinary dashboard.',
        },
        {
          key: 'apiKey',
          name: 'Cloudinary API Key',
          normalize: (value) => value.trim(),
          error: 'Enter your Cloudinary API key.',
        },
        {
          key: 'apiSecret',
          name: 'Cloudinary API Secret',
          normalize: (value) => value.trim(),
          error: 'Enter your Cloudinary API secret.',
        },
      ]
    );
  }

  private addTarget<K extends string>(
    heading: string,
    label: string,
    select: (
      settings: OPublisherSettings
    ) => { enabled: boolean } & Record<K, string>,
    fields: TextField<K>[]
  ): void {
    const { containerEl, plugin } = this;
    const refresh: Array<() => void> = [];
    containerEl.createEl('hr');
    containerEl.createEl('h3', { text: heading });

    // Keep the form editable while an incomplete target is inactive for publishing.
    let editing = select(plugin.settings).enabled;
    const toggleSetting = new Setting(containerEl).setName(label);
    const valid = (field: TextField<K>, values: Record<K, string>) => {
      const value = values[field.key];
      return field.isValid ? field.isValid(value) : !!value.trim();
    };

    const save = async (change?: (values: Record<K, string>) => void) => {
      plugin.settings = produce(plugin.settings, (draft) => {
        const target = select(draft);
        change?.(target);
        target.enabled =
          editing && fields.every((field) => valid(field, target));
      });
      toggleSetting.setDesc(
        editing && !select(plugin.settings).enabled
          ? 'Complete the fields below to activate this integration.'
          : ''
      );
      refresh.forEach((update) => update());
      await plugin.saveSettings();
    };

    toggleSetting.addToggle((toggle) =>
      toggle.setValue(editing).onChange((enabled) => {
        editing = enabled;
        return save();
      })
    );

    for (const field of fields) {
      const setting = new Setting(containerEl).setName(field.name);
      setting.addText((text) => {
        const update = () => {
          const error =
            editing && !valid(field, select(plugin.settings))
              ? field.error
              : '';
          text.setDisabled(!editing);
          setting.setDesc(error);
          text.inputEl.setCustomValidity(error);
          text.inputEl.setAttribute('aria-invalid', String(!!error));
        };

        text
          .setPlaceholder(field.placeholder ?? '...')
          .setValue(select(plugin.settings)[field.key])
          .onChange((value) => {
            if (!editing) return;
            return save((values) => {
              values[field.key] = field.normalize
                ? field.normalize(value)
                : value;
            });
          });

        refresh.push(update);
        update();
      });
    }
  }
}
