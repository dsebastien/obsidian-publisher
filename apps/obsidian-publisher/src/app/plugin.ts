import { Plugin } from 'obsidian';
import { DEFAULT_SETTINGS, OPublisherSettings } from './types';
import { publishPosts } from './methods/publish-posts';
import { OPublisherSettingTab } from './settingTab';
import produce from 'immer';
import { log } from './utils/log';
import { isValidCloudinaryConfiguration } from './methods/is-valid-cloudinary-configuration';
import { isValidGhostConfiguration } from './methods/is-valid-ghost-configuration';

const publishActionText = 'Publish or update posts';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export class OPublisherPlugin extends Plugin {
  /**
   * The plugin settings are immutable
   */
  settings: OPublisherSettings = produce(
    DEFAULT_SETTINGS,
    () => DEFAULT_SETTINGS
  );

  /**
   * Executed as soon as the plugin loads
   */
  async onload() {
    log('Initializing', 'debug');
    await this.loadSettings();

    this.addRibbonIcon('box-glyph', publishActionText, () => {
      publishPosts(this.app.vault, this.app.metadataCache, this.settings);
    });

    this.addCommand({
      id: 'publish',
      name: publishActionText,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      editorCallback: (_editor, _view) => {
        publishPosts(this.app.vault, this.app.metadataCache, this.settings);
      },
    });

    // Add a settings screen for the plugin
    this.addSettingTab(new OPublisherSettingTab(this.app, this));
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onunload() {}

  /**
   * Load the plugin settings
   */
  async loadSettings() {
    log('Loading settings', 'debug');
    const data = asRecord(await this.loadData());
    const ghost = asRecord(data.ghostSettings);
    const cloudinary = asRecord(data.cloudinarySettings);

    this.settings = produce(DEFAULT_SETTINGS, (draft) => {
      draft.automaticPublication = data.automaticPublication === true;

      // Keep partially filled settings editable, but never enable an invalid service.
      for (const key of ['apiUrl', 'baseUrl', 'adminToken'] as const) {
        const value = ghost[key];
        if (typeof value === 'string') draft.ghostSettings[key] = value;
      }
      if (ghost.enabled === true) {
        draft.ghostSettings.enabled = isValidGhostConfiguration(
          draft.ghostSettings
        );
      }

      for (const key of ['cloudName', 'apiKey', 'apiSecret'] as const) {
        const value = cloudinary[key];
        if (typeof value === 'string') draft.cloudinarySettings[key] = value;
      }
      if (cloudinary.enabled === true) {
        draft.cloudinarySettings.enabled = isValidCloudinaryConfiguration(
          draft.cloudinarySettings
        );
      }
    });
    log('Settings loaded', 'debug');
  }

  /**
   * Save the plugin settings
   */
  async saveSettings() {
    log('Saving settings', 'debug');
    await this.saveData(this.settings);
  }
}
