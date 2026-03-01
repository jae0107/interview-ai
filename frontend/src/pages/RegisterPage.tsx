import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const registerMutation = useMutation({
    mutationFn: () => register(name, email, password),
    onSuccess: () => navigate('/'),
  });

  return (
    <div className='auth-container'>
      <div className='auth-card'>
        <div className='auth-logo'>Interview<span>AI</span></div>
        <p className='auth-subtitle'>Create your account to get started</p>

        {registerMutation.isError && (
          <div className='error-msg'>
            {(registerMutation.error as Error)?.message || 'Registration failed'}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); registerMutation.mutate(); }}>
          <div className='form-group'>
            <label className='form-label'>Full Name</label>
            <input className='form-input' type='text' value={name}
              onChange={(e) => setName(e.target.value)} placeholder='Jane Smith' required />
          </div>
          <div className='form-group'>
            <label className='form-label'>Email</label>
            <input className='form-input' type='email' value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder='you@example.com' required />
          </div>
          <div className='form-group'>
            <label className='form-label'>Password</label>
            <input className='form-input' type='password' value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder='Min. 6 characters' minLength={6} required />
          </div>
          <button className='btn btn-primary' type='submit' disabled={registerMutation.isPending}>
            {registerMutation.isPending ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className='auth-footer'>
          Already have an account? <Link to='/login'>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
