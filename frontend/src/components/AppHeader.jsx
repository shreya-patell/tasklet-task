import { useAuth } from '../context/AuthContext.jsx';

export default function AppHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="app-header">
      <span className="app-header__brand">Tasklet</span>
      <div className="app-header__user">
        <span>{user?.username}</span>
        <button type="button" className="btn-link" onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  );
}
