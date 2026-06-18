/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Employee, AttendanceRecord, MonthPayrollRow, QuarterlyPerformance, UserAccount } from '../types';
import { FileSpreadsheet, History, Users, Plus, Upload, Download, Trash2, Eye, MapPin, UserCheck, DollarSign, Percent, FileText, CheckCircle2, Calendar, Award, Star, ShieldAlert, Check, X, HardDrive, Cloud, CloudUpload, CloudDownload, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AVATAR_MALE, AVATAR_FEMALE } from '../mockData';
import { uploadToDrive, listDriveFiles, deleteDriveFile, DriveFile, googleSignIn, getAccessToken } from '../firebase';

interface AdminPanelProps {
  accounts?: UserAccount[];
  employees: Employee[];
  attendanceRecords: AttendanceRecord[];
  onAddEmployee: (emp: Omit<Employee, 'id' | 'status'> & { id?: string }, role?: 'admin' | 'employee') => void;
  onUpdateEmployeeContract: (
    employeeId: string,
    contract: Employee['contract'],
    annualLeaveAllowance?: number,
    sickLeaveAllowance?: number,
    managerId?: string
  ) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onDeleteRecord: (recordId: string) => void;
  onDeleteAccount?: (username: string) => void;
  onUpdateAccount?: (username: string, updated: UserAccount) => void;
  currency?: string;
  onChangeCurrency?: (curr: string) => void;
  quarterlyPerformances?: QuarterlyPerformance[];
  onSharePerformance?: (newPerf: {
    employeeId: string;
    employeeName: string;
    year: number;
    quarter: number;
    punctuality: number;
    productivity: number;
    compliance: number;
    comments: string;
  }) => void;
  onUpdateLeaveStatus?: (recordId: string, status: 'Approved' | 'Rejected') => void;
}

const getCoordinateClockDetails = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const offset = -d.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const offsetHrs = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
  const offsetMins = String(Math.abs(offset) % 60).padStart(2, '0');
  return {
    date: `${y}-${m}-${day}`,
    time: `${h}:${min} GMT${sign}${offsetHrs}:${offsetMins}`
  };
};

const isLateClockIn = (clockInTimeStr: string, isLeave: boolean | undefined): boolean => {
  if (isLeave) return false;
  const d = new Date(clockInTimeStr);
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  return h > 9 || (h === 9 && (m > 0 || s > 0));
};

export default function AdminPanel({
  accounts = [],
  employees,
  attendanceRecords,
  onAddEmployee,
  onUpdateEmployeeContract,
  onDeleteEmployee,
  onDeleteRecord,
  onDeleteAccount,
  onUpdateAccount,
  currency = '$',
  onChangeCurrency,
  quarterlyPerformances = [],
  onSharePerformance,
  onUpdateLeaveStatus
}: AdminPanelProps) {
  
  const [activeTab, setActiveTab] = useState<'payroll' | 'logs' | 'employees' | 'accounts' | 'leaves' | 'performance' | 'drive'>('payroll');
  
  // Google Drive states
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveLoading, setDriveLoading] = useState<boolean>(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [driveLinked, setDriveLinked] = useState<boolean>(false);

  useEffect(() => {
    if (activeTab === 'drive') {
      fetchDriveFiles();
    }
  }, [activeTab]);

  const fetchDriveFiles = async () => {
    setDriveLoading(true);
    setDriveError(null);
    try {
      const hasToken = await getAccessToken();
      if (hasToken) {
        setDriveLinked(true);
        const files = await listDriveFiles();
        setDriveFiles(files);
      } else {
        setDriveLinked(false);
      }
    } catch (err: any) {
      console.warn("Could not list Google Drive snapshots:", err);
      setDriveError(err.message || "Failed to list Google Drive backups.");
      setDriveLinked(false);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleBackupToDrive = async () => {
    setBackupStatus("Preparing spreadsheet content...");
    setDriveError(null);
    try {
      const headers = [
        'Employee ID',
        'Employee Name',
        'Designation / Role',
        'Working Period',
        'Completed Work Hours',
        'Annual Leaves Taken',
        'Annual Leave Allowance',
        'Sick Leaves Taken',
        'Sick Leave Allowance',
        'Gross Base Salary',
        'Tax Deductions',
        'Leave Excess Deductions',
        'Net Pay Payout'
      ];

      const dataRows = payrollRows.map(row => {
        return [
          row.employeeId,
          `"${row.employeeName.replace(/"/g, '""')}"`,
          `"${row.role.replace(/"/g, '""')}"`,
          `"${selectedMonth}/${selectedYear}"`,
          row.totalHours,
          row.takenAnnualCount,
          row.annualAllowance,
          row.takenSickCount,
          row.sickAllowance,
          row.grossSalary,
          row.taxDeductions,
          row.leaveDeduction,
          row.netSalary
        ];
      });

      const csvContent = [headers.join(','), ...dataRows.map(r => r.join(','))].join('\n');
      const fileName = `Alkan_Tanzania_Payroll_${selectedMonth}_${selectedYear}_Backup_${Date.now().toString().slice(-4)}.csv`;

      setBackupStatus("Uploading as interactive Google Sheet...");
      const uploaded = await uploadToDrive(fileName, csvContent);
      setBackupStatus(`Success! File "${uploaded.name}" compiled and saved in Google Drive.`);
      
      // Reload snapshots
      await fetchDriveFiles();
      setTimeout(() => setBackupStatus(null), 5000);
    } catch (err: any) {
      console.error(err);
      setDriveError(err.message || "Excel backup and upload to Google Drive failed.");
      setBackupStatus(null);
    }
  };

  const handleDeleteBackup = async (fileId: string) => {
    setDriveError(null);
    setDriveLoading(true);
    try {
      await deleteDriveFile(fileId);
      setBackupStatus("Snapshot removed successfully from Google Drive.");
      await fetchDriveFiles();
      setTimeout(() => setBackupStatus(null), 4000);
    } catch (err: any) {
      setDriveError(err.message || "Failed to remove Google Drive file.");
    } finally {
      setDriveLoading(false);
    }
  };

  const handleManualLinkDrive = async () => {
    setDriveLoading(true);
    setDriveError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setDriveLinked(true);
        const files = await listDriveFiles();
        setDriveFiles(files);
      }
    } catch (err: any) {
      setDriveError(err.message || "Google Drive link aborted.");
    } finally {
      setDriveLoading(false);
    }
  };
  
  // Salary spreadsheet Month & Year filters
  const [selectedMonth, setSelectedMonth] = useState<number>(5); // Default to May
  const [selectedYear, setSelectedYear] = useState<number>(2026); // Default 2026
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');

  // State to maximize image by Admin and allow downloading it
  const [maximizedPhoto, setMaximizedPhoto] = useState<{ url: string; title: string } | null>(null);

  // States for Leave approval filters
  const [leaveFilter, setLeaveFilter] = useState<'pending' | 'all'>('pending');

  // States for Quarterly Performance reviews sharing
  const [perfEmpId, setPerfEmpId] = useState<string>('');
  const [perfYear, setPerfYear] = useState<number>(2026);
  const [perfQuarter, setPerfQuarter] = useState<number>(2);
  const [perfPunctuality, setPerfPunctuality] = useState<number>(5);
  const [perfProductivity, setPerfProductivity] = useState<number>(5);
  const [perfCompliance, setPerfCompliance] = useState<number>(5);
  const [perfComments, setPerfComments] = useState<string>('');
  const [perfSuccessMsg, setPerfSuccessMsg] = useState<string | null>(null);

  // State for Add Employee modal/form
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newEmpId, setNewEmpId] = useState<string>('');
  const [newEmpName, setNewEmpName] = useState<string>('');
  const [newEmpEmail, setNewEmpEmail] = useState<string>('');
  const [newEmpRole, setNewEmpRole] = useState<string>('');
  const [newEmpPin, setNewEmpPin] = useState<string>('');
  const [newEmpHourlyRate, setNewEmpHourlyRate] = useState<string>('25.50');
  const [newEmpBaseSalary, setNewEmpBaseSalary] = useState<string>('4000');
  const [newEmpAnnualLeave, setNewEmpAnnualLeave] = useState<string>('21');
  const [newEmpSickLeave, setNewEmpSickLeave] = useState<string>('14');
  const [newEmpGender, setNewEmpGender] = useState<'M' | 'F'>('M');
  const [newEmpContractFile, setNewEmpContractFile] = useState<{ name: string; size: number; type: string; dataUrl?: string } | null>(null);
  const [newEmpAccountRole, setNewEmpAccountRole] = useState<'admin' | 'employee'>('employee');
  const [newEmpManagerId, setNewEmpManagerId] = useState<string>('');

  // State for Contract upload modal
  const [uploadContractForEmpId, setUploadContractForEmpId] = useState<string | null>(null);
  const [customHourlyRate, setCustomHourlyRate] = useState<string>('');
  const [customBaseSalary, setCustomBaseSalary] = useState<string>('');
  const [customAnnualLeave, setCustomAnnualLeave] = useState<string>('21');
  const [customSickLeave, setCustomSickLeave] = useState<string>('14');
  const [customOvertimeMultiplier, setCustomOvertimeMultiplier] = useState<string>('1.5');
  const [customManagerId, setCustomManagerId] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: number; type: string; dataUrl?: string } | null>(null);
  const [contractError, setContractError] = useState<string | null>(null);

  const [deleteAccountId, setDeleteAccountId] = useState<string | null>(null);
  const [resetPwResult, setResetPwResult] = useState<string | null>(null);
  const [deleteEmployeeId, setDeleteEmployeeId] = useState<string | null>(null);
  const [deleteRecordId, setDeleteRecordId] = useState<string | null>(null);

  // Country tax rates setup stored & managed in localStorage
  const [taxes, setTaxes] = useState<Array<{ id: string; name: string; rate: number; isActive: boolean }>>(() => {
    const raw = localStorage.getItem('CYBERDYNE_TAXES');
    if (raw) {
      try { return JSON.parse(raw); } catch (e) {}
    }
    return [
      { id: 'tax-1', name: 'Standard Income Tax', rate: 10, isActive: true },
      { id: 'tax-2', name: 'Social Security Rate', rate: 2, isActive: true }
    ];
  });

  // Persist taxes on modification
  React.useEffect(() => {
    localStorage.setItem('CYBERDYNE_TAXES', JSON.stringify(taxes));
  }, [taxes]);

  const [showTaxesModal, setShowTaxesModal] = useState<boolean>(false);
  const [newTaxName, setNewTaxName] = useState<string>('');
  const [newTaxRate, setNewTaxRate] = useState<string>('');

  // Filter logs based on date/selected month
  const filteredRecords = useMemo(() => {
    return attendanceRecords.filter(record => {
      const recordDate = new Date(record.clockInTime);
      const matchesMonth = (recordDate.getMonth() + 1) === selectedMonth;
      const matchesYear = recordDate.getFullYear() === selectedYear;
      const matchesDay = selectedDay === 'all' || recordDate.getDate() === selectedDay;
      return matchesMonth && matchesYear && matchesDay;
    }).sort((a, b) => new Date(b.clockInTime).getTime() - new Date(a.clockInTime).getTime());
  }, [attendanceRecords, selectedMonth, selectedYear, selectedDay]);

  // Compute payroll summary matrix without overtime calculations
  const payrollRows = useMemo(() => {
    return employees.map(emp => {
      // Get all completed clock logs for this employee in selected month & year (ignoring leaves)
      const empLogs = attendanceRecords.filter(r => {
        if (r.employeeId !== emp.id) return false;
        if (r.isLeave) return false; // leaves are handled separately
        const rDate = new Date(r.clockInTime);
        return (rDate.getMonth() + 1) === selectedMonth && rDate.getFullYear() === selectedYear;
      });

      // Annual & Sick leaves taken in selected year
      const annualLeavesThisYear = attendanceRecords.filter(r => {
        if (r.employeeId !== emp.id || !r.isLeave || r.leaveType !== 'Annual') return false;
        const rDate = new Date(r.clockInTime);
        return rDate.getFullYear() === selectedYear;
      });

      const sickLeavesThisYear = attendanceRecords.filter(r => {
        if (r.employeeId !== emp.id || !r.isLeave || r.leaveType !== 'Sick') return false;
        const rDate = new Date(r.clockInTime);
        return rDate.getFullYear() === selectedYear;
      });

      let totalHours = 0;

      empLogs.forEach(log => {
        if (!log.clockOutTime) return; // Ignore if currently clocked in
        const durationMs = new Date(log.clockOutTime).getTime() - new Date(log.clockInTime).getTime();
        const durationHours = durationMs / (1000 * 60 * 60);
        totalHours += durationHours;
      });

      // Contract rates setup
      const baseHourlyRate = emp.contract?.terms.hourlyRate ?? 25.00;
      const basePay = totalHours * baseHourlyRate;
      const grossSalary = basePay;

      // Allowances / Deductions standard modifiers
      const allowances = empLogs.length > 0 ? empLogs.length * 15 : 0; // $15 food allowance per active duty day

      const annualAllowance = emp.annualLeaveAllowance ?? 21;
      const sickAllowance = emp.sickLeaveAllowance ?? 14;

      const takenAnnualCount = annualLeavesThisYear.length;
      const takenSickCount = sickLeavesThisYear.length;

      // Check if employee exceeded limit
      const exceededAnnualDays = Math.max(0, takenAnnualCount - annualAllowance);
      const leaveDeduction = exceededAnnualDays * (baseHourlyRate * 8); // deducting 8 hours of pay per exceeded day

      // Calculate taxes dynamically based on country rules
      const activeTaxRate = taxes.filter(t => t.isActive).reduce((sum, t) => sum + t.rate, 0);
      const taxDeductions = grossSalary * (activeTaxRate / 100);

      const totalDeductions = taxDeductions + leaveDeduction;
      const netSalary = grossSalary + allowances - totalDeductions;

      return {
        employeeId: emp.id,
        employeeName: emp.name,
        role: emp.role,
        hourlyRate: baseHourlyRate,
        totalHours: Number(totalHours.toFixed(1)),
        overtimeHours: 0,
        basePay: Number(basePay.toFixed(2)),
        overtimePay: 0,
        grossSalary: Number(grossSalary.toFixed(2)),
        allowances: Number(allowances.toFixed(2)),
        deductions: Number(totalDeductions.toFixed(2)),
        netSalary: Number(Math.max(0, netSalary).toFixed(2)),
        
        // Metadata fields for visual representation
        annualAllowance,
        sickAllowance,
        takenAnnualCount,
        takenSickCount,
        exceededAnnualDays,
        leaveDeduction: Number(leaveDeduction.toFixed(2)),
        taxDeductions: Number(taxDeductions.toFixed(2)),
        activeTaxRate
      };
    });
  }, [employees, attendanceRecords, selectedMonth, selectedYear, taxes]);

  // Aggregate stats
  const payrollTotalSum = useMemo(() => {
    return payrollRows.reduce((acc, row) => ({
      hours: acc.hours + row.totalHours,
      gross: acc.gross + row.grossSalary,
      net: acc.net + row.netSalary,
      deductions: acc.deductions + row.deductions
    }), { hours: 0, gross: 0, net: 0, deductions: 0 });
  }, [payrollRows]);

  // Export to standard Excel-compatible CSV format focusing on hours, leaves & wages
  const exportToExcelCSV = () => {
    const headers = [
      'Employee ID',
      'Employee Name',
      'Designation / Role',
      'Working Period',
      'Completed Work Hours',
      'Annual Leaves Taken',
      'Annual Leave Allowance',
      'Sick Leaves Taken',
      'Sick Leave Allowance',
      'Gross Salary',
      'Tax Deductions',
      'Leave Excess Deductions',
      'Net Pay Payout'
    ];

    const dataRows = payrollRows.map(row => {
      return [
        row.employeeId,
        `"${row.employeeName.replace(/"/g, '""')}"`,
        `"${row.role.replace(/"/g, '""')}"`,
        `"${selectedMonth}/${selectedYear}"`,
        row.totalHours,
        row.takenAnnualCount,
        row.annualAllowance,
        row.takenSickCount,
        row.sickAllowance,
        row.grossSalary,
        row.taxDeductions,
        row.leaveDeduction,
        row.netSalary
      ];
    });

    // Construct spreadsheet CSV string
    const csvContent = "data:text/csv;charset=utf-8," 
      + [
          `"MONTHLY WORKPLACE PAYROLL & LEAVE SHEET: ${selectedMonth}/${selectedYear}"`,
          "",
          headers.join(","), 
          ...dataRows.map(e => e.join(","))
        ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Hours_Worksheet_Report_${selectedYear}_0${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export every historical log in localStorage as CSV
  const exportAllRecordsToCSV = () => {
    const headers = [
      'Record ID',
      'Employee ID',
      'Employee Name',
      'Clock-In Time (Standard Coordinated Time)',
      'Clock-Out Time (Standard Coordinated Time)',
      'Clock-In Geotag',
      'Clock-Out Geotag',
      'Shift Notes'
    ];

    const dataRows = attendanceRecords.map(rec => [
      rec.id,
      rec.employeeId,
      `"${rec.employeeName.replace(/"/g, '""')}"`,
      rec.clockInTime,
      rec.clockOutTime || 'Active Duty',
      `"${rec.clockInLocation.label.replace(/"/g, '""')}"`,
      rec.clockOutLocation ? `"${rec.clockOutLocation.label.replace(/"/g, '""')}"` : 'None',
      rec.notes ? `"${rec.notes.replace(/"/g, '""')}"` : ''
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [
          `"COMPLETE HISTORICAL ATTENDANCE LEDGER REPORT"`,
          "",
          headers.join(","), 
          ...dataRows.map(e => e.join(","))
        ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Historical_Attendance_Register_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export every historical log as JSON
  const exportAllRecordsToJSON = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(attendanceRecords, null, 2)
    )}`;
    const link = document.createElement("a");
    link.setAttribute("href", jsonString);
    link.setAttribute("download", `Historical_Attendance_Register_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  // Picker handling for contract during employee creation
  const handleNewEmpContractPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewEmpContractFile({
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Add Employee submit form actions
  const handleSubmitAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName || !newEmpEmail || !newEmpRole || !newEmpPin) return;

    onAddEmployee({
      id: newEmpId?.trim() || undefined,
      name: newEmpName,
      email: newEmpEmail,
      role: newEmpRole,
      pin: newEmpPin,
      avatar: newEmpGender === 'M' ? AVATAR_MALE : AVATAR_FEMALE,
      joinedDate: new Date().toISOString().slice(0, 10),
      annualLeaveAllowance: Number(newEmpAnnualLeave) || 21,
      sickLeaveAllowance: Number(newEmpSickLeave) || 14,
      managerId: newEmpManagerId || undefined,
      contract: {
        name: newEmpContractFile?.name || 'Standard_Employment_Contract.pdf',
        size: newEmpContractFile?.size || 98000,
        type: newEmpContractFile?.type || 'application/pdf',
        uploadedAt: new Date().toISOString(),
        dataUrl: newEmpContractFile?.dataUrl,
        terms: {
          baseSalary: Number(newEmpBaseSalary) || 3000,
          hourlyRate: Number(newEmpHourlyRate) || 20.00,
          overtimeRate: Number(newEmpHourlyRate) || 20.00, // No overtime calculation, matches base
          weeklyTargetHours: 40,
          signedDate: new Date().toISOString().slice(0, 10)
        }
      }
    }, newEmpAccountRole);

    // Reset controls
    setNewEmpId('');
    setNewEmpName('');
    setNewEmpEmail('');
    setNewEmpRole('');
    setNewEmpPin('');
    setNewEmpHourlyRate('25.50');
    setNewEmpBaseSalary('4000');
    setNewEmpAnnualLeave('21');
    setNewEmpSickLeave('14');
    setNewEmpContractFile(null);
    setNewEmpAccountRole('employee');
    setNewEmpManagerId('');
    setShowAddModal(false);
  };

  // Upload/Sign Contract handling
  const handleContractFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedFile({
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const submitContractSave = () => {
    if (!uploadContractForEmpId) {
      setContractError("Invalid employee reference.");
      return;
    }

    const emp = employees.find(e => e.id === uploadContractForEmpId);
    if (!emp) return;

    const rate = Number(customHourlyRate) || emp.contract?.terms.hourlyRate || 25.00;
    const basePay = Number(customBaseSalary) || emp.contract?.terms.baseSalary || 4000;
    const annualDays = Number(customAnnualLeave) || emp.annualLeaveAllowance || 21;
    const sickDays = Number(customSickLeave) || emp.sickLeaveAllowance || 14;

    const docFile = uploadedFile || {
      name: emp.contract?.name || 'Standard_Employment_Contract.pdf',
      size: emp.contract?.size || 95000,
      type: emp.contract?.type || 'application/pdf',
      dataUrl: emp.contract?.dataUrl
    };

    onUpdateEmployeeContract(
      uploadContractForEmpId,
      {
        name: docFile.name,
        size: docFile.size,
        type: docFile.type,
        uploadedAt: new Date().toISOString(),
        dataUrl: docFile.dataUrl,
        terms: {
          baseSalary: basePay,
          hourlyRate: rate,
          overtimeRate: rate, // No overtime calculation multiplier, strictly flat base rate
          weeklyTargetHours: 40,
          signedDate: new Date().toISOString().slice(0, 10)
        }
      },
      annualDays,
      sickDays,
      customManagerId
    );

    // Reset States
    setUploadContractForEmpId(null);
    setUploadedFile(null);
    setCustomHourlyRate('');
    setCustomBaseSalary('');
    setCustomAnnualLeave('21');
    setCustomSickLeave('14');
    setCustomManagerId('');
    setContractError(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-2">
      
      {/* 1. Admin Task Tabs bar */}
      <div className="bento-card !p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans">
        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 w-full sm:w-auto">
          <select
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as 'payroll' | 'logs' | 'employees' | 'accounts' | 'leaves' | 'performance' | 'drive')}
            className="w-full bg-white text-brand-900 border border-slate-200/60 shadow-sm rounded-lg px-4 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500 transition cursor-pointer appearance-none"
          >
            <option value="payroll">Monthly Hour Worksheet (Excel)</option>
            <option value="logs">Duty clock-in logs</option>
            <option value="employees">Employees & Contracts Vault</option>
            <option value="accounts">Accounts & Access Control</option>
            <option value="leaves">Leave Approvals {attendanceRecords.filter(r => r.isLeave && r.leaveStatus === 'Pending').length > 0 ? `(${attendanceRecords.filter(r => r.isLeave && r.leaveStatus === 'Pending').length})` : ''}</option>
            <option value="performance">Quarter Performance</option>
            <option value="drive">Google Drive snapshots</option>
          </select>
        </div>
 
        <div className="flex flex-wrap items-center gap-3">
          {/* Global Currency Selection Group */}
          <div className="flex items-center gap-2 shrink-0 bg-white border-2 border-slate-200 p-1.5 rounded-xl shadow-xs">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono pl-1.5 pr-0.5">Currency:</span>
            <select
              value={currency}
              onChange={(e) => onChangeCurrency && onChangeCurrency(e.target.value)}
              className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 font-bold focus:outline-none focus:ring-1 focus:ring-brand-500 font-mono tracking-widest cursor-pointer mr-0.5"
            >
              {['TZS', '$', '€', '£', 'EGP'].map((cur) => (
                <option key={cur} value={cur}>{cur}</option>
              ))}
            </select>
          </div>

          {/* Date Month Filter panel */}
          <div className="flex items-center gap-2 shrink-0 bg-white border-2 border-slate-200 p-1 rounded-xl shadow-xs">
            <label htmlFor="month-select" className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono ml-2">Period:</label>
            <select
              id="month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none font-semibold"
            >
              {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((mName, idx) => (
                <option key={idx} value={idx + 1}>{mName}</option>
              ))}
            </select>

            <select
              id="day-select"
              value={selectedDay}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDay(val === 'all' ? 'all' : Number(val));
              }}
              className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5 text-xs text-slate-700 focus:outline-none font-semibold cursor-pointer"
            >
              <option value="all">All Days</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>Day {d}</option>
              ))}
            </select>

            <select
              id="year-select"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5 text-xs text-slate-700 focus:outline-none font-semibold mr-1"
            >
              {[2025, 2026, 2027].map((yr) => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* TAB SUB-VIEWS */}
      <AnimatePresence mode="wait">
        
        {/* VIEW 1: PAYROLL SPREADSHEET */}
        {activeTab === 'payroll' && (
          <motion.div
            key="payroll_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            {/* Top Quick Stats row focusing on Hour logs & Staff metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bento-card flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">Total Tracked Hours</span>
                  <div className="text-2xl font-black text-slate-800 font-mono mt-0.5">
                    {payrollTotalSum.hours.toFixed(1)} <span className="text-xs font-sans font-bold text-slate-400">HRS</span>
                  </div>
                </div>
                <History className="w-10 h-10 text-brand-600 bg-brand-50 p-2 rounded-xl border-2 border-brand-100" />
              </div>
              
              <div className="bento-card flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">Total Staff count</span>
                  <div className="text-2xl font-black text-slate-800 font-mono mt-0.5">
                    {employees.length} <span className="text-xs font-sans font-bold text-slate-400">STAFF</span>
                  </div>
                </div>
                <Users className="w-10 h-10 text-indigo-600 bg-indigo-50 p-2 rounded-xl border-2 border-indigo-100" />
              </div>

              <div className="bento-card flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">ON-DUTY STAFF TODAY</span>
                  <div className="text-2xl font-black text-emerald-700 font-mono mt-0.5">
                    {employees.filter(e => e.status === 'In').length} <span className="text-xs font-sans font-bold text-emerald-500">ACTIVE</span>
                  </div>
                </div>
                <UserCheck className="w-10 h-10 text-emerald-600 bg-emerald-50 p-2 rounded-xl border-2 border-emerald-100" />
              </div>

              <div className="bento-card flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">Total Period Records</span>
                  <div className="text-2xl font-black text-teal-700 font-mono mt-0.5">
                    {filteredRecords.length} <span className="text-xs font-sans font-bold text-teal-400">LOGS</span>
                  </div>
                </div>
                <FileText className="w-10 h-10 text-teal-600 bg-teal-50 p-2 rounded-xl border-2 border-teal-100" />
              </div>
            </div>

            {/* Simulated Live Excel/Google Spreadsheets Grid */}
            <div className="bento-card overflow-hidden !p-0">
              <div className="px-6 py-4 border-b-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50/60 gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600 animate-bounce" />
                    Month Hour Worksheet Report 
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Dynamic aggregates, tax brackets, and leave penalization factors calculated in real-time
                  </p>
                </div>
                
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowTaxesModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-2 border-indigo-205 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Percent className="w-3.5 h-3.5 text-indigo-600" />
                    Country Taxes ({taxes.filter(t => t.isActive).reduce((sum, t) => sum + t.rate, 0)}%)
                  </button>

                  <button
                    type="button"
                    onClick={exportToExcelCSV}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer border-2 border-emerald-800 shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    Export to Excel (CSV)
                  </button>
                </div>
              </div>

              {/* Spreadsheets frame structure */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-700 min-w-[1000px]">
                  <thead className="bg-slate-100 font-bold border-b-2 border-slate-200 text-slate-700 uppercase tracking-wide text-[10px] font-mono">
                    <tr>
                      <th className="p-3 border-r border-slate-200 text-center">ID</th>
                      <th className="p-3 border-r border-slate-200">Employee Name</th>
                      <th className="p-3 border-r border-slate-200">Role / Designation</th>
                      <th className="p-3 border-r border-slate-200 text-center font-bold text-indigo-900">Annual Leaves</th>
                      <th className="p-3 border-r border-slate-200 text-center font-bold text-indigo-900">Sick Leaves</th>
                      <th className="p-3 border-r border-slate-200 text-right">Hours Logged</th>
                      <th className="p-3 border-r border-slate-200 text-right">Gross Salary</th>
                      <th className="p-3 border-r border-slate-200 text-right">Taxes Dev</th>
                      <th className="p-3 border-r border-slate-200 text-right text-rose-700 font-black">Leave Deduct</th>
                      <th className="p-3 text-right text-emerald-950 font-black bg-emerald-50/40 pr-5">Net Payable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium font-sans text-xs bg-white">
                    {payrollRows.map(row => {
                      return (
                        <tr key={row.employeeId} className="hover:bg-slate-50/50 transition duration-75">
                          <td className="p-3 border-r border-slate-100 font-mono font-bold text-slate-500 text-center">{row.employeeId}</td>
                          <td className="p-3 border-r border-slate-100 font-bold text-slate-900">
                            {row.employeeName}
                          </td>
                          <td className="p-3 border-r border-slate-100 text-slate-600">
                            {row.role}
                          </td>
                          <td className="p-3 border-r border-slate-100 text-center">
                            <span className="font-mono text-slate-700">{row.takenAnnualCount}</span>
                            <span className="text-slate-400"> / {row.annualAllowance}d</span>
                            {row.exceededAnnualDays > 0 && (
                              <span className="block text-[9px] text-rose-600 font-bold font-mono">
                                Exceeded +{row.exceededAnnualDays}d
                              </span>
                            )}
                          </td>
                          <td className="p-3 border-r border-slate-100 text-center">
                            <span className="font-mono text-slate-700">{row.takenSickCount}</span>
                            <span className="text-slate-400"> / {row.sickAllowance}d</span>
                          </td>
                          <td className="p-3 border-r border-slate-100 text-right font-mono text-slate-600 font-semibold">{row.totalHours} hrs</td>
                          <td className="p-3 border-r border-slate-100 text-right font-mono font-bold text-slate-800">{currency}{row.grossSalary}</td>
                          <td className="p-3 border-r border-slate-100 text-right font-mono text-slate-600">
                            <div>{currency}{row.taxDeductions}</div>
                            <div className="text-[9px] text-slate-400 font-bold">combined ({row.activeTaxRate}%)</div>
                          </td>
                          <td className="p-3 border-r border-slate-100 text-right font-mono text-rose-700 font-bold">
                            {row.leaveDeduction > 0 ? (
                              <>
                                <div>-{currency}{row.leaveDeduction}</div>
                                <span className="text-[9px] text-rose-500 font-bold">exceeded leave days</span>
                              </>
                            ) : (
                              <span className="text-slate-300 italic text-[11px] font-normal">No deduction</span>
                            )}
                          </td>
                          <td className="p-3 text-right font-mono font-black text-emerald-700 bg-emerald-50/25 pr-5">
                            {currency}{row.netSalary}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-800 font-mono text-[11px]">
                    <tr>
                      <td colSpan={3} className="p-3 text-right text-[10px] uppercase font-mono text-slate-500">Aggregated Matrix:</td>
                      <td className="p-3 border-r border-slate-105 text-center font-bold text-slate-700">
                        {payrollRows.reduce((sum, r) => sum + r.takenAnnualCount, 0)}d Taken
                      </td>
                      <td className="p-3 border-r border-slate-105 text-center font-bold text-slate-700">
                        {payrollRows.reduce((sum, r) => sum + r.takenSickCount, 0)}d Taken
                      </td>
                      <td className="p-3 border-r border-slate-105 text-right text-slate-700">
                        {payrollRows.reduce((sum, r) => sum + r.totalHours, 0).toFixed(1)} Hrs
                      </td>
                      <td className="p-3 border-r border-slate-105 text-right text-slate-800">
                        {currency}{payrollRows.reduce((sum, r) => sum + r.grossSalary, 0).toFixed(2)}
                      </td>
                      <td className="p-3 border-r border-slate-105 text-right text-slate-600">
                        {currency}{payrollRows.reduce((sum, r) => sum + r.taxDeductions, 0).toFixed(2)}
                      </td>
                      <td className="p-3 border-r border-slate-105 text-right text-rose-700">
                        -{currency}{payrollRows.reduce((sum, r) => sum + r.leaveDeduction, 0).toFixed(2)}
                      </td>
                      <td className="p-3 text-right text-emerald-800 bg-emerald-50 font-black text-xs pr-5">
                        {currency}{payrollRows.reduce((sum, r) => sum + r.netSalary, 0).toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* VIEW 2: LOGS HISTORY */}
        {activeTab === 'logs' && (
          <motion.div
            key="logs_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bento-card overflow-hidden !p-0"
          >
            <div className="px-6 py-4 border-b-2 border-slate-200 bg-slate-50/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 tracking-tight text-sm">Attendance Clock In & Out Entries Log</h3>
                <p className="text-xs text-slate-500 font-mono">List of physical shift check-ins with geo-lock verified stamps</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="btn-download-all-csv"
                  onClick={exportAllRecordsToCSV}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 border-2 border-slate-200 text-slate-700 hover:bg-slate-200 font-bold text-[11px] flex items-center gap-1.5 transition active:scale-95 duration-100 cursor-pointer"
                  title="Download all logs from localStorage in CSV spreadsheet"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download All (CSV)
                </button>
                <span className="text-xs font-mono font-bold text-slate-700 bg-indigo-50/40 border border-indigo-100 px-2.5 py-1.5 rounded-xl shrink-0">
                  RECORDS LOADED: {filteredRecords.length}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              {filteredRecords.length === 0 ? (
                <div className="text-center py-12 px-4 whitespace-normal text-slate-400">
                  <History className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-bold">No recorded shifts encountered for this period</p>
                  <p className="text-xs text-slate-400 mt-1 font-mono">Select another active month/year working window filters above</p>
                </div>
              ) : (
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 border-b-2 border-slate-200 text-slate-705 font-bold uppercase tracking-wide text-[10px] font-mono">
                    <tr>
                      <th className="p-4">Employee</th>
                      <th className="p-4">Clock In Stamp</th>
                      <th className="p-4">Clock Out Stamp</th>
                      <th className="p-4 text-center">Duration</th>
                      <th className="p-4">GPS Geo-Lock Details</th>
                      <th className="p-4 text-center">Proofs Snapshots</th>
                      <th className="p-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.map((rec) => {
                      const clockInDate = new Date(rec.clockInTime);
                      const clockOutDate = rec.clockOutTime ? new Date(rec.clockOutTime) : null;
                      
                      const durationStr = clockOutDate 
                        ? ((clockOutDate.getTime() - clockInDate.getTime()) / (1000 * 60 * 60)).toFixed(1) + ' hrs'
                        : 'Currently Duty';

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/40 transition">
                          <td className="p-4">
                            <div className="font-semibold text-slate-900">{rec.employeeName}</div>
                            <span className="text-[10px] text-slate-400 font-mono block">ID: {rec.employeeId}</span>
                          </td>
                          <td className="p-4 font-mono text-slate-600">
                            <div className="flex items-center gap-1.5">
                              <span>{getCoordinateClockDetails(clockInDate).date}</span>
                              {isLateClockIn(rec.clockInTime, rec.isLeave) && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 font-sans rounded bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200 shadow-xs" title="Clocked in after 9:00 AM">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                                  LATE
                                </span>
                              )}
                            </div>
                            <div className="font-bold text-slate-800">
                              {getCoordinateClockDetails(clockInDate).time}
                            </div>
                          </td>
                          <td className="p-4 font-mono text-slate-600">
                            {clockOutDate ? (
                              <>
                                <div>{getCoordinateClockDetails(clockOutDate).date}</div>
                                <div className="font-bold text-slate-800">
                                  {getCoordinateClockDetails(clockOutDate).time}
                                </div>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-sans rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[10px] border border-emerald-100">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                Active Duty In
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-center font-bold font-mono text-slate-800">
                            {durationStr}
                          </td>
                          <td className="p-4 leading-relaxed max-w-[200px]">
                            <div className="flex items-start gap-1">
                              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                              <div className="text-xs">
                                <span className="font-medium text-slate-800">{rec.clockInLocation.label}</span>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  IN: {rec.clockInLocation.latitude.toFixed(4)}, {rec.clockInLocation.longitude.toFixed(4)}
                                  {rec.clockOutLocation && (
                                    <>
                                      <br />
                                      OUT: {rec.clockOutLocation.latitude.toFixed(4)}, {rec.clockOutLocation.longitude.toFixed(4)}
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            {rec.notes && (
                              <div className="mt-1.5 bg-slate-50 p-1.5 rounded text-[11px] text-slate-600 italic border-l-2 border-slate-300">
                                "{rec.notes}"
                              </div>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex gap-1.5 justify-center">
                              {rec.clockInPhoto ? (
                                <div className="group relative">
                                  <img 
                                    src={rec.clockInPhoto} 
                                    alt="Clock In Proof" 
                                    onClick={() => setMaximizedPhoto({ url: rec.clockInPhoto!, title: `${rec.employeeName} — Clock-In Proof` })}
                                    className="w-8 h-8 rounded object-cover border border-slate-200 cursor-zoom-in hover:scale-200 hover:border-indigo-500 transition-all origin-center z-10"
                                    referrerPolicy="no-referrer"
                                    title="Click to maximize & download picture"
                                  />
                                  <span className="hidden group-hover:block absolute bg-slate-900 text-white font-mono text-[9px] px-1 py-0.5 rounded -top-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap z-20">Clock-In Cam</span>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">No photo IN</span>
                              )}
                              {rec.clockOutPhoto ? (
                                <div className="group relative">
                                  <img 
                                    src={rec.clockOutPhoto} 
                                    alt="Clock Out Proof" 
                                    onClick={() => setMaximizedPhoto({ url: rec.clockOutPhoto!, title: `${rec.employeeName} — Clock-Out Proof` })}
                                    className="w-8 h-8 rounded object-cover border border-slate-200 cursor-zoom-in hover:scale-200 hover:border-indigo-500 transition-all origin-center z-10"
                                    referrerPolicy="no-referrer"
                                    title="Click to maximize & download picture"
                                  />
                                  <span className="hidden group-hover:block absolute bg-slate-900 text-white font-mono text-[9px] px-1 py-0.5 rounded -top-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap z-20">Clock-Out Cam</span>
                                </div>
                              ) : rec.clockOutTime ? (
                                <span className="text-[10px] text-slate-400 italic">No photo OUT</span>
                              ) : null}
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                if (deleteRecordId === rec.id) {
                                  onDeleteRecord(rec.id);
                                  setDeleteRecordId(null);
                                } else {
                                  setDeleteRecordId(rec.id);
                                  setTimeout(() => setDeleteRecordId(null), 3000);
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600 p-1 flex items-center rounded-md transition hover:bg-rose-50 cursor-pointer font-bold text-[10px] uppercase font-mono"
                              title={deleteRecordId === rec.id ? "Click to confirm deletion" : "Delete Record"}
                            >
                              {deleteRecordId === rec.id ? "Confirm?" : <Trash2 className="w-4.5 h-4.5 mx-auto" />}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        )}

        {/* VIEW 3: EMPLOYEES & CONTRACT VAULT */}
        {activeTab === 'employees' && (
          <motion.div
            key="employees_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            {/* Header / Add Employees triggers */}
            <div className="bento-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans">
              <div>
                <h3 className="font-bold text-slate-900 text-lg tracking-tight">Employment Registers & Contracts Vault</h3>
                <p className="text-xs text-slate-500 font-mono">Configure contractual base salaries, hourly pay targets, and upload signed agreements</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewEmpId(`EMP-${Math.floor(100 + Math.random() * 900)}`);
                  setShowAddModal(true);
                }}
                className="px-5 py-3 bg-brand-655 hover:bg-brand-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition cursor-pointer border-2 border-brand-800 shadow-sm active:scale-95 duration-100 shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Employee Record
              </button>
            </div>

            {/* List Employees layout cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {employees.map((emp) => (
                <div key={emp.id} className="bento-card overflow-hidden !p-0 hover:shadow-md transition flex flex-col justify-between">
                  
                  {/* Employee Details and Avatar */}
                  <div className="p-5 flex gap-4 items-start">
                    <img
                      src={emp.avatar || AVATAR_MALE}
                      alt={emp.name}
                      className="w-14 h-14 rounded-full border border-slate-100 p-0.5 shrink-0 select-none"
                      referrerPolicy="no-referrer"
                    />
                    <div className="space-y-1 min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 uppercase font-bold">
                        {emp.id}
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm truncate leading-tight">{emp.name}</h4>
                      <p className="text-xs text-slate-500 truncate">{emp.role}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">{emp.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (deleteEmployeeId === emp.id) {
                          onDeleteEmployee(emp.id);
                          setDeleteEmployeeId(null);
                        } else {
                          setDeleteEmployeeId(emp.id);
                          setTimeout(() => setDeleteEmployeeId(null), 3000); // 3 seconds timeout
                        }
                      }}
                      className="text-slate-300 flex items-center hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition cursor-pointer font-bold text-[10px] uppercase font-mono"
                      title={deleteEmployeeId === emp.id ? "Click to confirm deletion" : "Decommission Employee"}
                    >
                      {deleteEmployeeId === emp.id ? "Confirm?" : <Trash2 className="w-4 h-4 mx-auto" />}
                    </button>
                  </div>
                  {/* Salary Contract indicators */}
                  <div className="px-5 py-3 border-y-2 border-slate-200 bg-slate-50/60 space-y-2.5 text-xs">
                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">
                      <span>Terms & Allowances</span>
                      <span className="text-brand-655 font-bold">SIGNED & VALID</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-slate-700 pt-0.5 font-sans">
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold block leading-tight font-mono uppercase">Hourly Pay Rate:</span>
                        <span className="font-extrabold font-mono text-slate-800 text-sm">{currency}{emp.contract?.terms.hourlyRate.toFixed(2)}/hr</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold block leading-tight font-mono uppercase">Base Target Mo:</span>
                        <span className="font-extrabold font-mono text-slate-800 text-sm">{currency}{emp.contract?.terms.baseSalary.toLocaleString('en', { maximumFractionDigits: 0 })}/mo</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-emerald-600 font-bold block leading-tight font-mono uppercase">Annual Leaves:</span>
                        <span className="font-black text-slate-800 text-xs">{emp.annualLeaveAllowance ?? 21} days Max</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-indigo-600 font-bold block leading-tight font-mono uppercase">Sick Leaves:</span>
                        <span className="font-black text-slate-800 text-xs">{emp.sickLeaveAllowance ?? 14} days Max</span>
                      </div>
                    </div>

                    <div className="mt-2 text-slate-600 border border-slate-100 bg-white/50 p-1.5 rounded-lg text-[10px] flex items-center justify-between font-mono gap-1">
                      <span>Allowance:</span>
                      <span className="text-slate-800 font-bold">{emp.annualLeaveAllowance ?? 21} Annual / {emp.sickLeaveAllowance ?? 14} Sick</span>
                    </div>

                    <div className="mt-2 text-slate-600 border border-slate-100 bg-white/50 p-1.5 rounded-lg text-[10px] flex items-center justify-between font-mono gap-1">
                      <span>Reporting Manager:</span>
                      <span className="text-indigo-700 font-bold">
                        {emp.managerId 
                          ? (employees.find(m => m.id === emp.managerId)?.name || `ID: ${emp.managerId}`)
                          : "None (Direct Admin)"}
                      </span>
                    </div>

                    <div className="mt-2.5 pt-2 flex justify-between items-center bg-white p-2 rounded-xl border-2 border-slate-200">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate text-[11px] font-bold text-slate-600" title={emp.contract?.name || 'Standard Agreement'}>
                          {emp.contract?.name || 'Standard Agreement'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadContractForEmpId(emp.id);
                          setCustomHourlyRate(emp.contract?.terms.hourlyRate.toString() || '');
                          setCustomBaseSalary(emp.contract?.terms.baseSalary.toString() || '');
                          setCustomAnnualLeave(emp.annualLeaveAllowance?.toString() || '21');
                          setCustomSickLeave(emp.sickLeaveAllowance?.toString() || '14');
                          setCustomManagerId(emp.managerId || '');
                        }}
                        className="text-[10px] font-bold text-brand-600 hover:text-brand-800 uppercase tracking-widest font-mono whitespace-nowrap cursor-pointer"
                      >
                        Adjust/Renew
                      </button>
                    </div>
                  </div>

                  {/* Kiosk PIN Display Footer */}
                  <div className="px-5 py-3 flex justify-between items-center text-[11px] text-slate-500 font-mono bg-slate-50/40">
                    <span>Terminal PIN Code:</span>
                    <span className="font-black tracking-widest text-slate-400 inline-block bg-white border border-slate-200 px-2 py-0.5 rounded-lg shadow-inner">
                      ••••
                    </span>
                  </div>

                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* VIEW 3.5: ACCOUNTS & ACCESS CONTROL */}
        {activeTab === 'accounts' && (
          <motion.div
            key="accounts_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            <div className="bento-card p-5 space-y-4 font-sans h-fit">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3 border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm uppercase tracking-tight flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-rose-500" />
                    Accounts & Access Control
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">Manage portal logins, permissions, and security overrides.</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-sans whitespace-nowrap">
                  <thead className="text-[10px] uppercase font-mono text-slate-400 bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 min-w-[150px]">Username</th>
                      <th className="px-4 py-3">Linked Employee</th>
                      <th className="px-4 py-3">Role Level</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/80 bg-white">
                    {accounts.map(acc => {
                       const linkedEmp = employees.find(e => e.id === acc.employeeId);
                       const accountIdentifier = acc.id || acc.username;
                       return (
                         <tr key={accountIdentifier} className="hover:bg-slate-50/50 transition">
                            <td className="px-4 py-3 font-bold text-slate-700">@{acc.username}</td>
                            <td className="px-4 py-3 text-slate-600">
                              {linkedEmp ? linkedEmp.name : acc.name}
                              {acc.employeeId && <span className="ml-1 text-[9px] bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-400">{acc.employeeId}</span>}
                            </td>
                            <td className="px-4 py-3">
                               <select 
                                 value={acc.role} 
                                 onChange={(e) => {
                                   if (onUpdateAccount) {
                                      onUpdateAccount(accountIdentifier, { ...acc, role: e.target.value as 'admin' | 'employee'});
                                   }
                                 }}
                                 className="text-[10px] font-bold px-2 py-1 rounded bg-slate-100 border-none select-none cursor-pointer outline-none uppercase font-mono"
                               >
                                 <option value="employee">Employee</option>
                                 <option value="admin">Administrator</option>
                               </select>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {resetPwResult && resetPwResult.includes(`@${acc.username}`) && (
                                <span className="text-emerald-500 font-bold text-[10px] uppercase font-mono mr-5 transition">
                                  {resetPwResult}
                                </span>
                              )}
                              
                              <button
                                type="button"
                                onClick={() => {
                                  const newPw = Math.floor(1000 + Math.random() * 9000).toString();
                                  if (onUpdateAccount) {
                                    onUpdateAccount(accountIdentifier, { ...acc, passwordHash: newPw });
                                    setResetPwResult(`@${acc.username} NEW PIN: ${newPw}`);
                                    setTimeout(() => setResetPwResult(null), 10000); // clear after 10s
                                  }
                                }}
                                className="text-brand-600 hover:text-brand-800 font-bold text-[10px] uppercase tracking-wider font-mono mr-5 transition cursor-pointer"
                              >
                                Set Random Password
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  if (deleteAccountId === accountIdentifier) {
                                    if (onDeleteAccount) onDeleteAccount(accountIdentifier);
                                    setDeleteAccountId(null);
                                  } else {
                                    setDeleteAccountId(accountIdentifier);
                                    setTimeout(() => setDeleteAccountId(null), 3000); // wait 3s
                                  }
                                }}
                                className="text-rose-500 hover:text-rose-700 font-bold text-[10px] uppercase tracking-wider font-mono transition cursor-pointer"
                              >
                                {deleteAccountId === accountIdentifier ? 'Confirm Delete?' : 'Revoke & Delete'}
                              </button>
                            </td>
                         </tr>
                       );
                    })}
                  </tbody>
                </table>
                {accounts.length === 0 && (
                   <div className="text-center py-6 text-slate-400 text-xs font-mono">No accounts registered yet.</div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* VIEW 4: LEAVE REQUEST APPROVALS */}
        {activeTab === 'leaves' && (
          <motion.div
            key="leaves_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            <div className="bento-card p-5 space-y-4 font-sans">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3 border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm uppercase tracking-tight flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-500" />
                    Staff Leave Request & Approvals Desk
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">Process, approve, or reject registered annual & sick leaves</p>
                </div>

                <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start border">
                  {(['pending', 'all'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setLeaveFilter(filter)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition uppercase cursor-pointer ${
                        leaveFilter === filter
                          ? 'bg-white text-slate-800 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {filter === 'pending' ? 'Pending Action' : 'All Requests Log'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Leave records table */}
              {(() => {
                const leaveRecords = attendanceRecords.filter(r => {
                  if (!r.isLeave) return false;
                  if (leaveFilter === 'pending') {
                    return r.leaveStatus === 'Pending';
                  }
                  return true;
                });

                if (leaveRecords.length === 0) {
                  return (
                    <div className="text-center py-12 text-slate-400">
                      <Calendar className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="text-xs font-bold font-sans">No leave requests found</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {leaveFilter === 'pending' ? 'All submitted requests are processed.' : 'No annual or sick leaves registered.'}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold uppercase tracking-wider text-[9px] font-mono">
                        <tr>
                          <th className="p-3">EMPLOYEE</th>
                          <th className="p-3">LEAVE TYPE</th>
                          <th className="p-3 font-mono">REQUEST DATE(S)</th>
                          <th className="p-3">REASON / NOTES</th>
                          <th className="p-3">STATUS</th>
                          <th className="p-3 text-right">DECISION ACTION</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium font-sans">
                        {leaveRecords.map((rec) => {
                          const dateObj = new Date(rec.clockInTime);
                          return (
                            <tr key={rec.id} className="hover:bg-slate-50/50 transition duration-75 text-xs">
                              <td className="p-3">
                                <div className="font-bold text-slate-800">{rec.employeeName}</div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">{rec.employeeId}</div>
                              </td>
                              <td className="p-3">
                                <span className={`inline-block px-2.5 py-1 font-bold text-[9px] uppercase rounded-lg ${
                                  rec.leaveType === 'Sick'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-100'
                                    : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                                }`}>
                                  🌴 {rec.leaveType} Leave
                                </span>
                              </td>
                              <td className="p-3 font-mono text-slate-700">
                                {dateObj.toLocaleDateString([], { year: 'numeric', month: '2-digit', day: '2-digit' })}
                              </td>
                              <td className="p-3 max-w-[200px] truncate" title={rec.notes}>
                                <span className="italic">"{rec.notes || 'No comments left.'}"</span>
                              </td>
                              <td className="p-3 font-mono">
                                {rec.leaveStatus === 'Pending' ? (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-semibold text-[10px] border border-amber-200 uppercase animate-pulse">
                                    PENDING
                                  </span>
                                ) : rec.leaveStatus === 'Rejected' ? (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-100 uppercase">
                                    ✕ REJECTED
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-100 uppercase">
                                    ✓ APPROVED
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-right">
                                {rec.leaveStatus === 'Pending' ? (
                                  <div className="inline-flex gap-2 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateLeaveStatus && onUpdateLeaveStatus(rec.id, 'Approved')}
                                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase rounded-lg flex items-center gap-1 shadow-xs transition duration-75 cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onUpdateLeaveStatus && onUpdateLeaveStatus(rec.id, 'Rejected')}
                                      className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] uppercase rounded-lg flex items-center gap-1 shadow-xs transition duration-75 cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[10px] font-mono text-slate-400 uppercase font-black tracking-wider leading-none">Decision Synced</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </motion.div>
        )}

        {/* VIEW 5: QUARTER PERFORMANCE REVIEWS */}
        {activeTab === 'performance' && (
          <motion.div
            key="performance_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Left column: Entry Form */}
            <div className="lg:col-span-5 bento-card p-5 space-y-4 font-sans h-fit bg-white border border-slate-200 shadow-sm">
              <div>
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-tight flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-600" />
                  Compile & Share Quarter Performance review
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">Publish official quarterly scores and notes directly to the employee's dashboard</p>
              </div>

              {perfSuccessMsg && (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-200 text-xs font-semibold">
                  ✓ {perfSuccessMsg}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!perfEmpId) {
                    alert("Please select an employee before sharing.");
                    return;
                  }
                  if (onSharePerformance) {
                    onSharePerformance({
                      employeeId: perfEmpId,
                      employeeName: employees.find(emp => emp.id === perfEmpId)?.name || 'Unknown',
                      year: perfYear,
                      quarter: perfQuarter,
                      punctuality: perfPunctuality,
                      productivity: perfProductivity,
                      compliance: perfCompliance,
                      comments: perfComments.trim()
                    });
                    setPerfSuccessMsg("Performance Report shared successfully with employee!");
                    setPerfComments('');
                    setTimeout(() => setPerfSuccessMsg(null), 4000);
                  }
                }}
                className="space-y-4 text-xs"
              >
                {/* Employee Selector */}
                <div className="space-y-1">
                  <label htmlFor="perf-employee" className="block text-[10px] font-bold text-slate-400 font-mono uppercase">Target Employee</label>
                  <select
                    id="perf-employee"
                    required
                    value={perfEmpId}
                    onChange={(e) => setPerfEmpId(e.target.value)}
                    className="w-full text-xs rounded-xl border-2 border-slate-200 px-3 py-2 bg-slate-50/50 hover:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="">Choose employee...</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name} ({emp.id})</option>
                    ))}
                  </select>
                </div>

                {/* Quarter & Year */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="perf-year" className="block text-[10px] font-bold text-slate-400 font-mono uppercase">Evaluate Year</label>
                    <select
                      id="perf-year"
                      value={perfYear}
                      onChange={(e) => setPerfYear(Number(e.target.value))}
                      className="w-full text-xs rounded-xl border-2 border-slate-200 px-3 py-2 focus:outline-none font-semibold"
                    >
                      {[2025, 2026, 2027].map(yr => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="perf-quarter" className="block text-[10px] font-bold text-slate-400 font-mono uppercase">Select Quarter</label>
                    <select
                      id="perf-quarter"
                      value={perfQuarter}
                      onChange={(e) => setPerfQuarter(Number(e.target.value))}
                      className="w-full text-xs rounded-xl border-2 border-slate-200 px-3 py-2 focus:outline-none font-semibold"
                    >
                      <option value="1">Quarter 1 (Q1)</option>
                      <option value="2">Quarter 2 (Q2)</option>
                      <option value="3">Quarter 3 (Q3)</option>
                      <option value="4">Quarter 4 (Q4)</option>
                    </select>
                  </div>
                </div>

                {/* Rating blocks */}
                <div className="p-3 bg-slate-50 rounded-xl space-y-3.5 border border-slate-100">
                  <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Performance Star Ratings</h4>
                  
                  {/* Rating 1: Punctuality */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block text-[11px] leading-tight">Punctuality & Presence</span>
                      <span className="text-[9px] text-slate-400 font-mono">Late logs and shift responsiveness</span>
                    </div>
                    <div className="flex gap-1 animate-none">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setPerfPunctuality(s)}
                          className="cursor-pointer transition hover:scale-110 active:scale-95 text-slate-400 focus:outline-none"
                        >
                          <Star className={`w-4 h-4 ${s <= perfPunctuality ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rating 2: Productivity */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block text-[11px] leading-tight">Productivity & Efficiency</span>
                      <span className="text-[9px] text-slate-400 font-mono">Hourly output & tasks completed</span>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setPerfProductivity(s)}
                          className="cursor-pointer transition hover:scale-110 active:scale-95 text-slate-400 focus:outline-none"
                        >
                          <Star className={`w-4 h-4 ${s <= perfProductivity ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rating 3: Compliance */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block text-[11px] leading-tight">Compliance & Safety</span>
                      <span className="text-[9px] text-slate-400 font-mono">Geofence compliance & terms fulfillment</span>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setPerfCompliance(s)}
                          className="cursor-pointer transition hover:scale-110 active:scale-95 text-slate-400 focus:outline-none"
                        >
                          <Star className={`w-4 h-4 ${s <= perfCompliance ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Feedback comment */}
                <div className="space-y-1">
                  <label htmlFor="perf-comments" className="block text-[10px] font-bold text-slate-400 font-mono uppercase">Evaluation Comments</label>
                  <textarea
                    id="perf-comments"
                    rows={4}
                    value={perfComments}
                    onChange={(e) => setPerfComments(e.target.value)}
                    placeholder="Provide professional feedback, KPI achievements, and alignment items..."
                    className="w-full text-xs rounded-xl border-2 border-slate-200 px-3.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white leading-relaxed resize-none font-semibold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase rounded-xl transition cursor-pointer active:scale-97 shadow-xs hover:shadow-indigo-100 flex items-center justify-center gap-1.5 font-sans"
                >
                  <Award className="w-4 h-4 text-indigo-300" />
                  Publish & Share Report
                </button>
              </form>
            </div>

            {/* Right column: historical shared logs list */}
            <div className="lg:col-span-7 bento-card p-5 space-y-4 font-sans bg-white border border-slate-200 shadow-sm">
              <div>
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-tight flex items-center gap-2">
                  <History className="w-5 h-5 text-teal-600" />
                  Previously Shared Performance audits
                </h3>
                <p className="text-[11px] text-slate-400 font-mono font-medium">History of shared ratings across corporate cycles</p>
              </div>

              {quarterlyPerformances.length === 0 ? (
                <div className="text-center py-16 text-slate-400 border border-dashed rounded-2xl">
                  <ShieldAlert className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-bold font-sans">No audits published yet</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Define metrics and click 'Publish & Share' to populate employee feedback logs.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
                  {quarterlyPerformances.map((perf) => (
                    <div key={perf.id} className="p-3 border rounded-2xl text-xs space-y-2.5 bg-slate-50/50 hover:bg-slate-50 transition shadow-xs">
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 font-mono uppercase leading-none">
                        <span className="text-slate-800 font-extrabold text-xs">{perf.employeeName} ({perf.employeeId})</span>
                        <span className="text-indigo-600 block bg-indigo-50 px-2 py-1 rounded-md text-[9px] border border-indigo-100 font-black">Q{perf.quarter} {perf.year} • Evaluation</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 py-2 text-center bg-white border rounded-xl shadow-xs">
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase font-mono block">Punctuality</span>
                          <span className="text-[11px] font-black text-amber-500 font-mono">{"★".repeat(perf.punctuality)}{"☆".repeat(5-perf.punctuality)}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase font-mono block">Productivity</span>
                          <span className="text-[11px] font-black text-amber-500 font-mono">{"★".repeat(perf.productivity)}{"☆".repeat(5-perf.productivity)}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase font-mono block">Compliance</span>
                          <span className="text-[11px] font-black text-amber-500 font-mono">{"★".repeat(perf.compliance)}{"☆".repeat(5-perf.compliance)}</span>
                        </div>
                      </div>

                      {perf.comments && (
                        <div className="p-2.5 bg-white border rounded-xl text-slate-600 font-medium italic text-[11px] leading-relaxed">
                          "{perf.comments}"
                        </div>
                      )}

                      <div className="text-[9px] font-mono text-slate-400 flex justify-between items-center bg-slate-100 p-1.5 rounded-lg">
                        <span>Shared Date & Time:</span>
                        <span>{new Date(perf.sharedAt).toUTCString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* VIEW 6: GOOGLE DRIVE BACKUPS & ARCHIVES */}
        {activeTab === 'drive' && (
          <motion.div
            key="drive_tab"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Cloud Backup Control Center */}
              <div className="lg:col-span-5 bento-card p-5 space-y-4 font-sans bg-white border border-slate-200 shadow-sm h-fit">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl">
                    <Cloud className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm uppercase tracking-tight">
                      Google Drive Backup Vault
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">Archive offsite payroll spreadsheets and system snapshots securely</p>
                  </div>
                </div>

                {/* Cloud Status Panel */}
                <div className="p-4 rounded-2xl border bg-slate-50/50 space-y-3">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest font-mono block">Connection Status</span>
                  
                  {driveLinked ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span className="text-xs font-bold text-slate-800">Linked to Authorized Google Directory</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
                        Ready to sync interactive sheets. Backups will convert automatically to editable Google Sheets in your drive folder.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                        <span className="text-xs font-bold text-slate-600">Offsite Connection Deferred</span>
                      </div>
                      <p className="text-[10px] text-slate-505 leading-relaxed font-semibold">
                        Link your corporate Google Account with Drive permissions to push payroll files directly to cloud storage.
                      </p>
                      
                      <button
                        type="button"
                        onClick={handleManualLinkDrive}
                        className="py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs uppercase shadow-sm rounded-xl transition cursor-pointer active:scale-97 flex items-center justify-center gap-2"
                      >
                        <HardDrive className="w-4 h-4 text-sky-200" />
                        Link Google Drive Account
                      </button>
                    </div>
                  )}
                </div>

                {driveLinked && (
                  <div className="space-y-4">
                    <div className="p-3 bg-slate-50 border rounded-2xl space-y-2 text-xs">
                      <span className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest font-mono">Back up Current Cycle</span>
                      <p className="text-slate-500 leading-relaxed text-[11px] font-medium font-sans">
                        Convert payroll calculations for <strong className="text-slate-705">{selectedMonth}/{selectedYear}</strong> into an offline spreadsheet and upload to Drive now.
                      </p>
                    </div>

                    {backupStatus && (
                      <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-3.5 rounded-xl text-xs font-bold font-sans flex items-center gap-2">
                        <CloudUpload className="w-4 h-4 animate-bounce text-emerald-600 animate-none shrink-0" />
                        <span>{backupStatus}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={driveLoading}
                      onClick={handleBackupToDrive}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase rounded-xl transition cursor-pointer active:scale-97 hover:shadow-lg hover:shadow-indigo-100 flex items-center justify-center gap-2 font-sans"
                    >
                      <CloudUpload className="w-4 h-4" />
                      Back up Payroll Sheet
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Google Drive Backup List of Spreadsheet files */}
              <div className="lg:col-span-7 bento-card p-5 space-y-4 font-sans bg-white border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm uppercase tracking-tight flex items-center gap-2">
                      <History className="w-5 h-5 text-teal-600" />
                      Saved Cloud Backups
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">Active snapshots stored in your Google Workspace directory</p>
                  </div>

                  {driveLinked && (
                    <button
                      type="button"
                      onClick={fetchDriveFiles}
                      disabled={driveLoading}
                      className="p-2 border rounded-xl hover:bg-slate-50 transition cursor-pointer text-slate-500 active:scale-95 duration-100"
                      title="Refresh File Index"
                    >
                      <RefreshCw className={`w-4.5 h-4.5 text-slate-500 ${driveLoading ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                </div>

                {driveError && (
                  <div className="bg-rose-50 text-rose-800 p-3.5 rounded-xl border border-rose-200 text-xs font-semibold">
                    ✕ Error: {driveError}
                  </div>
                )}

                {!driveLinked ? (
                  <div className="text-center py-16 text-slate-400 border border-dashed rounded-2xl bg-slate-50/20">
                    <HardDrive className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="text-xs font-bold font-sans">Corporate Vault Locked</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Connect your Google Account to list and manage offsite payroll saves.</p>
                  </div>
                ) : driveLoading && driveFiles.length === 0 ? (
                  <div className="text-center py-16 text-slate-400">
                    <RefreshCw className="w-8 h-8 mx-auto text-sky-500 animate-spin mb-3" />
                    <p className="text-xs font-bold">Querying Google Workspace Index...</p>
                  </div>
                ) : driveFiles.length === 0 ? (
                  <div className="text-center py-16 text-slate-400 border border-dashed rounded-2xl bg-slate-50/20">
                    <CloudDownload className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="text-xs font-bold font-sans">No Backups Registered</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Click 'Back up Payroll Sheet' to create your first cloud snapshot.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                    {driveFiles.map((file) => (
                      <div key={file.id} className="p-3 border rounded-2xl text-xs space-y-2.5 bg-slate-50/40 hover:bg-slate-50 transition flex items-center justify-between shadow-xs border-slate-100">
                        <div className="space-y-0.5">
                          <span className="text-slate-800 font-extrabold text-xs block leading-tight">{file.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono block">
                            Last Revised: {new Date(file.modifiedTime).toLocaleString()} | ID: {file.id.slice(0, 8)}...
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-indigo-600 hover:text-indigo-800 font-bold text-[10px] uppercase border rounded-xl shadow-xs shrink-0 flex items-center gap-1 cursor-pointer duration-100 active:scale-95 text-center min-w-[100px] justify-center"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Open In Drive
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteBackup(file.id)}
                            className="p-1 px-2.5 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-405 hover:text-rose-600 rounded-xl transition duration-100 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                            title="Delete Snapshot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* MODAL 1: ADD EMPLOYEE FORM */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[85vh] sm:max-h-[90vh]"
          >
            <div className="px-6 py-4.5 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-slate-900 text-sm">Add New Employee Register Record</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitAddEmployee} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Employee ID (Created by Admin)</label>
                  <input
                    type="text"
                    required
                    value={newEmpId}
                    onChange={(e) => setNewEmpId(e.target.value)}
                    placeholder="e.g. EMP-101"
                    className="w-full text-xs font-mono rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50 font-bold"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newEmpName}
                    onChange={(e) => setNewEmpName(e.target.value)}
                    placeholder="e.g. Elena Rostova"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Corporate Email Address</label>
                  <input
                    type="email"
                    required
                    value={newEmpEmail}
                    onChange={(e) => setNewEmpEmail(e.target.value)}
                    placeholder="e.g. e.rostova@cyberdyne.co"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Corporate Role/Title</label>
                  <input
                    type="text"
                    required
                    value={newEmpRole}
                    onChange={(e) => setNewEmpRole(e.target.value)}
                    placeholder="e.g. Lead Analyst"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kiosk PIN (4 digits)</label>
                  <input
                    type="text"
                    required
                    pattern="[0-9]{4}"
                    maxLength={4}
                    value={newEmpPin}
                    onChange={(e) => setNewEmpPin(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="e.g. 5040"
                    className="w-full text-xs font-mono tracking-widest rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 text-center"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Hourly Base Pay ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newEmpHourlyRate}
                    onChange={(e) => setNewEmpHourlyRate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Base Salary ({currency})</label>
                  <input
                    type="number"
                    required
                    value={newEmpBaseSalary}
                    onChange={(e) => setNewEmpBaseSalary(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Annual Leave Allowance (Days)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newEmpAnnualLeave}
                    onChange={(e) => setNewEmpAnnualLeave(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sick Leave Allowance (Days)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newEmpSickLeave}
                    onChange={(e) => setNewEmpSickLeave(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Reporting Manager</label>
                  <select
                    value={newEmpManagerId}
                    onChange={(e) => setNewEmpManagerId(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-sans"
                  >
                    <option value="">No Manager Assigned (Reports Directly to Admin)</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role || 'Staff'}) — ID: {emp.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 pt-2 flex items-center gap-4">
                  <span className="text-xs font-semibold text-slate-600">Avatar Representation:</span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={newEmpGender === 'M'}
                      onChange={() => setNewEmpGender('M')}
                      className="text-brand-600"
                    />
                    Male Vector
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={newEmpGender === 'F'}
                      onChange={() => setNewEmpGender('F')}
                      className="text-brand-600"
                    />
                    Female Vector
                  </label>
                </div>

                <div className="col-span-2 pt-2 flex items-center gap-4">
                  <span className="text-xs font-semibold text-slate-600">Portal Account Features:</span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={newEmpAccountRole === 'employee'}
                      onChange={() => setNewEmpAccountRole('employee')}
                      className="text-brand-600"
                    />
                    Employee Panel
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={newEmpAccountRole === 'admin'}
                      onChange={() => setNewEmpAccountRole('admin')}
                      className="text-brand-600"
                    />
                    Administration Panel
                  </label>
                </div>

                {/* Contract Upload Area */}
                <div className="col-span-2 border-2 border-dashed border-slate-200 hover:border-brand-500/50 rounded-xl p-3.5 bg-slate-50/50 transition duration-100 text-center">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block font-mono mb-2">Employment Agreement Document</span>
                  <input
                    id="add-emp-contract-upload"
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.png"
                    onChange={handleNewEmpContractPick}
                    className="hidden"
                  />
                  <label
                    htmlFor="add-emp-contract-upload"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold rounded-lg shadow-sm cursor-pointer select-none transition"
                  >
                    <span>📁 Upload Signed Contract File</span>
                  </label>
                  {newEmpContractFile ? (
                    <p className="text-[10px] font-mono text-emerald-600 font-bold mt-1.5">
                      ✓ Attached: {newEmpContractFile.name} ({(newEmpContractFile.size / 1024).toFixed(1)} KB)
                    </p>
                  ) : (
                    <p className="text-[9px] text-slate-400 mt-1.5">PDF, Word, or image receipts (Optional. Fallback standard agreement is auto-assigned)</p>
                  )}
                </div>

                {/* Login Account Note Card */}
                <div className="col-span-2 bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 text-[11px] text-indigo-950 font-medium">
                  💡 <strong>Full Portal Account Provisioned:</strong> Instantly reserves a custom login account with username matching their corporate email address and password initialized to their selected Kiosk PIN. Employees can change their passwords upon sign-in.
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL 2: UPLOAD CONTRACT FILE DETAILS */}
      {uploadContractForEmpId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[85vh] sm:max-h-[90vh]"
          >
            <div className="px-6 py-4.5 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-slate-900 text-sm">Upload & Renew Signed Agreement</h3>
              <button
                onClick={() => {
                  setUploadContractForEmpId(null);
                  setUploadedFile(null);
                  setContractError(null);
                }}
                className="text-slate-400 hover:text-slate-700 text-base font-semibold font-sans"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              
              {/* Drag and drop contract file upload */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">Attach PDF/Doc Contract</label>
                <div className="relative border-2 border-dashed border-slate-200 hover:border-brand-500 rounded-xl p-5 bg-slate-50 hover:bg-brand-50/10 transition flex flex-col items-center justify-center text-center">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,image/*"
                    onChange={handleContractFilePick}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload className="w-8 h-8 text-slate-400 mb-1" />
                  <span className="text-xs font-semibold text-slate-700">Choose contract document/file</span>
                  <span className="text-[10px] text-slate-400 mt-1">Accepts PDF, Word, or JPG scan limits. Saved dynamically.</span>
                </div>
              </div>

              {uploadedFile && (
                <div className="bg-emerald-50 border border-emerald-155 rounded-xl p-3 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold text-slate-805 block truncate">{uploadedFile.name}</span>
                    <span className="text-[10px] text-slate-405 block">Size: {(uploadedFile.size / 1024).toFixed(1)} KB</span>
                  </div>
                </div>
              )}

              {/* Adjust hourly terms overlay */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <div className="col-span-2 text-xs font-bold text-slate-400 uppercase tracking-widest">Adjust pay & leave factors</div>
                
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Agreement Hourly ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={customHourlyRate}
                    onChange={(e) => setCustomHourlyRate(e.target.value)}
                    placeholder="e.g. 35.00"
                    className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Agreement Monthly ({currency})</label>
                  <input
                    type="number"
                    value={customBaseSalary}
                    onChange={(e) => setCustomBaseSalary(e.target.value)}
                    placeholder="e.g. 5600"
                    className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Annual Leave Days Limit</label>
                  <input
                    type="number"
                    min={0}
                    value={customAnnualLeave}
                    onChange={(e) => setCustomAnnualLeave(e.target.value)}
                    placeholder="e.g. 21"
                    className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-805 focus:outline-none font-mono"
                  />
                </div>

                 <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Sick Leave Days Limit</label>
                  <input
                    type="number"
                    min={0}
                    value={customSickLeave}
                    onChange={(e) => setCustomSickLeave(e.target.value)}
                    placeholder="e.g. 14"
                    className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-805 focus:outline-none font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Assigned Reporting Manager</label>
                  <select
                    value={customManagerId}
                    onChange={(e) => setCustomManagerId(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 text-slate-805 bg-white focus:outline-none font-sans"
                  >
                    <option value="">No Manager Assigned (Reports Directly to Admin)</option>
                    {employees.filter(e => e.id !== uploadContractForEmpId).map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role || 'Staff'}) — ID: {emp.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {contractError && (
                <div className="text-xs text-rose-700 bg-rose-50 p-2 border border-rose-100 rounded">
                  {contractError}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setUploadContractForEmpId(null);
                    setUploadedFile(null);
                    setContractError(null);
                  }}
                  className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitContractSave}
                  className="flex-1 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl"
                >
                  Save Contract
                </button>
              </div>

            </div>
          </motion.div>
        </div>
      )}

      {/* MODAL 3: COUNTRY TAX RULES CONFIGURATION */}
      {showTaxesModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden border border-slate-200 flex flex-col max-h-[85vh] sm:max-h-[90vh]"
          >
            <div className="px-6 py-4.5 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
               <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono">⚙️ Custom Country Taxes</h3>
               <button
                 onClick={() => setShowTaxesModal(false)}
                 className="text-slate-400 hover:text-slate-700 font-extrabold"
               >
                 ✕
               </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Active Workplace Taxes</label>
                {taxes.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No custom country taxes configured (0% tax rate).</p>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {taxes.map(tax => (
                      <div key={tax.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100/50 transition duration-75 text-xs">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={tax.isActive}
                            onChange={() => {
                              setTaxes(prev => prev.map(t => t.id === tax.id ? { ...t, isActive: !t.isActive } : t));
                            }}
                            className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                          />
                          <span className="font-bold text-slate-805">{tax.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-black text-indigo-700 bg-white border px-1.5 py-0.5 rounded-lg">{tax.rate}%</span>
                          <button
                            type="button"
                            onClick={() => {
                              setTaxes(prev => prev.filter(t => t.id !== tax.id));
                            }}
                            className="text-slate-400 hover:text-rose-600 font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Tax Rule Panel */}
              <div className="p-3.5 bg-indigo-50/40 rounded-xl border border-indigo-100/60 space-y-3">
                <h4 className="text-[10px] font-extrabold text-indigo-805 uppercase tracking-widest font-mono">Define Tax Regulation</h4>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <input
                      type="text"
                      placeholder="e.g. Income Tax"
                      value={newTaxName}
                      onChange={(e) => setNewTaxName(e.target.value)}
                      className="w-full text-xs rounded-lg border border-slate-205 px-2.5 py-1.5 focus:outline-none"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="%"
                      value={newTaxRate}
                      onChange={(e) => setNewTaxRate(e.target.value)}
                      className="w-full text-xs rounded-lg border border-slate-205 px-2.5 py-1.5 font-mono focus:outline-none text-center"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newTaxName || !newTaxRate) return;
                    const r = parseFloat(newTaxRate);
                    if (isNaN(r) || r < 0) return;
                    setTaxes(prev => [
                      ...prev,
                      { id: `tax-${Math.floor(Math.random() * 10000)}`, name: newTaxName.trim(), rate: r, isActive: true }
                    ]);
                    setNewTaxName('');
                    setNewTaxRate('');
                  }}
                  className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase rounded-lg transition"
                >
                  Create Custom Tax Rule
                </button>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowTaxesModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl"
              >
                Apply Regulation
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Dynamic Image Maximize/Download Modal for Admin */}
      <AnimatePresence>
        {maximizedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
            onClick={() => setMaximizedPhoto(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 350 }}
              className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-2xl max-w-lg w-full flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <span className="font-extrabold text-slate-800 text-xs tracking-tight uppercase font-mono truncate max-w-[280px]">
                  {maximizedPhoto.title}
                </span>
                <button
                  type="button"
                  onClick={() => setMaximizedPhoto(null)}
                  className="p-1.5 hover:bg-slate-200 text-slate-500 hover:text-slate-900 rounded-lg text-xs font-bold transition"
                >
                  ✕
                </button>
              </div>

              {/* Modal Main image body */}
              <div className="bg-slate-950 max-h-[60vh] flex items-center justify-center overflow-hidden p-2">
                <img
                  src={maximizedPhoto.url}
                  alt={maximizedPhoto.title}
                  className="max-h-[58vh] max-w-full object-contain shadow-md rounded"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Modal footer with Action triggers */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = maximizedPhoto.url;
                    const safeName = maximizedPhoto.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                    link.download = `${safeName}_proof.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl shadow-xs transition duration-150 inline-flex items-center gap-1.5 cursor-pointer selection:bg-transparent select-none active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  Download Image
                </button>
                <button
                  type="button"
                  onClick={() => setMaximizedPhoto(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs uppercase tracking-wide rounded-xl transition cursor-pointer selection:bg-transparent select-none"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
