import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className='navbar'>
      <Link to='/' className='navbar-brand'>Interview<span>AI</span></Link>
      <div className='navbar-actions'>
        <Link to='/history' className='btn btn-ghost'>History</Link>
        {user && <span className='navbar-user'>{user.name}</span>}
        <button className='btn btn-ghost' onClick={handleLogout}>Sign out</button>
      </div>
    </nav>
  );
}
