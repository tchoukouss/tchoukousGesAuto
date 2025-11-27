import { useState, useEffect } from 'react';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import VehiclesPage from './pages/VehiclesPage';
import WorkOrdersPage from './pages/WorkOrdersPage';
import MaintenancePage from './pages/MaintenancePage';
import PartsPage from './pages/PartsPage';
import DriversPage from './pages/DriversPage';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      setCurrentPage(hash || 'dashboard');
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'vehicles':
        return <VehiclesPage />;
      case 'work-orders':
        return <WorkOrdersPage />;
      case 'maintenance':
        return <MaintenancePage />;
      case 'parts':
        return <PartsPage />;
      case 'drivers':
        return <DriversPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <Layout>
      {renderPage()}
    </Layout>
  );
}

export default App;
