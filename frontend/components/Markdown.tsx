import ReactMarkdown from 'react-markdown'

/** LLM report renderer styled with the doc-card typography (body-sm, 1.71 line height). */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="text-[15px] leading-[1.71] text-body">
      <ReactMarkdown
        components={{
          h1: ({ children }) => <h3 className="mt-6 mb-2 text-xl font-bold first:mt-0">{children}</h3>,
          h2: ({ children }) => (
            <h3 className="mt-6 mb-2 border-b border-hairline-soft pb-1 text-lg font-bold tracking-[-0.5px] first:mt-0">
              {children}
            </h3>
          ),
          h3: ({ children }) => <h4 className="mt-4 mb-1 font-semibold first:mt-0">{children}</h4>,
          p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
          ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5 marker:text-ash">{children}</ul>,
          ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5 marker:text-ash">{children}</ol>,
          strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
          a: ({ children, href }) => (
            <a href={href} className="text-link hover:underline">
              {children}
            </a>
          ),
          code: ({ children }) => (
            <code className="rounded-xs bg-surface-soft px-1.5 py-0.5 font-mono text-sm font-medium text-ink">
              {children}
            </code>
          ),
          hr: () => <hr className="my-4 border-hairline-soft" />,
          table: ({ children }) => (
            <div className="mb-3 overflow-x-auto">
              <table className="w-full border-collapse text-sm">{children}</table>
            </div>
          ),
          th: ({ children }) => <th className="border-b border-hairline px-2 py-1 text-left font-semibold text-ink">{children}</th>,
          td: ({ children }) => <td className="tabular border-b border-hairline-soft px-2 py-1">{children}</td>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
