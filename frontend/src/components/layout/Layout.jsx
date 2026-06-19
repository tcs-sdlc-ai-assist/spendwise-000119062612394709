import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';

export function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleToggle = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleClose = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50">
      {/* Fixed header */}
      <Header onMenuToggle={handleToggle} />

      {/* Sidebar (desktop fixed + mobile drawer) */}
      <Sidebar isOpen={sidebarOpen} onClose={handleClose} />

      {/* Main content area */}
      <div className="flex flex-1 pt-16">
        {/* Spacer for desktop sidebar */}
        <div className="hidden md:block md:w-64 md:flex-shrink-0" />

        <main className="flex-1 flex flex-col overflow-auto">
          <div className="flex-1 p-6">{children}</div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

Layout.propTypes = {
  children: PropTypes.node.isRequired,
};
