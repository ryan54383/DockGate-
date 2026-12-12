import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(255,255,255,0.96)',
  border: '1px solid rgba(22,22,29,0.1)',
  borderRadius: '14px',
  fontSize: '12px',
  color: '#16161d',
  boxShadow: '0 12px 28px -12px rgba(22,22,29,0.22)',
};

const STATUS_SLICES = [
  { key: 'APPROVED', name: 'Approved', color: '#16a34a' },
  { key: 'CHECKED_IN', name: 'At Dock', color: '#8a3f14' },
  { key: 'REQUESTED', name: 'Pending', color: '#e8862a' },
  { key: 'COMPLETED', name: 'Completed', color: '#475569' },
  { key: 'NO_SHOW', name: 'Missed Slot', color: '#dc2626' },
  { key: 'CANCELLED', name: 'Cancelled', color: '#94a3b8' },
];

export default function SupervisorAnalyticsCharts({
  bays = [],
  bookings = [],
  dockTypeBreakdown = [],
  capacityPct = 0,
  openBaysCount = 0,
  avgDwellLabel = '38.5m',
  hoursForm = { startHour: 6, endHour: 22 },
}) {
  // 1. Arrivals by Hour (across operating shift)
  const startH = Number(hoursForm.startHour ?? 6);
  const endH = Number(hoursForm.endHour ?? 22);
  const hourCounts = new Map();
  for (let h = startH; h < endH; h += 1) {
    hourCounts.set(h, 0);
  }
  for (const b of bookings) {
    if (!b.slotStart) continue;
    const h = new Date(b.slotStart).getHours();
    if (hourCounts.has(h)) {
      hourCounts.set(h, (hourCounts.get(h) || 0) + 1);
    }
  }
  const hourlyData = Array.from(hourCounts.entries()).map(([h, count]) => ({
    hour: `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`,
    trucks: count,
  }));

  // 2. Status Breakdown Donut
  const statusData = STATUS_SLICES.map((s) => ({
    name: s.name,
    value: bookings.filter((b) => b.status === s.key).length,
    color: s.color,
  })).filter((s) => s.value > 0);

  const pieData =
    statusData.length > 0
      ? statusData
      : [{ name: 'No Bookings Yet', value: 1, color: '#e5e1d8' }];

  // 3. Dock Type Open Bays vs Bookings
  const dockChartData = dockTypeBreakdown.map((row) => ({
    name: row.label.split(' ')[0],
    'Open Bays': row.openBays,
    Bookings: row.bookingsCount,
  }));

  // 4. Turnaround Dwell Time Trend (real completed deliveries only — no fake placeholder curve)
  const completedBookings = bookings
    .filter((b) => b.checkedInAt && b.completedAt)
    .slice(0, 8)
    .reverse();

  const dwellData = completedBookings.map((b, idx) => ({
    label: b.bayId?.bayCode || `Truck ${idx + 1}`,
    minutes: Math.round(
      Math.max(
        1,
        (new Date(b.completedAt).getTime() -
          new Date(b.checkedInAt).getTime()) /
          60000
      )
    ),
  }));

  const missedRate = bookings.length
    ? Math.round(
        (bookings.filter((b) => b.status === 'NO_SHOW').length /
          bookings.length) *
          100
      )
    : 0;

  return (
    <div className="space-y-5">
      {/* Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
            Operational Capacity
          </span>
          <p className="font-mono text-3xl font-bold text-[#16a34a] mt-1 tabular-nums">
            {capacityPct}%
          </p>
          <p className="text-xs text-[#6e6e7a] mt-1">
            {openBaysCount} of {bays.length} bays open
          </p>
        </div>
        <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
            Avg. Turnaround Dwell
          </span>
          <p className="font-mono text-3xl font-bold text-[#16161d] mt-1 tabular-nums">
            {avgDwellLabel}
          </p>
          <p className="text-xs text-[#6e6e7a] mt-1">
            Target benchmark: &lt;45.0m
          </p>
        </div>
        <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
            Missed Slot Rate
          </span>
          <p className="font-mono text-3xl font-bold text-[#9a3412] mt-1 tabular-nums">
            {missedRate}%
          </p>
          <p className="text-xs text-[#6e6e7a] mt-1">
            Auto-released after 30 min grace
          </p>
        </div>
      </div>

      {/* 2x2 Interactive Graphs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Graph 1: Hourly Arrivals Bar Chart */}
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#16161d]">
              Scheduled Arrivals by Hour
            </h3>
            <p className="text-xs text-[#6e6e7a]">
              Truck volume across active shift hours ({startH}:00–{endH}:00)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hourlyData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e5e1d8"
                />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: '#6e6e7a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#6e6e7a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="trucks"
                  name="Trucks"
                  fill="#16161d"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Graph 2: Status Distribution Donut Chart */}
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#16161d]">
              Appointment Status Mix
            </h3>
            <p className="text-xs text-[#6e6e7a]">
              Live breakdown across {bookings.length} recorded appointments
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', color: '#4f4f5c' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Graph 3: Open Bays vs Bookings by Truck Type */}
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#16161d]">
              Capacity vs. Demand by Truck Type
            </h3>
            <p className="text-xs text-[#6e6e7a]">
              Open bays compared against scheduled bookings
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dockChartData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e5e1d8"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#6e6e7a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#6e6e7a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', color: '#4f4f5c' }}
                />
                <Bar
                  dataKey="Open Bays"
                  fill="#16a34a"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="Bookings"
                  fill="#8a3f14"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Graph 4: Turnaround Dwell Time vs 45m Target */}
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#16161d]">
              Turnaround Dwell Time (Minutes)
            </h3>
            <p className="text-xs text-[#6e6e7a]">
              Bay turnaround performance against the 45-minute target
            </p>
          </div>
          <div className="h-64 w-full">
            {dwellData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 rounded-[18px] bg-[#f5f2ec]/60 border border-[#16161d]/[0.06]">
                <p className="text-sm font-semibold text-[#16161d]">
                  No completed deliveries yet
                </p>
                <p className="text-xs text-[#6e6e7a] mt-1 max-w-xs">
                  Once a Gate Guard checks a truck in and out, live turnaround dwell times will plot here against the 45-minute target.
                </p>
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dwellData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="dg-dwell-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8a3f14" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#8a3f14" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e5e1d8"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#6e6e7a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 60]}
                  tick={{ fontSize: 11, fill: '#6e6e7a' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v) => [`${v} min`, 'Dwell Time']}
                />
                <ReferenceLine
                  y={45}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{
                    value: '45m target',
                    position: 'insideTopRight',
                    fill: '#dc2626',
                    fontSize: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#8a3f14"
                  strokeWidth={2.5}
                  fill="url(#dg-dwell-fill)"
                />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
