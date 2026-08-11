const { v4: uuid } = require('uuid');
const db = require('./index');

const insertTask = db.prepare(`
  INSERT INTO tasks (id, user_id, title, description, completed, position)
  VALUES (@id, @userId, @title, @description, @completed, @position)
`);

const selectAllForUser = db.prepare(
  'SELECT * FROM tasks WHERE user_id = ? ORDER BY position ASC'
);

const selectOneForUser = db.prepare(
  'SELECT * FROM tasks WHERE id = ? AND user_id = ?'
);

const maxPositionForUser = db.prepare(
  'SELECT MAX(position) AS maxPosition FROM tasks WHERE user_id = ?'
);

const updateTaskStmt = db.prepare(`
  UPDATE tasks
  SET title = @title,
      description = @description,
      completed = @completed,
      updated_at = datetime('now')
  WHERE id = @id AND user_id = @userId
`);

const updatePositionStmt = db.prepare(
  "UPDATE tasks SET position = @position, updated_at = datetime('now') WHERE id = @id AND user_id = @userId"
);

const deleteTaskStmt = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?');

function rowToTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    completed: Boolean(row.completed),
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listTasks(userId, { search } = {}) {
  const rows = selectAllForUser.all(userId);
  const tasks = rows.map(rowToTask);
  if (!search) return tasks;

  const needle = search.trim().toLowerCase();
  if (!needle) return tasks;

  return tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(needle) ||
      task.description.toLowerCase().includes(needle)
  );
}

function getTask(id, userId) {
  return rowToTask(selectOneForUser.get(id, userId));
}

function createTask(userId, { title, description = '' }) {
  const id = uuid();
  const { maxPosition } = maxPositionForUser.get(userId);
  const position = (maxPosition ?? 0) + 1;
  insertTask.run({ id, userId, title, description, completed: 0, position });
  return getTask(id, userId);
}

function updateTask(id, userId, { title, description, completed }) {
  const existing = getTask(id, userId);
  if (!existing) return null;

  updateTaskStmt.run({
    id,
    userId,
    title: title ?? existing.title,
    description: description ?? existing.description,
    completed: (completed ?? existing.completed) ? 1 : 0,
  });
  return getTask(id, userId);
}

function deleteTask(id, userId) {
  const result = deleteTaskStmt.run(id, userId);
  return result.changes > 0;
}

// Reassigns positions for a user's tasks based on a client-supplied order of
// task IDs. Any of the user's tasks omitted from orderedIds keep their
// relative order and are appended after the reordered ones.
const reorderTransaction = db.transaction((userId, orderedIds) => {
  const existing = selectAllForUser.all(userId).map(rowToTask);
  const existingIds = new Set(existing.map((t) => t.id));
  const validOrderedIds = orderedIds.filter((id) => existingIds.has(id));
  const remaining = existing
    .map((t) => t.id)
    .filter((id) => !validOrderedIds.includes(id));

  const finalOrder = [...validOrderedIds, ...remaining];
  finalOrder.forEach((id, index) => {
    updatePositionStmt.run({ id, userId, position: index + 1 });
  });

  return listTasks(userId);
});

function reorderTasks(userId, orderedIds) {
  return reorderTransaction(userId, orderedIds);
}

module.exports = {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  reorderTasks,
};
