'use client';
import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/admin');
    } catch (err) {
      setError('Invalid spell components');
    }
  };

  return (
    <div className="container d-flex flex-column justify-content-center align-items-center min-vh-100">
      <div className="glass-card p-5" style={{maxWidth: '450px', width: '100%'}}>
        <div className="text-center mb-4">
            {/* LOGO FIX: Removed 'bg-white', 'p-3', 'rounded-circle' */}
            <div className="mb-4">
                <Image 
                  src="/logo.png" 
                  alt="Guild Logo" 
                  width={140} 
                  height={140} 
                  className="object-fit-contain drop-shadow-lg"
                />
            </div>
            <h2 className="fw-bold text-dynamic-header">If you're the G.O.A.T you can enter if not , disappear </h2>
            <p className="text-dynamic-muted small">Restricted Access Area</p>
        </div>
        
        {error && <div className="alert alert-danger text-center rounded-pill py-2 text-sm bg-danger text-white border-0">{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div className="mb-3">
            <label className="form-label text-uppercase fw-bold text-dynamic-muted small ps-2">Email</label>
            <input 
              type="email" 
              className="form-control form-control-lg form-control-dynamic rounded-4"
              placeholder="wizard@guild.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label className="form-label text-uppercase fw-bold text-dynamic-muted small ps-2">Password</label>
            <input 
              type="password" 
              className="form-control form-control-lg form-control-dynamic rounded-4"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-dynamic-pink w-100 py-3 rounded-4 shadow-sm fw-bold">
            Enter Dashboard
          </button>
        </form>
      </div>
    </div>
  );
}