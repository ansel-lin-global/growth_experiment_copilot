'use client'

import { useState } from 'react'
import type { DiDDataPoint, DiDMetric } from '@/lib/api'
import { Button, Field, SelectField } from '@/components/ui'

type CellKey = `${DiDDataPoint['group']}_${DiDDataPoint['period']}`
type Cells = Record<CellKey, { users: number; outcome: number }>

const PERIODS = [
  { period: 'pre', title: 'Before the change' },
  { period: 'post', title: 'After the change' },
] as const
const GROUPS = ['treatment', 'control'] as const

export default function DiDForm({
  loading,
  onSubmit,
}: {
  loading: boolean
  onSubmit: (data: DiDDataPoint[], metric: DiDMetric) => void
}) {
  const [metric, setMetric] = useState<DiDMetric>('mean')
  const [cells, setCells] = useState<Cells>({
    treatment_pre: { users: 1000, outcome: 100 },
    treatment_post: { users: 1000, outcome: 150 },
    control_pre: { users: 1000, outcome: 90 },
    control_post: { users: 1000, outcome: 110 },
  })

  const update = (key: CellKey, field: 'users' | 'outcome', value: string) =>
    setCells((c) => ({ ...c, [key]: { ...c[key], [field]: field === 'users' ? parseInt(value, 10) || 0 : Number(value) || 0 } }))

  return (
    <form
      className="space-y-5 p-6"
      onSubmit={(e) => {
        e.preventDefault()
        const data = GROUPS.flatMap((group) =>
          PERIODS.map(({ period }) => ({ group, period, ...cells[`${group}_${period}`] })),
        )
        onSubmit(data, metric)
      }}
    >
      <SelectField label="Metric type" value={metric} onChange={(e) => setMetric(e.target.value as DiDMetric)}>
        <option value="mean">Mean (average value per user)</option>
        <option value="proportion">Proportion (outcome = event count)</option>
      </SelectField>

      {PERIODS.map(({ period, title }) => (
        <fieldset key={period} className="rounded-md border border-hairline-soft p-4">
          <legend className="px-1 text-sm font-semibold text-ink">{title}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {GROUPS.map((group) => {
              const key: CellKey = `${group}_${period}`
              return (
                <div key={key} className="grid grid-cols-2 gap-3">
                  <p className="col-span-2 text-sm font-medium capitalize">{group}</p>
                  <Field label="Users" type="number" min="1" value={cells[key].users} onChange={(e) => update(key, 'users', e.target.value)} />
                  <Field
                    label={metric === 'mean' ? 'Mean' : 'Events'}
                    type="number"
                    min="0"
                    step="any"
                    value={cells[key].outcome}
                    onChange={(e) => update(key, 'outcome', e.target.value)}
                  />
                </div>
              )
            })}
          </div>
        </fieldset>
      ))}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Analyzing…' : 'Run Difference-in-Differences'}
      </Button>
    </form>
  )
}
