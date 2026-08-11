import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import TaskItem from '../components/TaskItem.jsx';
import { tasksApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function TaskList() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const draggedId = useRef(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);

  const isSearching = search.trim().length > 0;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const timeoutId = setTimeout(async () => {
      try {
        const { tasks: fetched } = await tasksApi.list(token, search);
        if (!cancelled) setTasks(fetched);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 250 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [token, search]);

  async function handleCreate(event) {
    event.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    setError('');
    try {
      const { task } = await tasksApi.create(token, { title: newTitle.trim() });
      setTasks((prev) => [...prev, task]);
      setNewTitle('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleComplete(task) {
    const updated = { ...task, completed: !task.completed };
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    try {
      await tasksApi.update(token, task.id, { completed: updated.completed });
    } catch (err) {
      setError(err.message);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
    }
  }

  async function handleDelete(task) {
    const previous = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    try {
      await tasksApi.remove(token, task.id);
    } catch (err) {
      setError(err.message);
      setTasks(previous);
    }
  }

  function handleDragStart(id) {
    draggedId.current = id;
    setDraggingId(id);
  }

  function handleDragOver(event, id) {
    event.preventDefault();
    if (id !== draggedId.current) setDragOverId(id);
  }

  async function handleDrop(id) {
    const sourceId = draggedId.current;
    setDragOverId(null);
    setDraggingId(null);
    draggedId.current = null;
    if (!sourceId || sourceId === id) return;

    const reordered = [...tasks];
    const fromIndex = reordered.findIndex((t) => t.id === sourceId);
    const toIndex = reordered.findIndex((t) => t.id === id);
    if (fromIndex === -1 || toIndex === -1) return;

    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const previous = tasks;
    setTasks(reordered);
    try {
      await tasksApi.reorder(
        token,
        reordered.map((t) => t.id)
      );
    } catch (err) {
      setError(err.message);
      setTasks(previous);
    }
  }

  const remainingCount = useMemo(() => tasks.filter((t) => !t.completed).length, [tasks]);

  return (
    <div>
      <AppHeader />
      <main className="app-main">
        <form className="list-toolbar" onSubmit={handleCreate}>
          <SearchBar value={search} onChange={setSearch} />
          <input
            type="text"
            placeholder="Add a task and press Enter…"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            aria-label="New task title"
            style={{
              flex: '1 1 220px',
              padding: '0.6rem 0.9rem',
              border: '1px solid var(--color-border)',
              borderRadius: '999px',
              fontSize: '0.92rem',
            }}
          />
          <button type="submit" className="btn btn-ghost" disabled={creating || !newTitle.trim()}>
            Add task
          </button>
          <button type="button" className="btn-link" onClick={() => navigate('/tasks/new')}>
            Add with details
          </button>
        </form>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        {!loading && tasks.length > 0 && (
          <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem', margin: '0 0 0.75rem' }}>
            {remainingCount} of {tasks.length} remaining
            {isSearching ? ' · drag to reorder is disabled while searching' : ''}
          </p>
        )}

        {loading ? (
          <p style={{ color: 'var(--color-muted)' }}>Loading tasks…</p>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <h3>{isSearching ? 'No matching tasks' : 'Nothing on your list yet'}</h3>
            <p>
              {isSearching
                ? 'Try a different search term.'
                : 'Add your first task above to get started.'}
            </p>
          </div>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggleComplete={handleToggleComplete}
                onDelete={handleDelete}
                isDragging={draggingId === task.id}
                isDragOver={dragOverId === task.id}
                dragHandlers={
                  isSearching
                    ? {}
                    : {
                        onDragStart: () => handleDragStart(task.id),
                        onDragOver: (e) => handleDragOver(e, task.id),
                        onDrop: () => handleDrop(task.id),
                        onDragEnd: () => {
                          setDraggingId(null);
                          setDragOverId(null);
                        },
                      }
                }
              />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
