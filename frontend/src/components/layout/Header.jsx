import PropTypes from 'prop-types';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common';

export function Header({ onMenuToggle }) {
  const { user, logout } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between h-16 px-4 bg-white border-b border-neutral-200 shadow-sm">
      {/* Left: hamburger (mobile) + brand */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="inline-flex items-center justify-center p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 md:hidden transition-colors"
          aria-label="Toggle navigation menu"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <a href="/dashboard" className="flex items-center gap-2 no-underline">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-7 text-primary-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 10h4v11H3zM10 3h4v18h-4zM17 7h4v14h-4z"
            />
          </svg>
          <span className="text-xl font-bold text-primary-600">SpendWise</span>
        </a>
      </div>

      {/* Right: user area */}
      <div className="flex items-center gap-3">
        {user && (
          <span className="hidden sm:inline text-sm text-neutral-600">
            {user.name || user.email}
          </span>
        )}
        <Button variant="ghost" size="sm" onClick={logout}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
            />
          </svg>
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}

Header.propTypes = {
  onMenuToggle: PropTypes.func.isRequired,
};
