import { useState, useEffect } from 'react'
import {
  GitBranch, Wallet, TrendingUp, ShieldAlert,
  Activity, Play, AlertTriangle, Building2, Network
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart,
  Line, Cell
} from 'recharts'
import DependencyGraph from './DependencyGraph'
import './App.css'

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

const money = (value: number) =>
  value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  })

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
  body?: unknown
): Promise<T> {
  const response = await fetch(`${API}${endpoint}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    ...(body === undefined
      ? {}
      : { body: JSON.stringify(body) })
  })

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`)
  }

  return response.json()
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

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  const [analyzedName, setAnalyzedName] = useState('')

  async function runAnalysis(model: Business) {
    setLoading(true)
    setError('')

    try {
      const [sim, riskData, comparison, stressData] =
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

      setSimulation(sim)
      setRisk(riskData)
      setScenarios(comparison)
      setStress(stressData)

      setAnalyzedName(model.name)
      setAnalyzedBusiness({ ...model })

      setDirty(false)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to complete analysis'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    request<Business>('/business')
      .then((data) => {
        setBusiness(data)
        void runAnalysis(data)
      })
      .catch(() => {
        setError(
          'Unable to connect to the Afterbranch API.'
        )
      })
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

    setDirty(true)
  }

  const workforce = [...(stress?.workforce ?? [])]
    .sort((a, b) => a.employees - b.employees)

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
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Local development · v0.7
        </div>
      </aside>

      <main className="main-content">

        <header id="overview">
          <div>
            <p className="eyebrow">
              DECISION INTELLIGENCE
            </p>

            <h1>{analyzedName || 'Afterbranch'}</h1>

            <p className="muted">
              Operational performance and business risk analysis
            </p>
          </div>

          <button
            className="primary-button"
            disabled={loading || !business}
            onClick={() =>
              business && void runAnalysis(business)
            }
          >
            <Play size={16} />

            {loading
              ? 'Analyzing...'
              : 'Run simulation'}
          </button>
        </header>

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        {dirty && (
          <div className="notice">
            Business inputs changed. Run simulation to update results.
          </div>
        )}

        <div className="metrics-grid">

          <Metric
            title="Monthly revenue"
            value={
              simulation
                ? money(simulation.revenue)
                : '—'
            }
            icon={<Wallet size={19} />}
          />

          <Metric
            title="Operating profit"
            value={
              simulation
                ? money(simulation.profit)
                : '—'
            }
            icon={<TrendingUp size={19} />}
          />

          <Metric
            title="Expected profit"
            value={
              risk
                ? money(risk.expected_profit)
                : '—'
            }
            icon={<Activity size={19} />}
          />

          <Metric
            title="Probability of loss"
            value={
              risk
                ? `${risk.loss_probability.toFixed(2)}%`
                : '—'
            }
            icon={<ShieldAlert size={19} />}
          />

        </div>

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
                      step="any"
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

                    <td>
                      {scenario.scenario}
                    </td>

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
                  value={
                    `${simulation.unfulfilled_demand.toLocaleString()} units`
                  }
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
              Identify the business variables with the greatest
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

                      <td>
                        {item.change_percent}%
                      </td>

                      <td>
                        {money(item.profit)}
                      </td>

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

        <footer>
          Afterbranch v0.7 · Simulation results depend on model
          assumptions. Not a validated business forecast.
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
  icon: React.ReactNode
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