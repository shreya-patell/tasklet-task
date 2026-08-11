const express = require('express');
const tasksDb = require('../db/tasks');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

function validateTaskInput({ title }, { partial = false } = {}) {
  if (!partial || title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) {
      return 'Title is required';
    }
    if (title.length > 200) {
      return 'Title must be 200 characters or fewer';
    }
  }
  return null;
}

// GET /api/tasks?search=term
router.get('/', (req, res) => {
  const { search } = req.query;
  const tasks = tasksDb.listTasks(req.user.id, { search });
  return res.status(200).json({ tasks });
});

// POST /api/tasks
router.post('/', (req, res) => {
  const { title, description } = req.body || {};
  const validationError = validateTaskInput({ title });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const task = tasksDb.createTask(req.user.id, {
    title: title.trim(),
    description: (description || '').trim(),
  });
  return res.status(201).json({ task });
});

// PATCH /api/tasks/reorder  { orderedIds: [id1, id2, ...] }
// Placed before the /:id routes so "reorder" is never captured as an id.
router.patch('/reorder', (req, res) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds) || orderedIds.some((id) => typeof id !== 'string')) {
    return res.status(400).json({ error: 'orderedIds must be an array of task id strings' });
  }

  const tasks = tasksDb.reorderTasks(req.user.id, orderedIds);
  return res.status(200).json({ tasks });
});

// GET /api/tasks/:id
router.get('/:id', (req, res) => {
  const task = tasksDb.getTask(req.params.id, req.user.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  return res.status(200).json({ task });
});

// PUT /api/tasks/:id
router.put('/:id', (req, res) => {
  const { title, description, completed } = req.body || {};
  const validationError = validateTaskInput({ title }, { partial: true });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const existing = tasksDb.getTask(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const task = tasksDb.updateTask(req.params.id, req.user.id, {
    title: title !== undefined ? title.trim() : undefined,
    description: description !== undefined ? description.trim() : undefined,
    completed,
  });
  return res.status(200).json({ task });
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  const deleted = tasksDb.deleteTask(req.params.id, req.user.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Task not found' });
  }
  return res.status(204).send();
});

module.exports = router;
