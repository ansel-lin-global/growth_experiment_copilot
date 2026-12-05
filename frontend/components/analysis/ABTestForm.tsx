'use client'

import { useState } from 'react'
import type { ABMetric, ABTestAnalysisRequest, VariantData } from '@/lib/api'
import { Button, Field, SelectField } from '@/components/ui'

const ALLOCATIONS: Record<string, number[]> = {
  '50/50': [0.5, 0.5],
  '60/40': [0.6, 0.4],
  '70/30': [0.7, 0.3],
  '80/20': [0.8, 0.2],
}

function VariantFields({ title, value, onChange }: { title: string; value: VariantData; onChange: (v: VariantData) => void }) {
  const set = (key: keyof VariantData, parse: (s: string) => number | string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [key]: parse(e.target.value) })
  const int = (s: string) => parseInt(s, 10) || 0

  return (
    <fieldset className="rounded-md border border-hairline-soft p-4">
      <legend className="px-1 text-sm font-semibold text-ink">{title}</legend>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name" value={value.name} onChange={set('name', (s) => s)} />
        <Field label="Users *" type="number" min="1" value={value.users} onChange={set('users', int)} />
        <Field label="Clicks" type="number" min="0" value={value.clicks} onChange={set('clicks', int)} />
        <Field label="Orders" type="number" min="0" value={value.orders} onChange={set('orders', int)} />
        <Field label="Revenue" type="number" min="0" step="any" className="col-span-2" value={value.revenue} onChange={set('revenue', (s) => Number(s) || 0)} />
      </div>
    </fieldset>
  )
}

export default function ABTestForm({ loading, onSubmit }: { loading: boolean; onSubmit: (r: ABTestAnalysisRequest) => void }) {
  const [metric, setMetric] = useState<ABMetric>('cvr')
  const [allocation, setAllocation] = useState('50/50')
  const [control, setControl] = useState<VariantData>({ name: 'control', users: 1000, clicks: 100, orders: 50, revenue: 5000 })
  const [treatment, setTreatment] = useState<VariantData>({ name: 'treatment', users: 1000, clicks: 120, orders: 65, revenue: 6000 })

  return (
    <form
      className="space-y-5 p-6"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ overall_metric_type: metric, variants: [control, treatment], expected_allocation: ALLOCATIONS[allocation] })
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Primary metric" value={metric} onChange={(e) => setMetric(e.target.value as ABMetric)}>
          <option value="cvr">CVR (orders / users)</option>
          <option value="ctr">CTR (clicks / users)</option>
          <option value="revenue_per_user">Revenue per user</option>
        </SelectField>
        <SelectField label="Expected split (SRM check)" value={allocation} onChange={(e) => setAllocation(e.target.value)}>
          {Object.keys(ALLOCATIONS).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </SelectField>
      </div>
      <VariantFields title="Variant A · control" value={control} onChange={setControl} />
      <VariantFields title="Variant B · treatment" value={treatment} onChange={setTreatment} />
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Analyzing…' : 'Run analysis'}
      </Button>
    </form>
  )
}
