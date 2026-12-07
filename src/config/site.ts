/**
 * Site-wide configuration. Values that differ per deployment come from build-time
 * environment variables (see vite.config.ts and docs/HANDOVER.md).
 */
export const SITE = {
  /** Working name; the formal name is still to be decided (spec §16). */
  name: 'Air Combat Atlas',
  repository: __ACA_REPOSITORY__,
  defaultBranch: 'main',
  contentMode: __ACA_CONTENT_MODE__,
  buildTime: __ACA_BUILD_TIME__,
  commit: __ACA_COMMIT__,
  version: '0.1.0',
  /**
   * Atlas Studio entry point. Set VITE_ACA_STUDIO_ENABLED=false to close submissions
   * (e.g. when no reviewers are available — see docs/HANDOVER.md, "End of maintenance").
   */
  studioEnabled: import.meta.env.VITE_ACA_STUDIO_ENABLED !== 'false',
  /**
   * Language shown as the main name of every entry, whatever the interface language. Most
   * maneuver names are English originals (Immelmann, Split-S, chandelle…), so English leads
   * and the other language is shown underneath.
   */
  primaryNameLocale: 'en' as 'en' | 'zh-TW',
  /** Category listed first in the catalogue when no search or filter is active (the site's focus). */
  featuredCategory: 'air-combat',
  /** Planning target for the first release; a target, not a verified count. */
  entryTarget: 100,
} as const

export const GITHUB_URL = `https://github.com/${SITE.repository}`
