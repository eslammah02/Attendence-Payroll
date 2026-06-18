/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { Employee, AttendanceRecord, LocationDescriptor, UserAccount, QuarterlyPerformance } from './types';
import { INITIAL_EMPLOYEES, INITIAL_ATTENDANCE } from './mockData';
import KioskClock from './components/KioskClock';
import AdminPanel from './components/AdminPanel';
import AuthPage from './components/AuthPage';
import EmployeeDashboard from './components/EmployeeDashboard';
import { Users, Fingerprint, CalendarCheck2, ShieldAlert, Award, LogOut, RefreshCw, BookOpen } from 'lucide-react';
import OfflineIndicator from './components/OfflineIndicator';
import GuidePresentation from './components/GuidePresentation';
import { 
  initAuth,
  googleSignIn,
  logoutSession,
  saveEmployee, 
  deleteEmployeeFromFirestore, 
  deleteUserAccountFromFirestore,
  saveAttendanceRecord, 
  deleteRecordFromFirestore,
  savePerformance,
  syncEmployees, 
  syncAttendanceRecords, 
  syncPerformances, 
  syncAccounts, 
  saveUserAccount
} from './firebase';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [performances, setPerformances] = useState<QuarterlyPerformance[]>([]);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Logged-in Session state
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem('attendance_app_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [viewMode, setViewMode] = useState<'kiosk' | 'admin'>('admin');

  // Global Currency State reflected globally across all panels
  const [currency, setCurrency] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('attendance_app_currency');
      return saved || 'TZS';
    } catch {
      return 'TZS';
    }
  });

  useEffect(() => {
    const unsubAuth = initAuth((user) => {
      setFirebaseUser(user);
    }, () => {
      setFirebaseUser(null);
    });
    return () => unsubAuth();
  }, []);

  // Subscribe to real-time synchronized Firestore database queries
  useEffect(() => {
    const unsubEmployees = syncEmployees(
      (synced) => setEmployees(synced),
      async () => {
        console.log("Database initialized. Seeding initial employees to Cloud Firestore...");
        for (const emp of INITIAL_EMPLOYEES) {
          await saveEmployee(emp);
        }
      }
    );

    const unsubRecords = syncAttendanceRecords(
      (synced) => setRecords(synced),
      async () => {
        console.log("Database initialized. Seeding initial attendance entries to Cloud Firestore...");
        for (const rec of INITIAL_ATTENDANCE) {
          await saveAttendanceRecord(rec);
        }
      }
    );

    const unsubPerformances = syncPerformances((synced) => setPerformances(synced));
    const unsubAccounts = syncAccounts((synced) => {
      if (synced && synced.length > 0) {
        setAccounts(synced);
      } else {
        // Seed default login credentials if blank
        const defaults: UserAccount[] = [
          { username: 'admin', passwordHash: 'admin123', role: 'admin', name: 'System Administrator' },
          { username: 'sarah', passwordHash: '1482', role: 'employee', employeeId: 'EMP-148', name: 'Sarah Connor' },
          { username: 'marcus', passwordHash: '2091', role: 'employee', employeeId: 'EMP-209', name: 'Marcus Wright' },
          { username: 'elena', passwordHash: '8000', role: 'employee', employeeId: 'EMP-800', name: 'Elena Rostova' }
        ];
        defaults.forEach(acc => {
          saveUserAccount(acc.username, acc);
        });
      }
    });

    // Migrate legacy localStorage accounts, employees, and records to Cloud Firestore if any exist
    const migrateLegacyData = async () => {
      try {
        const legacyAccountsRaw = localStorage.getItem('CYBERDYNE_ACCOUNTS') || 
                                  localStorage.getItem('attendance_app_accounts') || 
                                  localStorage.getItem('accounts');
        if (legacyAccountsRaw) {
          const legacyAccounts = JSON.parse(legacyAccountsRaw);
          if (Array.isArray(legacyAccounts)) {
            console.log(`Migrating ${legacyAccounts.length} legacy accounts to Firestore...`);
            for (const acc of legacyAccounts) {
              if (acc && acc.username) {
                await saveUserAccount(acc.username, acc);
              }
            }
          }
        }

        const legacyEmployeesRaw = localStorage.getItem('CYBERDYNE_EMPLOYEES') || 
                                   localStorage.getItem('attendance_app_employees') || 
                                   localStorage.getItem('employees');
        if (legacyEmployeesRaw) {
          const legacyEmployees = JSON.parse(legacyEmployeesRaw);
          if (Array.isArray(legacyEmployees)) {
            console.log(`Migrating ${legacyEmployees.length} legacy employees to Firestore...`);
            for (const emp of legacyEmployees) {
              if (emp && emp.id) {
                await saveEmployee(emp);
              }
            }
          }
        }

        const legacyRecordsRaw = localStorage.getItem('CYBERDYNE_RECORDS') || 
                                 localStorage.getItem('attendance_app_records') || 
                                 localStorage.getItem('records') || 
                                 localStorage.getItem('attendance_records');
        if (legacyRecordsRaw) {
          const legacyRecords = JSON.parse(legacyRecordsRaw);
          if (Array.isArray(legacyRecords)) {
            console.log(`Migrating ${legacyRecords.length} legacy attendance records to Firestore...`);
            for (const rec of legacyRecords) {
              if (rec && rec.id) {
                await saveAttendanceRecord(rec);
              }
            }
          }
        }
      } catch (e) {
        console.error("Failed to migrate legacy localStorage data:", e);
      }
    };
    migrateLegacyData();

    return () => {
      unsubEmployees();
      unsubRecords();
      unsubPerformances();
      unsubAccounts();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('attendance_app_currency', currency);
  }, [currency]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('attendance_app_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('attendance_app_current_user');
      if (firebaseUser) {
        logoutSession();
      }
    }
  }, [currentUser, firebaseUser]);

  // Handle addition of new employee to Cloud Firestore
  const handleAddEmployee = async (newEmp: Omit<Employee, 'id' | 'status'> & { id?: string }, accRole: 'admin' | 'employee' = 'employee') => {
    const nextId = newEmp.id?.trim() || `EMP-${Math.floor(100 + Math.random() * 900)}`;
    const created: Employee = {
      ...newEmp,
      id: nextId,
      status: 'Out'
    };
    await saveEmployee(created);

    // Automatically create a portal login account for the employee in Firestore
    const emailPrefix = newEmp.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
    let finalUsername = emailPrefix;
    if (accounts.some(a => a.username === emailPrefix)) {
      finalUsername = `${emailPrefix}_${nextId.toLowerCase().replace('emp-', '')}`;
    }

    const newAccount: UserAccount = {
      username: finalUsername,
      passwordHash: newEmp.pin, // Set initial password to their 4-digit PIN!
      role: accRole,
      employeeId: nextId,
      name: newEmp.name
    };

    await saveUserAccount(finalUsername, newAccount);
    
    if (newEmp.email) {
      const subject = encodeURIComponent("Your Alkan Tanzania System Credentials");
      const body = encodeURIComponent(`Hello ${newEmp.name},\n\nA portal account has been created for you by the Admin.\n\nUsername: ${finalUsername}\nTemporary Password: ${newAccount.passwordHash}\n\nPlease keep these safe.\n\nRegards,\nSystem Administrator`);
      window.location.href = `mailto:${newEmp.email}?subject=${subject}&body=${body}`;
    }
  };

  // Delete employee and cascade delete records & accounts from Cloud Firestore
  const handleDeleteEmployee = async (employeeId: string) => {
    await deleteEmployeeFromFirestore(employeeId);
    
    // Find associated account
    const matchedAccount = accounts.find(a => a.employeeId === employeeId);
    if (matchedAccount) {
      await deleteUserAccountFromFirestore(matchedAccount.username);
    }

    // Deletes related records from Firestore
    const recordsToDelete = records.filter(r => r.employeeId === employeeId);
    for (const r of recordsToDelete) {
      await deleteRecordFromFirestore(r.id);
    }
  };

  // Handle employee updating password
  const handleChangePassword = async (username: string, newPw: string) => {
    const matched = accounts.find(a => a.username === username);
    if (matched) {
      const updatedAccount = {
        ...matched,
        passwordHash: newPw
      };
      await saveUserAccount(username, updatedAccount);
      
      // Keep currently logged-in user session in sync
      if (currentUser && currentUser.username === username) {
        setCurrentUser(updatedAccount);
      }
    }
  };

  const handleUpdateEmployeeContract = async (
    employeeId: string,
    updatedContract: Employee['contract'],
    annualLeaveAllowance?: number,
    sickLeaveAllowance?: number,
    managerId?: string
  ) => {
    const emp = employees.find(e => e.id === employeeId);
    if (emp) {
      const updated: Employee = {
        ...emp,
        contract: updatedContract,
        annualLeaveAllowance: annualLeaveAllowance !== undefined ? annualLeaveAllowance : emp.annualLeaveAllowance,
        sickLeaveAllowance: sickLeaveAllowance !== undefined ? sickLeaveAllowance : emp.sickLeaveAllowance,
        managerId: managerId !== undefined ? managerId : emp.managerId
      };
      await saveEmployee(updated);
    }
  };

  // Delete individual attendance records from Cloud Firestore
  const handleDeleteRecord = async (recordId: string) => {
    await deleteRecordFromFirestore(recordId);
  };

  const handleUpdateRecordDirectly = async (updated: AttendanceRecord) => {
    setRecords(prev => prev.map(rec => rec.id === updated.id ? updated : rec));
    await saveAttendanceRecord(updated);
  };

  // Handle Clock action triggers with Cloud Firestore integrations
  const handleClockAction = async (
    employeeId: string,
    actionType: 'In' | 'Out' | 'AnnualLeave' | 'SickLeave',
    location: LocationDescriptor,
    photoDataUrl: string | null,
    notes: string
  ) => {
    const clockTime = new Date().toISOString();

    if (actionType === 'AnnualLeave' || actionType === 'SickLeave') {
      const isSick = actionType === 'SickLeave';
      const newRecord: AttendanceRecord = {
        id: `ATT-${Math.floor(1000 + Math.random() * 9000)}`,
        employeeId,
        employeeName: employees.find(e => e.id === employeeId)?.name || 'Unknown',
        clockInTime: clockTime,
        clockOutTime: clockTime, // completed immediately
        clockInLocation: { label: isSick ? 'Sick Leave Day' : 'Annual Leave Day', latitude: 0, longitude: 0 },
        clockOutLocation: { label: isSick ? 'Sick Leave Day' : 'Annual Leave Day', latitude: 0, longitude: 0 },
        clockInPhoto: null,
        clockOutPhoto: null,
        notes: notes || (isSick ? 'Recorded Sick Leave' : 'Recorded Annual Leave'),
        isLeave: true,
        leaveType: isSick ? 'Sick' : 'Annual',
        leaveStatus: 'Pending'
      };
      setRecords(prev => [newRecord, ...prev]);
      await saveAttendanceRecord(newRecord);
      return;
    }

    if (actionType === 'In') {
      // 1. Create a new clock-in entry
      const newRecord: AttendanceRecord = {
        id: `ATT-${Math.floor(1000 + Math.random() * 9000)}`,
        employeeId,
        employeeName: employees.find(e => e.id === employeeId)?.name || 'Unknown',
        clockInTime: clockTime,
        clockOutTime: null,
        clockInLocation: location,
        clockOutLocation: null,
        clockInPhoto: photoDataUrl,
        clockOutPhoto: null,
        notes: notes || 'Clocked in at site'
      };

      setRecords(prev => [newRecord, ...prev]);
      await saveAttendanceRecord(newRecord);
      
      // 2. Set Employee status to In
      const emp = employees.find(e => e.id === employeeId);
      if (emp) {
        setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, status: 'In' } : e));
        await saveEmployee({ ...emp, status: 'In' });
      }

    } else {
      // Clock Out action
      // 1. Identify active check-in (where clockOutTime is null)
      const activeRecord = records.find(rec => rec.id === employeeId || (rec.employeeId === employeeId && rec.clockOutTime === null));
      if (activeRecord) {
        const updatedRecord = {
          ...activeRecord,
          clockOutTime: clockTime,
          clockOutLocation: location,
          clockOutPhoto: photoDataUrl || activeRecord.clockOutPhoto,
          notes: notes ? `${activeRecord.notes} | OUT: ${notes}` : activeRecord.notes
        };
        setRecords(prev => prev.map(rec => rec.id === activeRecord.id ? updatedRecord : rec));
        await saveAttendanceRecord(updatedRecord);
      }

      // 2. Set Employee status to Out
      const emp = employees.find(e => e.id === employeeId);
      if (emp) {
        setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, status: 'Out' } : e));
        await saveEmployee({ ...emp, status: 'Out' });
      }
    }
  };

  const handleUpdateLeaveStatus = async (recordId: string, status: 'Approved' | 'Rejected') => {
    setRecords(prev => prev.map(rec => rec.id === recordId ? { ...rec, leaveStatus: status } : rec));
    const record = records.find(rec => rec.id === recordId);
    if (record) {
      await saveAttendanceRecord({
        ...record,
        leaveStatus: status
      });
    }
  };

  const handleSharePerformance = async (newPerf: {
    employeeId: string;
    employeeName: string;
    year: number;
    quarter: number;
    punctuality: number;
    productivity: number;
    compliance: number;
    comments: string;
  }) => {
    const nextPerfId = `PERF-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: QuarterlyPerformance = {
      ...newPerf,
      id: nextPerfId,
      sharedAt: new Date().toISOString()
    };
    await savePerformance(created);
  };

  // Computed state details
  const activeDutyCount = employees.filter(e => e.status === 'In').length;

  const handleDeleteAccount = async (username: string) => {
    await deleteUserAccountFromFirestore(username);
  };

  const handleUpdateAccount = async (username: string, updatedAccount: UserAccount) => {
    await saveUserAccount(username, updatedAccount);
  };

  // Session gate 1: Unauthorised
  if (!currentUser) {
    return (
      <>
        <OfflineIndicator />
        <AuthPage
          accounts={accounts}
          employees={employees}
          onLoginSuccess={(user) => setCurrentUser(user)}
          onRegisterEmployee={(newEmp) => saveEmployee(newEmp)}
          onRegisterAdminAccount={(newAdmin, id) => saveUserAccount(id || newAdmin.username, newAdmin)}
        />
      </>
    );
  }

  // Session gate 2: Personalized Employee Dashboard
  if (currentUser.role === 'employee') {
    const matchedEmployee = employees.find(e => e.id === currentUser.employeeId);
    if (!matchedEmployee) {
      return (
        <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4">
          <OfflineIndicator />
          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-xl max-w-sm w-full text-center space-y-4">
            <div className="inline-flex p-3 bg-brand-50 text-brand-655 rounded-full animate-spin">
              <RefreshCw className="w-6 h-6 animate-spin" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Authenticating Employee Portal...</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">Loading corporate registers and active geofences from secured vault...</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-between">
        <OfflineIndicator />
        <header className="bg-white border-b border-slate-100 shadow-xs sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-brand-900 text-white rounded-xl p-2.5">
                <CalendarCheck2 className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-brand-600 uppercase tracking-widest font-mono">Operations Portal • Employee Hub</span>
                <h1 className="text-sm font-bold text-slate-900 tracking-tight leading-none mt-0.5">Alkan Tanzania Attendance & Payroll Tracker</h1>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer duration-100 transition active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5" />
                User Guide
              </button>

              <div className="text-[11px] font-mono text-slate-500 bg-slate-50 border px-3 py-1.5 rounded-xl">
                SECURE PORTAL PIN: <strong className="text-slate-800">{matchedEmployee.pin}</strong>
              </div>
              <button
                onClick={() => setCurrentUser(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 border border-slate-200 hover:border-rose-105 text-slate-600 hover:text-rose-600 font-bold text-xs flex items-center gap-1.5 cursor-pointer duration-100 transition active:scale-95"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 py-6">
          <EmployeeDashboard
            employee={matchedEmployee}
            attendanceRecords={records}
            employees={employees}
            onClockAction={handleClockAction}
            onLogout={() => setCurrentUser(null)}
            onChangePassword={(newPassword) => handleChangePassword(currentUser.username, newPassword)}
            currency={currency}
            quarterlyPerformances={performances}
            onUpdateLeaveStatus={handleUpdateLeaveStatus}
            onUpdateRecord={handleUpdateRecordDirectly}
            onUpdateEmployee={saveEmployee}
          />
        </main>

        <footer className="bg-white border-t border-slate-100 py-4 mt-8">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 font-mono gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-slate-300" />
              <span>ALKAN TANZANIA ATTENDANCE & PAYROLL TRACKER • SECURELY SECURED</span>
            </div>
            <div>
              <span>AUTHENTICATED ACCESS ONLY</span>
            </div>
          </div>
        </footer>
        {showGuide && <GuidePresentation onClose={() => setShowGuide(false)} />}
      </div>
    );
  }

  // Session gate 3: System Administrator Panel
  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-between">
      <OfflineIndicator />
      
      {/* Premium Navbar Panel Header */}
      <header className="bg-white border-b border-slate-100 shadow-xs sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand Header */}
          <div className="flex items-center gap-3">
            <div className="bg-brand-900 text-white rounded-xl p-2.5 shadow-sm shadow-brand-900/10">
              <CalendarCheck2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <span className="text-xs font-bold text-brand-600 uppercase tracking-widest font-mono">Operations Platform • Admin Domain</span>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none mt-0.5">Alkan Tanzania Attendance & Payroll Tracker</h1>
            </div>
          </div>

          {/* Quick Metrics Indicator Badge */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-slate-50 border px-3 py-1.5 rounded-full text-xs text-slate-600 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span><strong>{activeDutyCount}</strong> staff active today</span>
            </div>

            {/* Platform Toggle Controls */}
            <div className="bg-slate-100 p-1 rounded-xl flex border border-slate-200 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-white shadow-xs border border-slate-200 hover:bg-slate-300 transition cursor-pointer flex items-center gap-1 active:scale-95 duration-100"
              >
                <BookOpen className="w-3.5 h-3.5" />
                User Guide
              </button>

              <button
                onClick={() => setCurrentUser(null)}
                className="px-4.5 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-rose-600 transition cursor-pointer flex items-center gap-1 active:scale-95 duration-100"
                title="Disconnect administrator console"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500" />
                Log Out Admin
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Primary Dynamic Content Frame */}
      <main className="flex-1 py-6">
        <AdminPanel
          accounts={accounts}
          employees={employees}
          attendanceRecords={records}
          onAddEmployee={handleAddEmployee}
          onUpdateEmployeeContract={handleUpdateEmployeeContract}
          onDeleteEmployee={handleDeleteEmployee}
          onDeleteRecord={handleDeleteRecord}
          onDeleteAccount={handleDeleteAccount}
          onUpdateAccount={handleUpdateAccount}
          currency={currency}
          onChangeCurrency={setCurrency}
          quarterlyPerformances={performances}
          onSharePerformance={handleSharePerformance}
          onUpdateLeaveStatus={handleUpdateLeaveStatus}
        />
      </main>

      {/* Aesthetic Stable Footer */}
      <footer className="bg-white border-t border-slate-100 py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 font-mono gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-slate-300" />
            <span>ALKAN TANZANIA ATTENDANCE & PAYROLL TRACKER • SECURE PORTAL</span>
          </div>
          <div>
            <span>SYSTEM HIGH RELIABILITY COORDINATED • GPS GEOFENCING VALIDATED • COGNATIVE CONTROLS</span>
          </div>
        </div>
      </footer>
      {showGuide && <GuidePresentation onClose={() => setShowGuide(false)} />}
    </div>
  );
}
