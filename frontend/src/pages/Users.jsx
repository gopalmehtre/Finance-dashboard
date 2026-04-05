import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

function UserModal({ user: existingUser, onClose, onSaved }) {
  const [form, setForm] = useState(existingUser ? {
    name: existingUser.name, email: existingUser.email,
    role: existingUser.role, status: existingUser.status, password: '',
  } : { name: '', email: '', password: '', role: 'viewer', status: 'active' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const payload = { ...form };
      if (existingUser && !payload.password) delete payload.password;
      if (existingUser) {
        await api.put(`/users/${existingUser.id}`, payload);
      } else {
        await api.post('/users', payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      if (err.response?.data?.errors) setError(err.response.data.errors.map(e => e.message).join(', '));
    } finally { setLoading(false); }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">{existingUser ? 'Edit User' : 'Create User'}</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{existingUser ? 'New Password (leave blank to keep)' : 'Password'}</label>
            <input className="form-input" type="password" value={form.password}
              onChange={e => set('password', e.target.value)} minLength={6}
              required={!existingUser} placeholder={existingUser ? '••••••' : ''} />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-input" value={form.role} onChange={e => set('role', e.target.value)}>
                <option value="viewer">Viewer</option>
                <option value="analyst">Analyst</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : existingUser ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [filters, setFilters] = useState({ page: 1, limit: 20, role: '', status: '', search: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      const res = await api.get('/users', { params });
      setUsers(res.data.data.users);
      setTotal(res.data.data.total);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/users/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    } finally { setDeleting(null); }
  };

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v, page: 1 }));

  const roleColors = { admin: 'var(--accent)', analyst: 'var(--yellow)', viewer: 'var(--text2)' };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">User Management</div>
          <div className="page-subtitle">{total} users</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditUser(null); setShowModal(true); }}>
          + New User
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <input className="form-input" placeholder="Search name or email..." value={filters.search}
            onChange={e => setFilter('search', e.target.value)} />
          <select className="form-input" value={filters.role} onChange={e => setFilter('role', e.target.value)}>
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="analyst">Analyst</option>
            <option value="viewer">Viewer</option>
          </select>
          <select className="form-input" value={filters.status} onChange={e => setFilter('status', e.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button className="btn btn-ghost" onClick={() => setFilters({ page: 1, limit: 20, role: '', status: '', search: '' })}>
            Clear
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : users.length === 0 ? (
          <div className="empty-state">No users found</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td style={{ color: 'var(--text2)', fontSize: 12 }}>{u.id}</td>
                  <td style={{ fontWeight: 500 }}>
                    {u.name}
                    {u.id === currentUser.id && (
                      <span style={{ fontSize: 10, color: 'var(--accent2)', marginLeft: 8, background: 'rgba(108,99,255,0.15)', padding: '1px 6px', borderRadius: 4 }}>You</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text2)' }}>{u.email}</td>
                  <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                  <td><span className={`badge badge-${u.status}`}>{u.status}</span></td>
                  <td style={{ color: 'var(--text2)', fontSize: 12 }}>
                    {new Date(u.created_at).toLocaleDateString('en-IN')}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12, marginRight: 6 }}
                      onClick={() => { setEditUser(u); setShowModal(true); }}>
                      Edit
                    </button>
                    {u.id !== currentUser.id && (
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => handleDelete(u.id)} disabled={deleting === u.id}>
                        {deleting === u.id ? '...' : 'Del'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <UserModal
          user={editUser}
          onClose={() => { setShowModal(false); setEditUser(null); }}
          onSaved={() => { setShowModal(false); setEditUser(null); load(); }}
        />
      )}
    </div>
  );
}
