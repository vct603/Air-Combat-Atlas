import type { ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { Link } from 'react-router'
import { classifyLink } from '../lib/text-safety.ts'

/**
 * Renders contributed Markdown safely: raw HTML is skipped, only a small set of elements is
 * allowed, and links must be internal paths or https URLs. Internal links go through the
 * router so they respect the deployment base path.
 */
const ALLOWED = ['p', 'em', 'strong', 'del', 'ul', 'ol', 'li', 'a', 'code', 'blockquote', 'h2', 'h3', 'h4', 'br', 'hr']

function MarkdownLink({ href, children }: { href?: string; children?: ReactNode }) {
  const kind = href ? classifyLink(href) : null
  if (!href || !kind) return <span>{children}</span>
  if (kind === 'internal' && href.startsWith('/')) return <Link to={href}>{children}</Link>
  if (kind === 'internal') return <a href={href}>{children}</a>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

const components: Components = {
  a: ({ href, children }) => <MarkdownLink href={href}>{children}</MarkdownLink>,
}

export function Markdown({ children, className = 'prose-aca', lang }: { children: string; className?: string; lang?: string }) {
  return (
    <div className={className} lang={lang}>
      <ReactMarkdown
        skipHtml
        allowedElements={ALLOWED}
        unwrapDisallowed
        urlTransform={(url) => (classifyLink(url) ? url : '')}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
