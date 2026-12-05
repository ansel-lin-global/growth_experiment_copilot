import Link from 'next/link'
import { Card } from '@/components/ui'

const tools = [
  {
    href: '/agent',
    title: 'Agent Chat',
    body: 'Describe an idea or paste results in plain language. The agent picks the right tool and asks for anything missing.',
    cta: 'Start a chat',
  },
  {
    href: '/experiment-design',
    title: 'Experiment Design',
    body: 'Turn a hypothesis into a blueprint: metrics, variants, randomization, sample size per arm and run time.',
    cta: 'Design an experiment',
  },
  {
    href: '/analysis',
    title: 'Results Analysis',
    body: 'A/B tests with confidence intervals, p-values and SRM checks, or Difference-in-Differences for non-randomized rollouts.',
    cta: 'Analyze results',
  },
]

const facts = [
  ['Two-proportion z-test', 'Score-method CI for treatment − control'],
  ['Sample Ratio Mismatch', 'χ² check against the expected split, flagged first'],
  ['Difference-in-Differences', 'No CI or p-value invented when variance is unknown'],
  ['Same numbers everywhere', 'Chat and forms call one deterministic stats engine'],
]

export default function Home() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-20">
      <section className="max-w-3xl">
        <h1 className="text-[28px] leading-[1.3] font-bold sm:text-4xl sm:leading-[1.4]">
          Design, analyze and defend growth experiments.
        </h1>
        <p className="mt-4 text-lg">
          A copilot for PMs and marketers. Deterministic statistics for every number, with an LLM to plan the test and
          explain the result in plain words.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/agent"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-bold text-on-primary transition-colors hover:bg-primary-pressed"
          >
            Open Agent Chat
          </Link>
          <Link
            href="/analysis"
            className="inline-flex h-10 items-center rounded-md bg-surface-soft px-4 text-sm font-bold text-ink transition-colors hover:bg-hairline-soft"
          >
            Analyze an A/B test
          </Link>
        </div>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-3">
        {tools.map((t) => (
          <Link key={t.href} href={t.href} className="group">
            <Card className="flex h-full flex-col p-6 transition-colors group-hover:border-ink">
              <h2 className="text-lg font-semibold">{t.title}</h2>
              <p className="mt-2 flex-1 text-[15px] leading-[1.71]">{t.body}</p>
              <span className="mt-4 text-sm font-bold text-ink">{t.cta} →</span>
            </Card>
          </Link>
        ))}
      </section>

      <section className="mt-20 border-t border-hairline pt-8">
        <h2 className="text-xs font-bold text-mute uppercase">Statistical guardrails</h2>
        <dl className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([term, desc]) => (
            <div key={term}>
              <dt className="font-semibold text-ink">{term}</dt>
              <dd className="mt-1 text-sm">{desc}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
