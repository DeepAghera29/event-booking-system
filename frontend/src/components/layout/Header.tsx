import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import Button from '../ui/Button';

export default function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 z-50" onClick={closeMobileMenu}>
            <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14 10h2v2h-2v-2zM8 14a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1zM16 14a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1z" />
            </svg>
            <span className="text-xl font-bold text-gray-900">EventBooker</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-6">
            <Link to="/" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
              Events
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/my-bookings" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                  My Bookings
                </Link>
                
                <Link to="/recommendations" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                  Recommendations
                </Link>
                
                {isAdmin && (
                  <>
                    <Link to="/analytics" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                      Analytics
                    </Link>
                    <Link to="/admin" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                      Admin
                    </Link>
                  </>
                )}

                <div className="flex items-center space-x-4 pl-4 border-l border-gray-200">
                  <span className="text-sm text-gray-600 font-medium">{user?.name}</span>
                  <Button variant="ghost" size="sm" onClick={logout}>
                    Logout
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link to="/login">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden z-50 p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              /* Close Icon */
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              /* Hamburger Icon */
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={closeMobileMenu}
        ></div>
      )}

      {/* Mobile Menu */}
      <div
        className={`lg:hidden fixed top-16 right-0 h-[calc(100vh-4rem)] w-72 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-40 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <nav className="flex flex-col p-6 space-y-4 overflow-y-auto h-full">
          <Link
            to="/"
            className="text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium px-4 py-3 rounded-lg"
            onClick={closeMobileMenu}
          >
            Events
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/my-bookings"
                className="text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium px-4 py-3 rounded-lg"
                onClick={closeMobileMenu}
              >
                My Bookings
              </Link>
              
              <Link
                to="/recommendations"
                className="text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium px-4 py-3 rounded-lg"
                onClick={closeMobileMenu}
              >
                Recommendations
              </Link>
              
              {isAdmin && (
                <>
                  <Link
                    to="/analytics"
                    className="text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium px-4 py-3 rounded-lg"
                    onClick={closeMobileMenu}
                  >
                    Analytics
                  </Link>
                  <Link
                    to="/admin"
                    className="text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-all font-medium px-4 py-3 rounded-lg"
                    onClick={closeMobileMenu}
                  >
                    Admin Panel
                  </Link>
                </>
              )}

              <div className="pt-4 border-t border-gray-200">
                <div className="px-4 py-2 mb-3">
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Account</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
                <button
                  onClick={() => {
                    logout();
                    closeMobileMenu();
                  }}
                  className="w-full text-left text-red-600 hover:bg-red-50 transition-all font-medium px-4 py-3 rounded-lg"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3 pt-4">
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className="block"
              >
                <Button variant="ghost" className="w-full">
                  Login
                </Button>
              </Link>
              <Link
                to="/register"
                onClick={closeMobileMenu}
                className="block"
              >
                <Button className="w-full">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
