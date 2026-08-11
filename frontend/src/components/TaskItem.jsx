import { useNavigate } from 'react-router-dom';

export default function TaskItem({
  task,
  onToggleComplete,
  onDelete,
  dragHandlers,
  isDragging,
  isDragOver,
}) {
  const navigate = useNavigate();

  return (
    <li
      className={`task-row${isDragging ? ' dragging' : ''}${isDragOver ? ' drag-over' : ''}`}
      draggable
      {...dragHandlers}
      data-testid={`task-row-${task.id}`}
    >
      <span className="task-row__handle" aria-hidden="true" title="Drag to reorder">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="9" cy="6" r="1.5" />
          <circle cx="15" cy="6" r="1.5" />
          <circle cx="9" cy="12" r="1.5" />
          <circle cx="15" cy="12" r="1.5" />
          <circle cx="9" cy="18" r="1.5" />
          <circle cx="15" cy="18" r="1.5" />
        </svg>
      </span>

      <input
        type="checkbox"
        className="task-checkbox"
        checked={task.completed}
        onChange={() => onToggleComplete(task)}
        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
      />

      <div className="task-row__body" onClick={() => navigate(`/tasks/${task.id}`)}>
        <p className={`task-row__title${task.completed ? ' completed' : ''}`}>{task.title}</p>
        {task.description && <p className="task-row__description">{task.description}</p>}
      </div>

      <div className="task-row__actions">
        <button
          type="button"
          className="icon-btn"
          aria-label={`Edit ${task.title}`}
          onClick={() => navigate(`/tasks/${task.id}`)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          className="icon-btn danger"
          aria-label={`Delete ${task.title}`}
          onClick={() => onDelete(task)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6h16z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </li>
  );
}
