import React, { useState } from 'react';
import { Boxes, ShieldCheck } from 'lucide-react';
import {
  createSupabaseInstance,
  getSupabaseConfig,
  saveSupabaseConfig
} from '../lib/supabase';

export default function AuthPage({ mode, onModeChange, onAuthenticated }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [supabaseUrl, setSupabaseUrl] = useState(getSupabaseConfig().url);
  const [anonKey, setAnonKey] = useState(getSupabaseConfig().anonKey);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';
  const isAdmin = mode === 'admin';
  const title = isRegister ? 'Create employee account' : isAdmin ? 'Administrator sign in' : 'Employee sign in';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setMessage('');
    setIsSubmitting(true);

    try {
      const client = createSupabaseInstance(getSupabaseConfig().url, getSupabaseConfig().anonKey);
      if (!client) {
        throw new Error('Configure your Supabase project below before signing in.');
      }

      if (isRegister) {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim(), role: 'employee' } }
        });
        if (error) throw error;

        if (data.session) {
          onAuthenticated(data.session, 'employee');
        } else {
          setMessage('Registration submitted. Check your email to confirm your account, then sign in.');
        }
        return;
      }

      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (error) throw error;

      const { data: profile, error: profileError } = await client
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle();
      if (profileError) {
        await client.auth.signOut();
        throw new Error(`Could not verify the account role: ${profileError.message}`);
      }

      if (isAdmin && profile?.role !== 'super_admin') {
        await client.auth.signOut();
        throw new Error(profile
          ? 'This account is not an administrator. Ask your Supabase project owner to grant the super_admin role.'
          : 'This account has no employee profile yet. Run the latest supabaseSchema.sql in your Supabase SQL Editor, then try again.');
      }
      if (!isAdmin && profile?.role === 'super_admin') {
        await client.auth.signOut();
        throw new Error('Administrators must use the separate administrator sign-in.');
      }

      onAuthenticated(data.session, profile?.role || 'employee');
    } catch (error) {
      setErrorMessage(error.message || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveConfig = (event) => {
    event.preventDefault();
    if (!supabaseUrl.trim() || !anonKey.trim()) {
      setErrorMessage('Enter both your Supabase project URL and anon key.');
      return;
    }
    saveSupabaseConfig(supabaseUrl.trim(), anonKey.trim());
    setErrorMessage('');
    setMessage('Supabase connection details saved. You can now sign in or register.');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#143817] text-white mb-4">
            {isAdmin ? <ShieldCheck className="w-7 h-7" /> : <Boxes className="w-7 h-7" />}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-500">Inventory Management System</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="full-name" className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
                <input
                  id="full-name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:border-emerald-700 focus:outline-none"
                  required
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:border-emerald-700 focus:outline-none"
                required
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                id="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:border-emerald-700 focus:outline-none"
                required
              />
            </div>

            {errorMessage && <p role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{errorMessage}</p>}
            {message && <p role="status" className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">{message}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg bg-[#143817] hover:bg-[#1d4e21] disabled:opacity-60 text-white font-semibold text-sm"
            >
              {isSubmitting ? 'Please wait…' : isRegister ? 'Register' : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-600 space-y-2">
            {!isAdmin && !isRegister && (
              <p>Need an employee account? <button onClick={() => onModeChange('register')} className="font-semibold text-emerald-800 hover:underline">Register</button></p>
            )}
            {isRegister && (
              <p>Already registered? <button onClick={() => onModeChange('login')} className="font-semibold text-emerald-800 hover:underline">Employee sign in</button></p>
            )}
            {!isAdmin && <button onClick={() => onModeChange('admin')} className="font-semibold text-slate-600 hover:text-slate-900">Administrator sign in</button>}
            {isAdmin && <button onClick={() => onModeChange('login')} className="font-semibold text-emerald-800 hover:underline">Back to employee sign in</button>}
          </div>

          <details className="mt-6 border-t border-slate-100 pt-4">
            <summary className="cursor-pointer text-xs font-semibold text-slate-500">Supabase connection settings</summary>
            <p className="mt-2 text-xs text-slate-500">Authentication requires your Supabase project credentials. Administrator accounts must be provisioned by a trusted administrator with the <code>super_admin</code> role in the profiles table.</p>
            <form onSubmit={handleSaveConfig} className="mt-3 space-y-2">
              <input
                type="url"
                value={supabaseUrl}
                onChange={(event) => setSupabaseUrl(event.target.value)}
                placeholder="https://your-project.supabase.co"
                aria-label="Supabase project URL"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
              <input
                type="password"
                value={anonKey}
                onChange={(event) => setAnonKey(event.target.value)}
                placeholder="Supabase anon key"
                aria-label="Supabase anon key"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
              <button type="submit" className="w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Save connection</button>
            </form>
          </details>
        </div>
      </div>
    </div>
  );
}
