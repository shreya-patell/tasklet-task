export default function SearchBar({ value, onChange }) {
  return (
    <div className="search-input">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        placeholder="Search tasks…"
        aria-label="Search tasks"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
