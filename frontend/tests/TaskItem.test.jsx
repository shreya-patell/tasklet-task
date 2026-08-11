import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import TaskItem from '../src/components/TaskItem.jsx';

const baseTask = {
  id: 'task-1',
  title: 'Write tests',
  description: 'Cover the happy paths',
  completed: false,
};

function renderTaskItem(overrides = {}, handlers = {}) {
  const onToggleComplete = handlers.onToggleComplete || vi.fn();
  const onDelete = handlers.onDelete || vi.fn();
  render(
    <MemoryRouter>
      <ul>
        <TaskItem
          task={{ ...baseTask, ...overrides }}
          onToggleComplete={onToggleComplete}
          onDelete={onDelete}
          dragHandlers={{}}
          isDragging={false}
          isDragOver={false}
        />
      </ul>
    </MemoryRouter>
  );
  return { onToggleComplete, onDelete };
}

describe('TaskItem', () => {
  it('renders the title and description', () => {
    renderTaskItem();
    expect(screen.getByText('Write tests')).toBeInTheDocument();
    expect(screen.getByText('Cover the happy paths')).toBeInTheDocument();
  });

  it('shows a struck-through title when completed', () => {
    renderTaskItem({ completed: true });
    expect(screen.getByText('Write tests')).toHaveClass('completed');
  });

  it('calls onToggleComplete when the checkbox is clicked', async () => {
    const user = userEvent.setup();
    const { onToggleComplete } = renderTaskItem();

    await user.click(screen.getByRole('checkbox'));
    expect(onToggleComplete).toHaveBeenCalledWith(expect.objectContaining({ id: 'task-1' }));
  });

  it('calls onDelete when the delete button is clicked', async () => {
    const user = userEvent.setup();
    const { onDelete } = renderTaskItem();

    await user.click(screen.getByRole('button', { name: /delete write tests/i }));
    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'task-1' }));
  });
});
