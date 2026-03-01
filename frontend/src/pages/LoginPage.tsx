import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const loginMutation = useMutation({
    mutationFn: () => login(email, password),
    onSuccess: () => navigate('/'),
  });

  return (
    <div className='auth-container'>
      <div className='auth-card'>
        <div className='auth-logo'>Interview<span>AI</span></div>
        <p className='auth-subtitle'>Sign in to continue your interview journey</p>

        {loginMutation.isError && (
          <div className='error-msg'>
            {(loginMutation.error as Error)?.message || 'Invalid credentials'}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); loginMutation.mutate(); }}>
          <div className='form-group'>
            <label className='form-label'>Email</label>
            <input className='form-input' type='email' value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder='you@example.com' required />
          </div>
          <div className='form-group'>
            <label className='form-label'>Password</label>
            <input className='form-input' type='password' value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder='••••••••' required />
          </div>
          <button className='btn btn-primary' type='submit' disabled={loginMutation.isPending}>
            {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className='auth-footer'>
          No account yet? <Link to='/register'>Create one</Link>
        </div>
      </div>
    </div>
  );
}
