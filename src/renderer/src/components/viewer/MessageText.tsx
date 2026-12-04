import { memo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'

const REHYPE_PLUGINS = [rehypeSanitize]

const COMPONENTS: Components = {
  // Only real web links are clickable (target=_blank is routed to the system browser by
  // the window-open handler in main/index.ts). Anything else is shown as plain text.
  a: ({ href, children }) =>
    href && /^https?:\/\//i.test(href) ? (
      <a href={href} target="_blank" rel="noreferrer noopener">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  // The app's CSP blocks remote images anyway, so show a placeholder instead of a broken icon.
  img: ({ alt }) => <span className="md-image">[image{alt ? `: ${alt}` : ''}]</span>
}

function MessageText({ text }: { text: string }): JSX.Element {
  return (
    <div className="md">
      <ReactMarkdown rehypePlugins={REHYPE_PLUGINS} components={COMPONENTS}>
        {text}
      </ReactMarkdown>
    </div>
  )
}

// memo: the virtual list re-renders rows on scroll; don't re-parse unchanged text.
export default memo(MessageText)