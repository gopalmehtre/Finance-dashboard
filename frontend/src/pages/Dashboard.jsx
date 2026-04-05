import { useState, useEffect } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import api from '../api/axios';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const fmtShort = (n) => n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : n >= 1000 ? `₹${(n/1000).toFixed(0)}K` : `₹${n}`;

function StatCard({ label, value, sub, color, icon }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
        <span style={{ fontSize: 20 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, color }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text2)' }}>{sub}</div>}
    </div>
  );
}

const COLORS = ['#6c63ff', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#a855f7', '#84cc16'];

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ov, mo, cat, rec] = await Promise.all([
          api.get('/summary/overview'),
          api.get('/summary/monthly-trend'),
          api.get('/summary/category-wise'),
          api.get('/summary/recent-activity?limit=5'),
        ]);
        setOverview(ov.data.data);
        setMonthly(mo.data.data);
        setCategories(cat.data.data);
        setRecent(rec.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, margin: '0 auto 12px' }} />
        <div style={{ color: 'var(--text2)', fontSize: 13 }}>Loading dashboard...</div>
      </div>
    </div>
  );

  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Financial overview at a glance</div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text2)' }}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard label="Total Income" value={fmtShort(overview?.totalIncome || 0)} sub={`${overview?.incomeCount || 0} transactions`} color="var(--green)" icon="↑" />
        <StatCard label="Total Expense" value={fmtShort(overview?.totalExpense || 0)} sub={`${overview?.expenseCount || 0} transactions`} color="var(--red)" icon="↓" />
        <StatCard label="Net Balance" value={fmtShort(overview?.netBalance || 0)} sub="Income - Expenses" color={overview?.netBalance >= 0 ? 'var(--green)' : 'var(--red)'} icon="⊜" />
        <StatCard label="Total Records" value={overview?.totalRecords || 0} sub="All transactions" color="var(--accent2)" icon="◈" />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, marginBottom: 16 }}>
        {/* Monthly trend */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Monthly Trend</div>
          {monthly.length === 0 ? (
            <div className="empty-state" style={{ padding: 40 }}>No data for this year</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthly} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tick={{ fill: '#8b90a7', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={fmtShort} tick={{ fill: '#8b90a7', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v) => fmt(v)}
                />
                <Area type="monotone" dataKey="income" stroke="#22c55e" strokeWidth={2} fill="url(#colorIncome)" name="Income" />
                <Area type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} fill="url(#colorExpense)" name="Expense" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Expense by category pie */}
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Expense Breakdown</div>
          {expenseCategories.length === 0 ? (
            <div className="empty-state" style={{ padding: 40 }}>No expense data</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={expenseCategories} dataKey="total" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3}>
                    {expenseCategories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    formatter={(v) => fmt(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {expenseCategories.slice(0, 4).map((c, i) => (
                  <div key={c.category} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                    <span style={{ flex: 1, color: 'var(--text2)', textTransform: 'capitalize' }}>{c.category}</span>
                    <span style={{ fontWeight: 600 }}>{fmtShort(c.total)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>Recent Activity</div>
        {recent.length === 0 ? (
          <div className="empty-state">No recent transactions</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {recent.map(r => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--text2)' }}>{new Date(r.date).toLocaleDateString('en-IN')}</td>
                  <td style={{ textTransform: 'capitalize' }}>{r.category}</td>
                  <td style={{ color: 'var(--text2)' }}>{r.note || '—'}</td>
                  <td><span className={`badge badge-${r.type}`}>{r.type}</span></td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: r.type === 'income' ? 'var(--green)' : 'var(--red)' }}>
                    {r.type === 'income' ? '+' : '-'}{fmt(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
