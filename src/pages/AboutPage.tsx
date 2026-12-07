import { useTranslation } from 'react-i18next'
import { Markdown } from '../components/Markdown.tsx'
import { useDocumentTitle, useLang } from '../components/hooks.ts'
import aboutEn from '../locales/en/about.md?raw'
import aboutZh from '../locales/zh-TW/about.md?raw'

/** Splits "## Title" off the top of a Markdown document so it can become the page's <h1>. */
function splitTitle(markdown: string, fallback: string): [string, string] {
  const match = /^#{1,2} (.+)\n/.exec(markdown)
  return match ? [match[1] ?? fallback, markdown.slice(match[0].length)] : [fallback, markdown]
}

export default function AboutPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const [title, body] = splitTitle(lang === 'zh-TW' ? aboutZh : aboutEn, t('nav.about'))
  useDocumentTitle(t('nav.about'))
  return (
    <div className="mx-auto max-w-3xl px-4 py-6" lang={lang === 'zh-TW' ? 'zh-Hant-TW' : 'en'}>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <Markdown>{body}</Markdown>
    </div>
  )
}
