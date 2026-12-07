import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { SITE } from '../config/site.ts'
import { usePreferences } from '../stores/preferences.ts'
import { Icon } from './Icon.tsx'
import { SettingsMenu } from './SettingsMenu.tsx'

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-accent" />
      <path
        d="M32 10 L36 22 L36 30 L54 38 L54 42 L36 39 L35 50 L42 54 L42 57 L32 55 L22 57 L22 54 L29 50 L28 39 L10 42 L10 38 L28 30 L28 22 Z"
        className="fill-on-accent"
      />
    </svg>
  )
}

export function Header() {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const language = usePreferences((s) => s.language)
  const setLanguage = usePreferences((s) => s.setLanguage)
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setMenuOpen(false)
  }

  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/glossary', label: t('nav.glossary') },
    { to: '/about', label: t('nav.about') },
    { to: '/changelog', label: t('nav.changelog') },
    { to: '/contributors', label: t('nav.contributors') },
    ...(SITE.studioEnabled ? [{ to: '/studio', label: t('nav.studio') }] : []),
  ]
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-2 ${
      isActive ? 'text-accent' : 'text-ink'
    }`

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur supports-[backdrop-filter]:bg-canvas/75">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
        <Link to="/" className="flex items-center gap-2.5 rounded-md">
          <Logo />
          <span className="leading-tight">
            <span className="block text-[0.95rem] font-semibold tracking-tight">{SITE.name}</span>
            <span className="hidden text-xs text-muted sm:block">{t('site.tagline')}</span>
          </span>
        </Link>
        <nav aria-label={t('nav.main')} className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={navClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          <button
            type="button"
            className="btn-icon w-auto px-2 text-sm font-semibold"
            onClick={() => setLanguage(language === 'zh-TW' ? 'en' : 'zh-TW')}
            lang={language === 'zh-TW' ? 'en' : 'zh-Hant-TW'}
          >
            {language === 'zh-TW' ? 'EN' : '中文'}
          </button>
          <SettingsMenu />
          <button
            type="button"
            className="btn-icon lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} title={t('nav.menu')} />
          </button>
        </div>
      </div>
      {menuOpen ? (
        <nav id="mobile-nav" aria-label={t('nav.main')} className="border-t border-line px-4 py-2 lg:hidden">
          <ul className="grid gap-1">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={({ isActive }) => `block ${navClass({ isActive })}`}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
