'use client'

import { useState } from 'react'
import { designExperiment, errorMessage, ExperimentDesignRequest, ExperimentDesignResponse } from '@/lib/api'
import ExperimentOutput from '@/components/ExperimentOutput'
import { Banner, Button, Card, CardHeader, Field, PageHeader } from '@/components/ui'

const num = (v: string) => (v.trim() === '' ? undefined : Number(v))

export default function ExperimentDesignPage() {
  const [description, setDescription] = useState('')
  const [baselineRate, setBaselineRate] = useState('0.1')
  const [mde, setMde] = useState('5')
  const [alpha, setAlpha] = useState('0.05')
  const [power, setPower] = useState('0.8')
  const [dailyTraffic, setDailyTraffic] = useState('1000')

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ response: ExperimentDesignResponse; request: ExperimentDesignRequest } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const mdePercent = num(mde)
    const request: ExperimentDesignRequest = {
      description,
      baseline_rate: num(baselineRate),
      minimum_detectable_effect: mdePercent === undefined ? undefined : mdePercent / 100,
      alpha: num(alpha) ?? 0.05,
      power: num(power) ?? 0.8,
      expected_daily_traffic: num(dailyTraffic),
    }

    try {
      setResult({ response: await designExperiment(request), request })
    } catch (err) {
      setError(errorMessage(err, 'Failed to design experiment'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <PageHeader
        title="Experiment Design"
        description="Describe the change you want to test. Add a baseline and MDE to get sample size and run time."
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Parameters" />
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-charcoal">Hypothesis *</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={5}
                className="w-full resize-none rounded-md border border-hairline bg-surface-card p-3 text-base outline-none focus:border-2 focus:border-info focus:p-[11px]"
                placeholder="e.g. A one-page checkout will increase purchase conversion for mobile users"
              />
            </label>

            <fieldset className="grid grid-cols-2 gap-4">
              <legend className="mb-3 text-sm font-semibold text-ink">Statistical inputs</legend>
              <Field label="Baseline rate" hint="Proportion, 0–1" type="number" step="any" min="0" max="1" value={baselineRate} onChange={(e) => setBaselineRate(e.target.value)} />
              <Field label="MDE (%)" hint="Relative lift" type="number" step="any" min="0" value={mde} onChange={(e) => setMde(e.target.value)} />
              <Field label="Alpha" type="number" step="0.01" min="0" max="1" value={alpha} onChange={(e) => setAlpha(e.target.value)} />
              <Field label="Power" type="number" step="0.01" min="0" max="1" value={power} onChange={(e) => setPower(e.target.value)} />
              <Field label="Daily traffic" hint="Users entering the test per day" className="col-span-2" type="number" min="1" value={dailyTraffic} onChange={(e) => setDailyTraffic(e.target.value)} />
            </fieldset>

            <Button type="submit" disabled={loading || !description.trim()} className="w-full">
              {loading ? 'Designing…' : 'Generate design'}
            </Button>
            {error && (
              <Banner tone="negative" title="Couldn't generate the design">
                {error}
              </Banner>
            )}
          </form>
        </Card>

        <div className="lg:col-span-7">
          {result ? (
            <ExperimentOutput result={result.response} inputs={result.request} />
          ) : (
            <Card className="flex min-h-[420px] flex-col items-center justify-center border-dashed bg-surface-doc p-10 text-center">
              <p className="font-semibold text-ink">No design yet</p>
              <p className="mt-1 max-w-sm text-[15px]">
                The blueprint, sample size and the AI rationale will appear here after you generate a design.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
