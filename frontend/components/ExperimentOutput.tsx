'use client'

import { useState } from 'react'
import { ExperimentDesignRequest, ExperimentDesignResponse } from '@/lib/api'
import Markdown from '@/components/Markdown'
import CopyButton from '@/components/CopyButton'
import { Badge, Card, CardHeader, cx, PillTabs, Stat } from '@/components/ui'

type Tab = 'blueprint' | 'rationale' | 'next-steps'

const isProvided = (value: unknown) => value !== undefined && value !== null

function missing(fields: [string, unknown][]) {
  const names = fields.filter(([, v]) => !isProvided(v)).map(([n]) => n)
  return names.length ? `Missing ${names.join(', ')}` : ''
}

export default function ExperimentOutput({
  result,
  inputs,
}: {
  result: ExperimentDesignResponse
  inputs: ExperimentDesignRequest
}) {
  const [tab, setTab] = useState<Tab>('blueprint')
  const { design_card: card, llm_explanation } = result
  const isReady = card.sample_size_per_variant !== null && card.estimated_duration_days !== null

  const sampleReason = missing([['baseline rate', inputs.baseline_rate], ['MDE', inputs.minimum_detectable_effect]])
  const durationReason = missing([
    ['baseline rate', inputs.baseline_rate],
    ['MDE', inputs.minimum_detectable_effect],
    ['daily traffic', inputs.expected_daily_traffic],
  ])

  const checklist = [
    ['Baseline metric value', isProvided(inputs.baseline_rate)],
    ['Minimum detectable effect (MDE)', isProvided(inputs.minimum_detectable_effect)],
    ['Daily traffic volume', isProvided(inputs.expected_daily_traffic)],
    ['Unit of randomization', isProvided(card.randomization_unit)],
    ['Traffic allocation', isProvided(card.traffic_allocation)],
    ['Target segment', isProvided(card.population)],
    ['Guardrail metrics', card.guardrail_metrics.length > 0],
  ] as const

  return (
    <Card>
      <CardHeader title="Experiment blueprint" aside={<Badge tone={isReady ? 'positive' : 'note'}>{isReady ? 'Ready' : 'Draft'}</Badge>} />

      <div className="border-b border-hairline-soft px-6 py-3">
        <PillTabs<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'blueprint', label: 'Blueprint' },
            { value: 'rationale', label: 'Rationale' },
            { value: 'next-steps', label: 'Next steps' },
          ]}
        />
      </div>

      <div className="p-6">
        {tab === 'blueprint' && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-bold text-ink">Objective</h3>
                <p className="mt-1 text-[15px] leading-[1.71]">{card.goal}</p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">Hypothesis</h3>
                <p className="mt-1 text-[15px] leading-[1.71] whitespace-pre-line">{card.hypothesis}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-md bg-surface-doc p-4 ring-1 ring-hairline-soft lg:grid-cols-4">
              <Stat label="Design" value={<span className="font-sans text-base font-semibold">{card.design_type}</span>} />
              <Stat label="Variants" value={<span className="font-sans text-base font-semibold">{card.variants}</span>} />
              <div>
                <Stat label="Sample size / variant" value={card.sample_size_per_variant?.toLocaleString() ?? '—'} />
                {!card.sample_size_per_variant && <p className="text-[13px] text-mute">{sampleReason}</p>}
              </div>
              <div>
                <Stat label="Duration" value={card.estimated_duration_days ? `${card.estimated_duration_days} days` : '—'} />
                {!card.estimated_duration_days && <p className="text-[13px] text-mute">{durationReason}</p>}
              </div>
            </div>

            <dl className="grid gap-4 md:grid-cols-3">
              {[
                ['Population', card.population, 'All eligible users (default)'],
                ['Randomization', card.randomization_unit, 'User level (default)'],
                ['Allocation', card.traffic_allocation, 'Even split (50/50)'],
              ].map(([label, value, fallback]) => (
                <div key={label} className="rounded-md border border-hairline-soft p-4">
                  <dt className="text-sm font-bold text-ink">{label}</dt>
                  <dd className={cx('mt-1 text-sm', !value && 'text-mute')}>{value || fallback}</dd>
                </div>
              ))}
            </dl>

            <div>
              <h3 className="mb-2 text-sm font-bold text-ink">Metrics</h3>
              <div className="flex flex-wrap gap-2 text-[13px] font-medium">
                {card.primary_metrics.map((m) => (
                  <span key={`p-${m}`} className="rounded-sm bg-ink px-2 py-1 text-on-dark">Primary · {m}</span>
                ))}
                {card.guardrail_metrics.map((m) => (
                  <span key={`g-${m}`} className="rounded-sm bg-negative-soft px-2 py-1 text-ink">Guardrail · {m}</span>
                ))}
                {card.secondary_metrics.map((m) => (
                  <span key={`s-${m}`} className="rounded-sm bg-surface-soft px-2 py-1 text-ink">Secondary · {m}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'rationale' && (
          <div>
            <div className="mb-2 flex justify-end">
              <CopyButton text={llm_explanation} />
            </div>
            <Markdown>{llm_explanation}</Markdown>
          </div>
        )}

        {tab === 'next-steps' && (
          <div className="space-y-8">
            <section>
              <h3 className="mb-3 text-sm font-bold text-ink">Inputs provided vs missing</h3>
              <ul className="divide-y divide-hairline-soft rounded-md border border-hairline-soft">
                {checklist.map(([label, ok]) => (
                  <li key={label} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                    <span>{label}</span>
                    <span className={cx('font-semibold', ok ? 'text-positive' : 'text-negative')}>{ok ? 'Provided' : 'Missing'}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="mb-3 text-sm font-bold text-ink">Outputs computed</h3>
              <ul className="divide-y divide-hairline-soft rounded-md border border-hairline-soft">
                {[
                  ['Sample size per variant', card.sample_size_per_variant, sampleReason],
                  ['Estimated duration', card.estimated_duration_days, durationReason],
                ].map(([label, value, reason]) => (
                  <li key={label as string} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                    <span>{label}</span>
                    {value ? (
                      <span className="font-semibold text-positive">Computed</span>
                    ) : (
                      <span className="text-right">
                        <span className="block font-semibold text-negative">Not computed</span>
                        <span className="text-[13px] text-mute">{reason}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </Card>
  )
}
