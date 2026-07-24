import { useLocation } from 'react-router-dom';

const Navbar = ({ openSidebar }) => {
  const location = useLocation();
  
  // Get the current path (e.g., '/customers') and format it nicely
  const pathToTitle = (path) => {
    if (path === '/') return 'Dashboard';
    const title = path.substring(1).replace(/-/g, ' ');
    return title.charAt(0).toUpperCase() + title.slice(1);
  };

  const pageTitle = pathToTitle(location.pathname);

  // md:hidden makes this entire bar disappear on desktop
  return (
    <div className="md:hidden sticky top-0 z-30 flex-shrink-0 flex h-16 bg-white shadow">
      {/* Hamburger Button - Only shows on mobile */}
      <button
        onClick={openSidebar}
        className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
      >
        <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="flex-1 px-4 flex items-center">
        {/* Dynamic Page Title for Mobile */}
        <h1 className="text-xl font-semibold text-gray-800">{pageTitle}</h1>
      </div>
    </div>
  );
};

export default Navbar;