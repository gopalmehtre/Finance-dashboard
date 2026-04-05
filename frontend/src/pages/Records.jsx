import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);

const CATEGORIES = ['salary', 'freelance', 'investment', 'rental', 'food', 'transport', 'utilities', 'rent', 'healthcare', 'entertainment', 'shopping', 'education', 'other'];

const emptyForm = { amount: '', type: 'expense', category: 'food', date: new Date().toISOString().split('T')[0], note: '' };

function RecordModal({ record, onClose, onSaved }) {
  const [form, setForm] = useState(record ? {
    amount: record.amount, type: record.type, category: record.category,
    date: record.date?.split('T')[0], note: record.note || '',
  } : emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (record) {
        await api.put(`/records/${record.id}`, form);
      } else {
        await api.post('/records', form);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      if (err.response?.data?.errors) {
        setError(err.response.data.errors.map(e => e.message).join(', '));
      }
    } finally {
      setLoading(false);
    }
  };

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">{record ? 'Edit Record' : 'New Record'}</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Amount (₹)</label>
              <input className="form-input" type="number" step="0.01" min="0.01" value={form.amount}
                onChange={e => set('amount', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-input" value={form.type} onChange={e => set('type', e.target.value)}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input className="form-input" type="date" value={form.date}
                onChange={e => set('date', e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Note (optional)</label>
            <textarea className="form-input" rows={2} value={form.note}
              onChange={e => set('note', e.target.value)}
              style={{ resize: 'vertical' }} />
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : record ? 'Save Changes' : 'Create Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Records() {
  const { user, isAdmin, isAnalyst } = useAuth();
  const canWrite = isAdmin || isAnalyst;

  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const [filters, setFilters] = useState({
    page: 1, limit: 15, type: '', category: '', startDate: '', endDate: '', search: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      const res = await api.get('/records', { params });
      setRecords(res.data.data.records);
      setTotal(res.data.data.total);
      setTotalPages(res.data.data.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    setDeleting(id);
    try {
      await api.delete(`/records/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val, page: 1 }));
  const setPage = (p) => setFilters(f => ({ ...f, page: p }));

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Financial Records</div>
          <div className="page-subtitle">{total} total records</div>
        </div>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => { setEditRecord(null); setShowModal(true); }}>
            + New Record
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <input className="form-input" placeholder="Search category / note..." value={filters.search}
            onChange={e => setFilter('search', e.target.value)} />
          <select className="form-input" value={filters.type} onChange={e => setFilter('type', e.target.value)}>
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <select className="form-input" value={filters.category} onChange={e => setFilter('category', e.target.value)}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </select>
          <input className="form-input" type="date" value={filters.startDate}
            onChange={e => setFilter('startDate', e.target.value)} placeholder="From date" />
          <input className="form-input" type="date" value={filters.endDate}
            onChange={e => setFilter('endDate', e.target.value)} placeholder="To date" />
          <button className="btn btn-ghost" onClick={() => setFilters({ page: 1, limit: 15, type: '', category: '', startDate: '', endDate: '', search: '' })}>
            Clear
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : records.length === 0 ? (
          <div className="empty-state">No records found. {canWrite && 'Create your first record!'}</div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Note</th>
                  <th>By</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  {canWrite && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {records.map(r => {
                  const canEdit = isAdmin || (isAnalyst && r.created_by === user.id);
                  return (
                    <tr key={r.id}>
                      <td style={{ color: 'var(--text2)', whiteSpace: 'nowrap' }}>
                        {new Date(r.date).toLocaleDateString('en-IN')}
                      </td>
                      <td><span className={`badge badge-${r.type}`}>{r.type}</span></td>
                      <td style={{ textTransform: 'capitalize' }}>{r.category}</td>
                      <td style={{ color: 'var(--text2)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.note || '—'}
                      </td>
                      <td style={{ color: 'var(--text2)', fontSize: 12 }}>{r.creator_name || '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: r.type === 'income' ? 'var(--green)' : 'var(--red)', whiteSpace: 'nowrap' }}>
                        {r.type === 'income' ? '+' : '-'}{fmt(r.amount)}
                      </td>
                      {canWrite && (
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {canEdit ? (
                            <>
                              <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12, marginRight: 6 }}
                                onClick={() => { setEditRecord(r); setShowModal(true); }}>
                                Edit
                              </button>
                              <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }}
                                onClick={() => handleDelete(r.id)} disabled={deleting === r.id}>
                                {deleting === r.id ? '...' : 'Del'}
                              </button>
                            </>
                          ) : <span style={{ fontSize: 11, color: 'var(--text2)' }}>—</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="pagination">
              <span className="pagination-info">
                Showing {((filters.page - 1) * filters.limit) + 1}–{Math.min(filters.page * filters.limit, total)} of {total}
              </span>
              <button className="btn btn-ghost" style={{ padding: '6px 12px' }}
                disabled={filters.page <= 1} onClick={() => setPage(filters.page - 1)}>← Prev</button>
              <span style={{ fontSize: 13, color: 'var(--text2)' }}>{filters.page} / {totalPages}</span>
              <button className="btn btn-ghost" style={{ padding: '6px 12px' }}
                disabled={filters.page >= totalPages} onClick={() => setPage(filters.page + 1)}>Next →</button>
            </div>
          </>
        )}
      </div>

      {showModal && (
        <RecordModal
          record={editRecord}
          onClose={() => { setShowModal(false); setEditRecord(null); }}
          onSaved={() => { setShowModal(false); setEditRecord(null); load(); }}
        />
      )}
    </div>
  );
}
