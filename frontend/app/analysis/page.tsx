'use client'

import { useState } from 'react'
import {
  analyzeABTest,
  analyzeDiD,
  errorMessage,
  type ABTestAnalysisRequest,
  type ABTestAnalysisResponse,
  type CausalDiDResponse,
  type DiDDataPoint,
  type DiDMetric,
} from '@/lib/api'
import ABTestForm from '@/components/analysis/ABTestForm'
import DiDForm from '@/components/analysis/DiDForm'
import { ABTestResults, DiDResults } from '@/components/analysis/Results'
import { Banner, Card, CardHeader, PageHeader, PillTabs } from '@/components/ui'

type Mode = 'ab' | 'did' | 'uplift'
type Result = { mode: 'ab'; data: ABTestAnalysisResponse } | { mode: 'did'; data: CausalDiDResponse }

export default function AnalysisPage() {
  const [mode, setMode] = useState<Mode>('ab')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (fn: () => Promise<Result>, fallback: string) => {
    setLoading(true)
    setError(null)
    try {
      setResult(await fn())
    } catch (err) {
      setError(errorMessage(err, fallback))
    } finally {
      setLoading(false)
    }
  }

  const runAB = (req: ABTestAnalysisRequest) =>
    run(async () => ({ mode: 'ab', data: await analyzeABTest(req) }), 'Failed to analyze A/B test')
  const runDiD = (data: DiDDataPoint[], metric: DiDMetric) =>
    run(async () => ({ mode: 'did', data: await analyzeDiD(data, metric) }), 'Failed to analyze DiD experiment')

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <PageHeader title="Results Analysis" description="Paste aggregated results. Every number is computed by the stats engine; the LLM only writes the report." />

      <div className="mb-6">
        <PillTabs<Mode>
          value={mode}
          onChange={(m) => {
            setMode(m)
            setResult(null)
            setError(null)
          }}
          options={[
            { value: 'ab', label: 'A/B test' },
            { value: 'did', label: 'Difference-in-Differences' },
            { value: 'uplift', label: 'Uplift model', disabled: true, badge: 'Soon' },
          ]}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title={mode === 'ab' ? 'A/B test data' : 'Before / after data'} />
          {mode === 'ab' ? <ABTestForm loading={loading} onSubmit={runAB} /> : <DiDForm loading={loading} onSubmit={runDiD} />}
        </Card>

        <div className="space-y-6 lg:col-span-7">
          {error && (
            <Banner tone="negative" title="Analysis failed">
              {error}
            </Banner>
          )}
          {result?.mode === 'ab' && <ABTestResults result={result.data} />}
          {result?.mode === 'did' && <DiDResults result={result.data} />}
          {!result && !error && (
            <Card className="flex min-h-[420px] flex-col items-center justify-center border-dashed bg-surface-doc p-10 text-center">
              <p className="font-semibold text-ink">No results yet</p>
              <p className="mt-1 max-w-sm text-[15px]">
                Edit the sample numbers or enter your own, then run the analysis. The effect, its confidence interval and the
                report appear here.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
