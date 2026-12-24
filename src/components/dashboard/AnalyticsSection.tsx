import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import type { AnalyticsSummary, SiteSettings } from '../../types/models';
import { formatCurrency } from '../../lib/api';

interface AnalyticsSectionProps {
  analytics: AnalyticsSummary;
  settings: SiteSettings;
}

export function AnalyticsSection({ analytics, settings }: AnalyticsSectionProps) {
  const kpis = [
    { label: 'Registered Patients', value: analytics.totalPatients.toLocaleString(), sub: 'Active portal & clinic records' },
    { label: 'Laboratory Investigations', value: analytics.totalOrders.toLocaleString(), sub: `${analytics.completedInvestigations} completed · ${analytics.pendingInvestigations} pending` },
    { label: 'Bookings (Daily / Weekly / Monthly)', value: `${analytics.dailyBookings} / ${analytics.weeklyBookings} / ${analytics.monthlyBookings}`, sub: `${analytics.pendingBookings} awaiting confirmation` },
    { label: 'Revenue Summary', value: formatCurrency(analytics.totalRevenue, settings.currencySymbol), sub: 'Orders & approved bookings' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-[#0B2545]">Reports & Analytics</h2>
        <p className="text-sm text-slate-500 mt-1">
          Operational overview combining demonstration records and live laboratory entries.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-5 rounded-lg border border-slate-200 bg-white">
            <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#0B2545] tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-lg border border-slate-200 bg-white">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0B2545]">7-Day Booking & Investigation Activity</h3>
            <p className="text-xs text-slate-500">Combined appointment requests and registered orders</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.bookingsByDay} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Volume"
                  stroke="#0D9488"
                  strokeWidth={2}
                  fill="url(#tealGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-lg border border-slate-200 bg-white">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0B2545]">Most Requested Laboratory Tests</h3>
            <p className="text-xs text-slate-500">Request frequency across bookings and orders</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.mostRequestedTests}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Requests" fill="#0B2545" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Revenue by Test Table */}
      <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-[#F6F8FB]">
          <h3 className="text-sm font-bold text-[#0B2545]">Top Tests Revenue Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-5 font-semibold">Laboratory Test</th>
                <th className="py-2.5 px-5 font-semibold text-right">Requests</th>
                <th className="py-2.5 px-5 font-semibold text-right">Est. Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.mostRequestedTests.map((row) => (
                <tr key={row.name}>
                  <td className="py-3 px-5 font-medium text-slate-900">{row.name}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">{row.count}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-[#0B2545]">
                    {formatCurrency(row.revenue, settings.currencySymbol)}
                  </td>
                </tr>
              ))}
              {analytics.mostRequestedTests.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-400 text-xs">
                    No test activity recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
