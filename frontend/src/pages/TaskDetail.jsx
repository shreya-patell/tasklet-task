import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppHeader from '../components/AppHeader.jsx';
import { tasksApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function TaskDetail({ mode }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const isCreate = mode === 'create';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(!isCreate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (isCreate) return;
    let cancelled = false;

    (async () => {
      try {
        const { task } = await tasksApi.get(token, id);
        if (cancelled) return;
        setTitle(task.title);
        setDescription(task.description);
        setCompleted(task.completed);
      } catch (err) {
        if (!cancelled) {
          if (err.status === 404) setNotFound(true);
          else setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, isCreate, token]);

  async function handleSave(event) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (isCreate) {
        await tasksApi.create(token, { title: title.trim(), description: description.trim() });
      } else {
        await tasksApi.update(token, id, {
          title: title.trim(),
          description: description.trim(),
          completed,
        });
      }
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    setError('');
    try {
      await tasksApi.remove(token, id);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div>
      <AppHeader />
      <main className="app-main">
        <div className="detail-header">
          <a
            className="back-link"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
          >
            ← Back to list
          </a>
        </div>

        <div className="detail-card">
          <h2 style={{ marginBottom: '1.25rem' }}>
            {isCreate ? 'New task' : 'Edit task'}
          </h2>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <p style={{ color: 'var(--color-muted)' }}>Loading task…</p>
          ) : notFound ? (
            <p style={{ color: 'var(--color-muted)' }}>This task could not be found.</p>
          ) : (
            <form onSubmit={handleSave} noValidate>
              {!isCreate && (
                <label className="completed-toggle">
                  <input
                    type="checkbox"
                    checked={completed}
                    onChange={(e) => setCompleted(e.target.checked)}
                  />
                  Mark as completed
                </label>
              )}

              <div className="field">
                <label htmlFor="title">Title</label>
                <input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add more detail (optional)"
                />
              </div>

              <div className="detail-actions">
                <div>
                  {!isCreate && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={handleDelete}
                      disabled={saving}
                    >
                      Delete task
                    </button>
                  )}
                </div>
                <div className="detail-actions__save">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => navigate('/')}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving…' : isCreate ? 'Create task' : 'Save changes'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
