import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { tasksApi, ApiError } from '../src/api/client.js';

describe('tasksApi', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('attaches the bearer token and returns parsed JSON on success', async () => {
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({ tasks: [{ id: '1', title: 'Test' }] }),
    });

    const result = await tasksApi.list('token-123');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token-123' }),
      })
    );
    expect(result.tasks).toHaveLength(1);
  });

  it('throws an ApiError with the server message on failure', async () => {
    global.fetch.mockResolvedValue({
      status: 404,
      ok: false,
      json: async () => ({ error: 'Task not found' }),
    });

    await expect(tasksApi.get('token-123', 'missing-id')).rejects.toThrow(ApiError);
    await expect(tasksApi.get('token-123', 'missing-id')).rejects.toThrow('Task not found');
  });

  it('returns null for 204 No Content responses', async () => {
    global.fetch.mockResolvedValueOnce({ status: 204, ok: true });
    const result = await tasksApi.remove('token-123', 'task-1');
    expect(result).toBeNull();
  });

  it('includes the search query string when provided', async () => {
    global.fetch.mockResolvedValueOnce({
      status: 200,
      ok: true,
      json: async () => ({ tasks: [] }),
    });

    await tasksApi.list('token-123', 'groceries');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('search=groceries'),
      expect.anything()
    );
  });
});
