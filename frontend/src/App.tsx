import { useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import {
  GitBranch, Wallet, TrendingUp, ShieldAlert,
  Activity, Play, AlertTriangle, Building2, Network,
  Save, Plus, Trash2, History, FolderOpen, Database
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart,
  Line, Cell
} from 'recharts'
import DependencyGraph from './DependencyGraph'
import './App.css'
import './Persistence.css'

const API = 'http://127.0.0.1:8000'

type Business = {
  name: string
  employees: number
  monthly_demand: number
  production_per_employee: number
  equipment_capacity: number
  supplier_capacity: number
  selling_price: number
  material_cost: number
  employee_salary: number
  fixed_expenses: number
}

type Simulation = {
  production: number
  unfulfilled_demand: number
  revenue: number
  expenses: number
  profit: number
  profit_margin: number
  bottleneck: string
}

type Risk = {
  expected_profit: number
  median_profit: number
  loss_probability: number
  best_outcome: number
  worst_outcome: number
  iterations: number
}

type Scenario = Risk & {
  scenario: string
}

type Stress = {
  break_even: {
    break_even_units: number | null
    achievable: boolean
    margin_of_safety: number | null
  }
  failure_thresholds: {
    minimum_demand: number | null
    minimum_supplier_capacity: number | null
    minimum_selling_price: number | null
    maximum_material_cost: number | null
  }
  sensitivity: {
    variable: string
    change_percent: number
    profit: number
    profit_change: number
    unprofitable: boolean
  }[]
  workforce: {
    employees: number
    production: number
    profit: number
    unfulfilled_demand: number
  }[]
}

type SavedBusiness = {
  id: number
  name: string
  configuration: Business
  created_at: string
  updated_at: string
}

type HistoryRecord = {
  id: number
  business_id: number
  business_snapshot: Business
  simulation: Simulation
  risk: Risk
  stress: Stress
  scenarios: Scenario[]
  created_at: string
}

const money = (value: number) =>
  value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  })

const dateTime = (value: string) =>
  new Date(value).toLocaleString()

const fields: {
  key: Exclude<keyof Business, 'name'>
  label: string
}[] = [
    { key: 'employees', label: 'Employees' },
    { key: 'monthly_demand', label: 'Monthly demand' },
    { key: 'production_per_employee', label: 'Units per employee' },
    { key: 'equipment_capacity', label: 'Equipment capacity' },
    { key: 'supplier_capacity', label: 'Supplier capacity' },
    { key: 'selling_price', label: 'Selling price ($)' },
    { key: 'material_cost', label: 'Material cost ($)' },
    { key: 'employee_salary', label: 'Monthly salary ($)' },
    { key: 'fixed_expenses', label: 'Fixed expenses ($)' }
  ]

async function request<T>(
  endpoint: string,
  body?: unknown,
  method?: string
): Promise<T> {
  const response = await fetch(`${API}${endpoint}`, {
    method: method ?? (
      body === undefined ? 'GET' : 'POST'
    ),
    headers: {
      'Content-Type': 'application/json'
    },
    ...(body === undefined
      ? {}
      : { body: JSON.stringify(body) })
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)

    throw new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : `API request failed: ${response.status}`
    )
  }

  return response.json()
}

async function calculateAnalysis(model: Business) {
  const [simulation, risk, scenarios, stress] =
    await Promise.all([
      request<Simulation>('/simulation', model),

      request<Risk>('/risk', {
        business: model,
        iterations: 10000,
        seed: 42
      }),

      request<Scenario[]>('/compare', {
        business: model,
        iterations: 10000,
        seed: 42
      }),

      request<Stress>('/stress', {
        business: model,
        max_employees: 30
      })
    ])

  return { simulation, risk, scenarios, stress }
}

function App() {
  const [business, setBusiness] =
    useState<Business | null>(null)

  const [analyzedBusiness, setAnalyzedBusiness] =
    useState<Business | null>(null)

  const [simulation, setSimulation] =
    useState<Simulation | null>(null)

  const [risk, setRisk] = useState<Risk | null>(null)
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [stress, setStress] = useState<Stress | null>(null)

  const [savedBusinesses, setSavedBusinesses] =
    useState<SavedBusiness[]>([])

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  const [history, setHistory] =
    useState<HistoryRecord[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [historicalId, setHistoricalId] =
    useState<number | null>(null)

  const selectedBusiness = savedBusinesses.find(
    (item) => item.id === selectedId
  )

  const configurationDirty = business !== null && (
    !selectedBusiness ||
    JSON.stringify(business) !==
    JSON.stringify(selectedBusiness.configuration)
  )

  const analysisDirty = business !== null && (
    JSON.stringify(business) !==
    JSON.stringify(analyzedBusiness)
  )

  const workforce = [...(stress?.workforce ?? [])]
    .sort((a, b) => a.employees - b.employees)

  function applyAnalysis(
    model: Business,
    result: {
      simulation: Simulation
      risk: Risk
      scenarios: Scenario[]
      stress: Stress
    }
  ) {
    setSimulation(result.simulation)
    setRisk(result.risk)
    setScenarios(result.scenarios)
    setStress(result.stress)
    setAnalyzedBusiness({ ...model })
    setHistoricalId(null)
  }

  function showError(err: unknown) {
    setError(
      err instanceof Error
        ? err.message
        : 'An unexpected error occurred.'
    )
  }

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const [model, saved] = await Promise.all([
          request<Business>('/business'),
          request<SavedBusiness[]>('/businesses')
        ])

        const analysis = await calculateAnalysis(model)

        if (!active) return

        setBusiness(model)
        setSavedBusinesses(saved)
        setSimulation(analysis.simulation)
        setRisk(analysis.risk)
        setScenarios(analysis.scenarios)
        setStress(analysis.stress)
        setAnalyzedBusiness({ ...model })

      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to initialize Afterbranch.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void initialize()

    return () => {
      active = false
    }
  }, [])

  function updateField(
    key: keyof Business,
    value: string | number
  ) {
    setBusiness((previous) =>
      previous
        ? { ...previous, [key]: value }
        : previous
    )

    setMessage('')
  }

  async function refreshBusinesses() {
    const data = await request<SavedBusiness[]>(
      '/businesses'
    )

    setSavedBusinesses(data)
  }

  async function refreshHistory(id: number) {
    const records = await request<HistoryRecord[]>(
      `/businesses/${id}/history`
    )

    setHistory(records)
  }

  async function runAnalysis() {
    if (!business) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      if (selectedId !== null) {
        const result = await request<HistoryRecord>(
          `/businesses/${selectedId}/analyze`,
          {
            business,
            iterations: 10000,
            seed: 42
          }
        )

        applyAnalysis(
          result.business_snapshot,
          result
        )

        await refreshHistory(selectedId)

        setMessage(
          'Simulation completed and saved to history.'
        )

      } else {
        const result = await calculateAnalysis(business)

        applyAnalysis(business, result)

        setMessage(
          'Simulation completed. Save the business to enable historical records.'
        )
      }

    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function saveBusiness(saveAsNew = false) {
    if (!business) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const updating =
        selectedId !== null && !saveAsNew

      const saved = await request<SavedBusiness>(
        updating
          ? `/businesses/${selectedId}`
          : '/businesses',
        business,
        updating ? 'PUT' : 'POST'
      )

      setSelectedId(saved.id)
      setBusiness(saved.configuration)
      setHistoricalId(null)

      await refreshBusinesses()
      await refreshHistory(saved.id)

      setMessage(
        updating
          ? 'Business configuration updated.'
          : 'Business saved successfully.'
      )

    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function loadBusiness(id: number) {
    if (
      configurationDirty &&
      !window.confirm('Discard unsaved configuration changes?')
    ) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const [saved, records] = await Promise.all([
        request<SavedBusiness>(`/businesses/${id}`),
        request<HistoryRecord[]>(
          `/businesses/${id}/history`
        )
      ])

      const result = await calculateAnalysis(
        saved.configuration
      )

      setBusiness(saved.configuration)
      setSelectedId(saved.id)
      setHistory(records)

      applyAnalysis(saved.configuration, result)

      setMessage(`Loaded ${saved.name}.`)

    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function newBusiness() {
    if (
      configurationDirty &&
      !window.confirm('Discard unsaved configuration changes?')
    ) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const defaults = await request<Business>('/business')

      const model = {
        ...defaults,
        name: 'New Business'
      }

      const result = await calculateAnalysis(model)

      setBusiness(model)
      setSelectedId(null)
      setHistory([])

      applyAnalysis(model, result)

      setMessage('New unsaved business created.')

    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function deleteBusiness() {
    if (selectedId === null) return

    const confirmed = window.confirm(
      'Delete this business and all of its simulation history? This cannot be undone.'
    )

    if (!confirmed) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      await request(
        `/businesses/${selectedId}`,
        undefined,
        'DELETE'
      )

      setSelectedId(null)
      setHistoricalId(null)
      setHistory([])

      await refreshBusinesses()

      setMessage(
        'Saved business deleted. Current configuration remains as an unsaved draft.'
      )

    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  function restoreHistory(record: HistoryRecord) {
    if (
      configurationDirty &&
      !window.confirm('Replace current unsaved inputs with this historical snapshot?')
    ) return

    setBusiness({ ...record.business_snapshot })

    applyAnalysis(
      record.business_snapshot,
      record
    )

    setHistoricalId(record.id)
    setError('')

    setMessage(
      `Viewing historical simulation from ${dateTime(record.created_at)}.`
    )
  }

  return (
    <div className="workspace">

      <aside className="sidebar">
        <div className="brand">
          <GitBranch size={28} />
          <span>afterbranch.</span>
        </div>

        <p className="sidebar-label">WORKSPACE</p>

        <nav>
          <a href="#overview">
            <Activity size={18} /> Overview
          </a>

          <a href="#saved-businesses">
            <Database size={18} /> Saved businesses
          </a>

          <a href="#business">
            <Building2 size={18} /> Business model
          </a>

          <a href="#dependencies">
            <Network size={18} /> Dependencies
          </a>

          <a href="#scenarios">
            <GitBranch size={18} /> Scenarios
          </a>

          <a href="#risk">
            <ShieldAlert size={18} /> Risk analysis
          </a>

          <a href="#stress">
            <AlertTriangle size={18} /> Stress testing
          </a>

          <a href="#workforce">
            <TrendingUp size={18} /> Optimization
          </a>

          <a href="#history">
            <History size={18} /> Simulation history
          </a>
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Local development · v0.8
        </div>
      </aside>

      <main className="main-content">

        <header id="overview">
          <div>
            <p className="eyebrow">
              DECISION INTELLIGENCE
            </p>

            <h1>
              {analyzedBusiness?.name || 'Afterbranch'}
            </h1>

            <p className="muted">
              Operational performance and business risk analysis
            </p>
          </div>

          <button
            className="primary-button"
            disabled={loading || !business}
            onClick={() => void runAnalysis()}
          >
            <Play size={16} />

            {loading
              ? 'Processing...'
              : 'Run simulation'}
          </button>
        </header>

        {error && (
          <div className="error">{error}</div>
        )}

        {message && (
          <div className="success-message">
            {message}
          </div>
        )}

        {analysisDirty && (
          <div className="notice">
            Business inputs changed. Run simulation to update results.
          </div>
        )}

        {historicalId !== null && (
          <div className="notice">
            Viewing historical simulation #{historicalId}.
            Saved configurations are unchanged until you save.
          </div>
        )}

        <div className="metrics-grid">

          <Metric
            title="Monthly revenue"
            value={simulation
              ? money(simulation.revenue)
              : '—'}
            icon={<Wallet size={19} />}
          />

          <Metric
            title="Operating profit"
            value={simulation
              ? money(simulation.profit)
              : '—'}
            icon={<TrendingUp size={19} />}
          />

          <Metric
            title="Expected profit"
            value={risk
              ? money(risk.expected_profit)
              : '—'}
            icon={<Activity size={19} />}
          />

          <Metric
            title="Probability of loss"
            value={risk
              ? `${risk.loss_probability.toFixed(2)}%`
              : '—'}
            icon={<ShieldAlert size={19} />}
          />

        </div>

        <section
          className="panel"
          id="saved-businesses"
        >
          <div className="section-heading">
            <h2>Business workspace</h2>
            <p>
              Manage persistent business configurations.
            </p>
          </div>

          <div className="business-toolbar">

            <select
              className="business-select"
              disabled={loading}
              value={selectedId ?? ''}
              onChange={(event) => {
                if (event.target.value) {
                  void loadBusiness(
                    Number(event.target.value)
                  )
                }
              }}
            >
              <option value="" disabled>
                Select a saved business
              </option>

              {savedBusinesses.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.name} (#{item.id})
                </option>
              ))}
            </select>

            <button
              className="secondary-button"
              disabled={loading}
              onClick={() => void newBusiness()}
            >
              <Plus size={16} />
              New business
            </button>

            <button
              className="primary-button"
              disabled={loading || !business}
              onClick={() => void saveBusiness()}
            >
              <Save size={16} />

              {selectedId === null
                ? 'Save business'
                : 'Update business'}
            </button>

            {selectedId !== null && (
              <>
                <button
                  className="secondary-button"
                  disabled={loading}
                  onClick={() => void saveBusiness(true)}
                >
                  <Plus size={16} />
                  Save as new
                </button>

                <button
                  className="danger-button"
                  disabled={loading}
                  onClick={() => void deleteBusiness()}
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              </>
            )}

          </div>

          <div className="workspace-status">
            <Database size={15} />

            <span>
              {selectedId === null
                ? 'Unsaved business'
                : configurationDirty
                  ? 'Unsaved configuration changes'
                  : `Saved business #${selectedId}`}
            </span>

            <span className="workspace-count">
              {savedBusinesses.length} saved businesses
            </span>
          </div>

          {savedBusinesses.length === 0 && (
            <div className="empty-state">
              <FolderOpen size={25} />
              <p>No saved businesses yet.</p>
              <span>
                Configure a business and click Save business.
              </span>
            </div>
          )}

        </section>

        <section className="panel" id="business">

          <div className="section-heading">
            <h2>Business configuration</h2>
            <p>
              Modify operational and financial assumptions.
            </p>
          </div>

          {business && (
            <fieldset disabled={loading}>
              <div className="input-grid">

                <label>
                  Business name

                  <input
                    value={business.name}
                    maxLength={100}
                    onChange={(event) =>
                      updateField(
                        'name',
                        event.target.value
                      )
                    }
                  />
                </label>

                {fields.map((field) => (
                  <label key={field.key}>
                    {field.label}

                    <input
                      type="number"
                      min="0"
                      step={
                        [
                          'selling_price',
                          'material_cost',
                          'employee_salary',
                          'fixed_expenses'
                        ].includes(field.key)
                          ? '0.01'
                          : '1'
                      }
                      value={business[field.key]}
                      onChange={(event) =>
                        updateField(
                          field.key,
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>
                ))}

              </div>
            </fieldset>
          )}

        </section>

        <section
          className="panel"
          id="dependencies"
        >
          <div className="section-heading">
            <h2>Business dependency explorer</h2>

            <p>
              Explore the relationships between resources,
              production and financial performance.
            </p>
          </div>

          {analyzedBusiness && simulation && (
            <DependencyGraph
              key={JSON.stringify(analyzedBusiness)}
              business={analyzedBusiness}
              simulation={simulation}
            />
          )}

        </section>

        <section className="panel" id="scenarios">

          <div className="section-heading">
            <h2>Scenario intelligence</h2>

            <p>
              Expected monthly profitability across scenarios.
            </p>
          </div>

          <div className="chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <BarChart data={scenarios}>

                <CartesianGrid
                  stroke="#263442"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="scenario"
                  stroke="#94a3b8"
                  fontSize={11}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={65}
                />

                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                />

                <Tooltip
                  contentStyle={{
                    background: '#19232e',
                    border: '1px solid #334155'
                  }}
                />

                <Bar
                  dataKey="expected_profit"
                  name="Expected profit"
                >
                  {scenarios.map((scenario) => (
                    <Cell
                      key={scenario.scenario}
                      fill={
                        scenario.expected_profit < 0
                          ? '#ef4444'
                          : '#2dd4bf'
                      }
                    />
                  ))}
                </Bar>

              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>Expected profit</th>
                  <th>Probability of loss</th>
                </tr>
              </thead>

              <tbody>
                {scenarios.map((scenario) => (
                  <tr key={scenario.scenario}>
                    <td>{scenario.scenario}</td>
                    <td>
                      {money(scenario.expected_profit)}
                    </td>
                    <td>
                      {scenario.loss_probability.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </section>

        <div className="two-column">

          <section className="panel" id="risk">

            <h2>Monte Carlo risk analysis</h2>

            <p className="muted">
              {risk?.iterations.toLocaleString()} simulated outcomes
            </p>

            {risk && (
              <>
                <DataRow
                  label="Median profit"
                  value={money(risk.median_profit)}
                />

                <DataRow
                  label="Best simulated outcome"
                  value={money(risk.best_outcome)}
                />

                <DataRow
                  label="Worst simulated outcome"
                  value={money(risk.worst_outcome)}
                />

                <DataRow
                  label="Probability of loss"
                  value={`${risk.loss_probability.toFixed(2)}%`}
                />

                <div className="risk-track">
                  <div
                    className="risk-fill"
                    style={{
                      width: `${risk.loss_probability}%`
                    }}
                  />
                </div>
              </>
            )}

          </section>

          <section className="panel" id="stress">

            <h2>Business vulnerabilities</h2>

            {simulation && stress && (
              <>
                <div className="warning-box">
                  <AlertTriangle size={20} />

                  <div>
                    <strong>
                      {simulation.bottleneck}
                    </strong>

                    <p>Current limiting factor</p>
                  </div>
                </div>

                <DataRow
                  label="Unfulfilled demand"
                  value={`${simulation.unfulfilled_demand.toLocaleString()} units`}
                />

                <DataRow
                  label="Break-even production"
                  value={String(
                    stress.break_even.break_even_units
                    ?? 'Unavailable'
                  )}
                />

                <DataRow
                  label="Margin of safety"
                  value={String(
                    stress.break_even.margin_of_safety
                    ?? 'Unavailable'
                  )}
                />

                <DataRow
                  label="Break-even selling price"
                  value={
                    stress.failure_thresholds.minimum_selling_price === null
                      ? 'Unavailable'
                      : money(
                        stress.failure_thresholds.minimum_selling_price
                      )
                  }
                />

                <DataRow
                  label="Break-even material cost"
                  value={
                    stress.failure_thresholds.maximum_material_cost === null
                      ? 'Unavailable'
                      : money(
                        stress.failure_thresholds.maximum_material_cost
                      )
                  }
                />
              </>
            )}

          </section>
        </div>

        <section className="panel" id="workforce">

          <div className="section-heading">
            <h2>Workforce optimization</h2>

            <p>
              Profitability under alternative staffing levels.
            </p>
          </div>

          {stress?.workforce[0] && (
            <div className="insight">
              Optimal modeled workforce:
              {' '}
              {stress.workforce[0].employees} employees
              {' · '}
              {money(stress.workforce[0].profit)}
            </div>
          )}

          <div className="chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <LineChart data={workforce}>

                <CartesianGrid
                  stroke="#263442"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="employees"
                  stroke="#94a3b8"
                />

                <YAxis stroke="#94a3b8" />

                <Tooltip
                  contentStyle={{
                    background: '#19232e',
                    border: '1px solid #334155'
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#2dd4bf"
                  strokeWidth={3}
                  dot={false}
                />

              </LineChart>
            </ResponsiveContainer>
          </div>

        </section>

        <section className="panel">

          <div className="section-heading">
            <h2>Sensitivity analysis</h2>

            <p>
              Identify variables with the greatest
              financial impact.
            </p>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Variable</th>
                  <th>Change</th>
                  <th>Profit</th>
                  <th>Profit impact</th>
                </tr>
              </thead>

              <tbody>
                {stress?.sensitivity
                  .slice(0, 10)
                  .map((item) => (
                    <tr
                      key={`${item.variable}-${item.change_percent}`}
                    >
                      <td>{item.variable}</td>

                      <td>{item.change_percent}%</td>

                      <td>{money(item.profit)}</td>

                      <td
                        className={
                          item.profit_change < 0
                            ? 'negative'
                            : 'positive'
                        }
                      >
                        {money(item.profit_change)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

        </section>

        <section className="panel" id="history">

          <div className="section-heading">
            <h2>Simulation history</h2>

            <p>
              Review previously recorded analyses and restore
              historical business configurations.
            </p>
          </div>

          {history.length === 0 ? (
            <div className="empty-state">
              <History size={28} />

              <p>No simulation history available.</p>

              <span>
                Save a business and run a simulation
                to create your first record.
              </span>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Date</th>
                    <th>Employees</th>
                    <th>Profit</th>
                    <th>Expected profit</th>
                    <th>Loss probability</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((record) => (
                    <tr
                      key={record.id}
                      className={
                        historicalId === record.id
                          ? 'history-active'
                          : ''
                      }
                    >
                      <td>#{record.id}</td>

                      <td>
                        {dateTime(record.created_at)}
                      </td>

                      <td>
                        {record.business_snapshot.employees}
                      </td>

                      <td>
                        {money(record.simulation.profit)}
                      </td>

                      <td>
                        {money(record.risk.expected_profit)}
                      </td>

                      <td>
                        {record.risk.loss_probability.toFixed(2)}%
                      </td>

                      <td>
                        <button
                          className="history-button"
                          disabled={loading}
                          onClick={() =>
                            restoreHistory(record)
                          }
                        >
                          View analysis
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section>

        <footer>
          Afterbranch v0.8 · PostgreSQL persistence ·
          Simulation results depend on model assumptions.
          Not a validated business forecast.
        </footer>

      </main>
    </div>
  )
}

function Metric({
  title,
  value,
  icon
}: {
  title: string
  value: string
  icon: ReactNode
}) {
  return (
    <div className="metric">
      <div className="metric-heading">
        <span>{title}</span>

        <span className="metric-icon">
          {icon}
        </span>
      </div>

      <strong>{value}</strong>
    </div>
  )
}

function DataRow({
  label,
  value
}: {
  label: string
  value: string
}) {
  return (
    <div className="data-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export default App