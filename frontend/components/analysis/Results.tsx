import type { ABTestAnalysisResponse, CausalDiDResponse, ComparisonResult } from '@/lib/api'
import Markdown from '@/components/Markdown'
import CopyButton from '@/components/CopyButton'
import { Banner, Card, CardHeader, Stat } from '@/components/ui'

const pct = (p: number | null | undefined, digits = 2) => (p == null ? '—' : `${(p * 100).toFixed(digits)}%`)
const signed = (v: number, digits: number, unit = '') => `${v > 0 ? '+' : ''}${v.toFixed(digits)}${unit}`
const pValue = (p: number | null) => (p == null ? 'n/a' : p < 0.001 ? '< 0.001' : p.toFixed(3))

/** Interval strip: 95% CI with the point estimate, against a zero line. */
export function CIStrip({ lower, upper, estimate, format }: { lower: number; upper: number; estimate: number; format: (v: number) => string }) {
  const lo = Math.min(lower, 0)
  const hi = Math.max(upper, 0)
  const pad = (hi - lo) * 0.15 || 1
  const pos = (v: number) => `${((v - (lo - pad)) / (hi - lo + 2 * pad)) * 100}%`
  const excludesZero = lower > 0 || upper < 0

  return (
    <div>
      <div className="relative h-12" role="img" aria-label={`95% CI ${format(lower)} to ${format(upper)}, estimate ${format(estimate)}`}>
        <div className="absolute inset-x-0 top-4 h-px bg-hairline" />
        <div className="absolute top-1 h-7 w-px bg-mute" style={{ left: pos(0) }} />
        <div
          className={`absolute top-[11px] h-2.5 rounded-full ${excludesZero ? 'bg-primary' : 'bg-stone'}`}
          style={{ left: pos(lower), width: `calc(${pos(upper)} - ${pos(lower)})` }}
        />
        <div className="absolute top-[7px] -ml-2 h-[18px] w-[18px] rounded-full border-[3px] border-ink bg-surface-card" style={{ left: pos(estimate) }} />
        {[lower, upper].map((v, i) => (
          <span key={i} className="tabular absolute top-7 -translate-x-1/2 font-mono text-[13px] whitespace-nowrap text-mute" style={{ left: pos(v) }}>
            {format(v)}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[13px] text-mute">
        95% confidence interval for treatment − control. {excludesZero ? 'It excludes zero.' : 'It includes zero.'}
      </p>
    </div>
  )
}

function Comparison({ c }: { c: ComparisonResult }) {
  const isRate = c.metric_name !== 'Revenue per User'
  const fmt = (v: number) => (isRate ? signed(v * 100, 2, ' pp') : signed(v, 2))
  const tone = c.is_significant ? (c.absolute_difference > 0 ? 'positive' : 'negative') : undefined

  return (
    <Card className="p-6">
      <p className="text-lg font-semibold text-ink">
        {c.treatment_name} vs {c.control_name} · {c.metric_name}
      </p>
      <p className="mt-1 text-[15px]">
        {c.is_significant
          ? `Statistically significant at α = 0.05: ${c.absolute_difference > 0 ? 'treatment is better' : 'treatment is worse'}.`
          : 'Not statistically significant at α = 0.05.'}
      </p>
      <div className="mt-5 grid grid-cols-3 gap-4">
        <Stat label="Difference" value={fmt(c.absolute_difference)} tone={tone} />
        <Stat label="Relative uplift" value={signed(c.relative_uplift_percent, 1, '%')} tone={tone} />
        <Stat label="p-value" value={pValue(c.p_value)} />
      </div>
      <div className="mt-6">
        <CIStrip lower={c.ci_lower} upper={c.ci_upper} estimate={c.absolute_difference} format={fmt} />
      </div>
    </Card>
  )
}

function Report({ markdown }: { markdown: string }) {
  return (
    <Card className="bg-surface-doc">
      <CardHeader title="AI analysis report" aside={<CopyButton text={markdown} />} />
      <div className="p-6">
        <Markdown>{markdown}</Markdown>
      </div>
    </Card>
  )
}

export function ABTestResults({ result }: { result: ABTestAnalysisResponse }) {
  const { variants, comparisons, has_srm, srm_p_value, primary_metric } = result.structured_results
  const otherWarnings = result.warnings.filter((w) => !/sample ratio/i.test(w))

  return (
    <div className="space-y-6">
      {has_srm && (
        <Banner tone="negative" title="Sample Ratio Mismatch detected">
          The observed split differs from the expected allocation{srm_p_value != null && ` (p = ${pValue(srm_p_value)})`}.
          Check randomization and tracking before trusting the effect below.
        </Banner>
      )}

      {comparisons.map((c) => (
        <Comparison key={c.treatment_name} c={c} />
      ))}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-hairline-soft text-left text-ink">
              <tr>
                {['Variant', 'Users', 'CTR', 'CVR', 'RPU', 'AOV'].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold first:pl-6">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular font-mono text-[14px]">
              {variants.map((v) => (
                <tr key={v.name} className="border-b border-hairline-soft last:border-0">
                  <td className="px-4 py-2.5 pl-6 font-sans font-medium text-ink">{v.name}</td>
                  <td className="px-4 py-2.5">{v.users.toLocaleString()}</td>
                  <td className={`px-4 py-2.5 ${primary_metric === 'ctr' ? 'font-semibold text-ink' : ''}`}>{pct(v.ctr)}</td>
                  <td className={`px-4 py-2.5 ${primary_metric === 'cvr' ? 'font-semibold text-ink' : ''}`}>{pct(v.cvr)}</td>
                  <td className={`px-4 py-2.5 ${primary_metric === 'revenue_per_user' ? 'font-semibold text-ink' : ''}`}>{v.arpu?.toFixed(2) ?? '—'}</td>
                  <td className="px-4 py-2.5">{v.aov?.toFixed(2) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {otherWarnings.length > 0 && (
        <Banner tone="note" title="Things to keep in mind">
          <ul className="list-disc space-y-1 pl-5">
            {otherWarnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Banner>
      )}

      <Report markdown={result.llm_report_markdown} />
    </div>
  )
}

export function DiDResults({ result }: { result: CausalDiDResponse }) {
  const r = result.numeric_results
  const isRate = r.metric_type === 'proportion'
  const val = (v: number) => (isRate ? pct(v) : v.toFixed(2))
  const diff = (v: number) => (isRate ? signed(v * 100, 2, ' pp') : signed(v, 2))

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <p className="text-lg font-semibold text-ink">Difference-in-Differences estimate</p>
        <div className="mt-5 grid grid-cols-3 gap-4">
          <Stat label="DiD estimate" value={diff(r.did_estimate)} />
          <Stat label="p-value" value={pValue(r.p_value)} />
          <Stat label="Pre-period gap" value={diff(r.pre_difference)} />
        </div>
        {r.ci_lower != null && r.ci_upper != null ? (
          <div className="mt-6">
            <CIStrip lower={r.ci_lower} upper={r.ci_upper} estimate={r.did_estimate} format={diff} />
          </div>
        ) : (
          <p className="mt-4 text-[13px] text-mute">
            No CI or p-value: per-user variance can&apos;t be recovered from aggregate means.
          </p>
        )}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-hairline-soft text-left text-ink">
              <tr>
                <th className="py-2 pr-4 font-semibold">Group</th>
                <th className="py-2 pr-4 font-semibold">Before</th>
                <th className="py-2 pr-4 font-semibold">After</th>
                <th className="py-2 font-semibold">Change</th>
              </tr>
            </thead>
            <tbody className="tabular font-mono">
              {[
                ['Treatment', r.treatment_pre, r.treatment_post],
                ['Control', r.control_pre, r.control_post],
              ].map(([g, pre, post]) => (
                <tr key={g as string} className="border-b border-hairline-soft last:border-0">
                  <td className="py-2 pr-4 font-sans font-medium text-ink">{g}</td>
                  <td className="py-2 pr-4">{val(pre as number)}</td>
                  <td className="py-2 pr-4">{val(post as number)}</td>
                  <td className="py-2">{diff((post as number) - (pre as number))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Report markdown={result.llm_report_markdown} />
    </div>
  )
}
