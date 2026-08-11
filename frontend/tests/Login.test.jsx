import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Login from '../src/pages/Login.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import * as apiClient from '../src/api/client.js';

vi.mock('../src/api/client.js', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
  },
}));

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('Login page', () => {
  it('renders the sign-in form by default', () => {
    renderLogin();
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('switches to the registration form', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /create one/i }));
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
  });

  it('submits login credentials and shows an error on failure', async () => {
    apiClient.authApi.login.mockRejectedValueOnce(new Error('Invalid username or password'));
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/username/i), 'alice');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid username or password/i);
    expect(apiClient.authApi.login).toHaveBeenCalledWith('alice', 'wrongpass');
  });

  it('calls register with the entered credentials', async () => {
    apiClient.authApi.register.mockResolvedValueOnce({
      token: 'abc',
      user: { id: '1', username: 'newuser' },
    });
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /create one/i }));
    await user.type(screen.getByLabelText(/username/i), 'newuser');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(apiClient.authApi.register).toHaveBeenCalledWith('newuser', 'password123');
  });
});
