// /admin home: the full dashboard when the user's role has the Dashboard page, otherwise the welcome page.
import { useAuth } from '../../context/auth/authContext';
import Dashboard from '../dashboard/pages/Dashboard';
import WelcomeDashboard from './pages/WelcomeDashboard';

const HomeGate = () => {
    const { path } = useAuth() || {};
    const canSeeDashboard = Array.isArray(path) && path.includes('dashboard');
    return canSeeDashboard ? <Dashboard /> : <WelcomeDashboard />;
};

export default HomeGate;
