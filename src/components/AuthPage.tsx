/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserAccount, Employee } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, User, Mail, LogIn, UserPlus, Fingerprint, CalendarCheck2, ShieldAlert, KeyRound, BookOpen, ChevronRight } from 'lucide-react';
import { AVATAR_MALE, AVATAR_FEMALE } from '../mockData';
import { googleSignIn } from '../firebase';
import GuidePresentation from './GuidePresentation';

interface AuthPageProps {
  accounts: UserAccount[];
  employees: Employee[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterEmployee: (newEmp: Employee) => void;
  onRegisterAdminAccount: (newAdmin: UserAccount, accountId?: string) => void;
}

export default function AuthPage({
  accounts,
  employees,
  onLoginSuccess,
  onRegisterEmployee,
  onRegisterAdminAccount
}: AuthPageProps) {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // FIX: Removed getAccounts() that was reading from localStorage.
  // Now uses the `accounts` prop passed from App.tsx (synced from Firestore).

  const handleGoogleSignIn = async () => {
    setError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        const { user } = result;
        const email = user.email?.toLowerCase() || '';
        
        if (email === 'eslammah@gmail.com' || email === 'admin@cyberdyne.co') {
          const adminAccount: UserAccount = {
            username: 'admin',
            passwordHash: 'google_oauth_auth_token_active',
            role: 'admin',
            name: user.displayName || 'System Admin',
            googleEmail: email
          };
          onRegisterAdminAccount(adminAccount, user.uid);
          onLoginSuccess(adminAccount);
          return;
        }

        // FIX: Use `accounts` prop instead of getAccounts()
        const matchedAccount = accounts.find(acc => {
          if (acc.role === 'employee' && acc.employeeId) {
            const emp = employees.find(e => e.id === acc.employeeId);
            return emp?.email.toLowerCase() === email;
          }
          return false;
        });

        if (matchedAccount) {
          onLoginSuccess(matchedAccount);
          return;
        }

        const matchedEmployee = employees.find(e => e.email.toLowerCase() === email);
        if (matchedEmployee) {
          const newAccount: UserAccount = {
            username: email.split('@')[0],
            passwordHash: 'google_oauth_auth_token_active',
            role: 'employee',
            employeeId: matchedEmployee.id,
            name: matchedEmployee.name,
            googleEmail: email
          };
          onRegisterAdminAccount(newAccount, user.uid);
          onLoginSuccess(newAccount);
          return;
        }

        setError(`No employee profile exists for Google account: ${email}. Please contact the system administrator to add your email.`);
      }
    } catch (err: any) {
      console.error("Google login failed:", err);
      setError("Google authentication aborted or timed out. Ensure popups are allowed.");
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalUsername = username.trim().toLowerCase();

    // Check by exact username match
    let match = accounts.find(acc => acc.username && acc.username.toLowerCase() === normalUsername && acc.passwordHash === password);
    
    // If not found, check if they typed their corporate email instead
    if (!match) {
      const matchedEmployee = employees.find(emp => emp.email?.toLowerCase() === normalUsername);
      if (matchedEmployee) {
        match = accounts.find(acc => acc.employeeId === matchedEmployee.id && acc.passwordHash === password);
      }
    }

    if (match) {
      onLoginSuccess(match);
    } else {
      setError('Invalid username or password.');
    }
  };



  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Company Branding */}
        <div className="flex justify-center items-center gap-3 mb-6">
          <div className="bg-indigo-900 text-white rounded-xl p-3 shadow-md shadow-indigo-900/10">
            <CalendarCheck2 className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest font-mono">Alkan Tanzania</span>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none mt-0.5">Attendance & Payroll Tracker</h1>
          </div>
        </div>
      </div>

      <div className="mt-2 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-3xl border-2 border-slate-200">
          
          {/* Slideshow Presentation Trigger Button */}
          <button 
            type="button" 
            onClick={() => setShowGuide(true)}
            className="w-full mb-6 p-3 bg-indigo-50 hover:bg-indigo-100/80 text-indigo-900 rounded-2xl flex items-center justify-between border border-indigo-100/80 transition cursor-pointer active:scale-[0.98] group"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-indigo-600 rounded-lg text-white group-hover:animate-pulse">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="text-left">
                <span className="block text-[10px] uppercase font-mono tracking-widest text-[#4f46e5] font-black leading-none">SYSTEM PRESENTATION</span>
                <span className="block text-xs font-bold text-slate-800 leading-tight mt-0.5">How to use this program (Slide Guide)</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 border rounded-lg text-[9px] font-mono font-bold text-indigo-600">
              START
              <ChevronRight className="w-3.5 h-3.5 text-indigo-400 group-hover:translate-x-0.5 transition" />
            </div>
          </button>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 bg-rose-50 border-l-4 border-rose-500 text-rose-800 p-3.5 rounded-r-xl flex gap-2.5 items-start text-xs font-medium"
              >
                <ShieldAlert className="w-4.5 h-4.5 text-rose-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.form
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            onSubmit={handleLogin}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide font-mono mb-1">
                Username or email
              </label>
              <div className="relative rounded-xl shadow-xs">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <User className="h-4 w-4 text-slate-400" />
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. sarah or admin"
                  className="w-full text-xs rounded-xl border-2 border-slate-200 bg-white pl-10 pr-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide font-mono mb-1">
                Password
              </label>
              <div className="relative rounded-xl shadow-xs">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-400" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs rounded-xl border-2 border-slate-200 bg-white pl-10 pr-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-all focus:outline-none flex items-center justify-center gap-2 cursor-pointer active:scale-98 duration-100"
            >
              <LogIn className="w-4 h-4" />
              Authenticate Account
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-[9px] text-slate-400 font-extrabold tracking-widest uppercase font-mono">OR SIGN IN WITH</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-705 font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-98 duration-100"
            >
              <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.08H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.92l2.85-2.22.81-.6z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.08l3.66 2.84c.87-2.6 3.3-4.54 6.16-4.54z" fill="#EA4335"/>
              </svg>
              Sign In with Google Identity
            </button>
          </motion.form>



        </div>
      </div>
      {showGuide && <GuidePresentation onClose={() => setShowGuide(false)} />}
    </div>
  );
}