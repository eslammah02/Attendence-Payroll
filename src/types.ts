/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LocationDescriptor {
  latitude: number;
  longitude: number;
  label: string;
  accuracy?: number;
}

export interface ContractDocument {
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  dataUrl?: string; // base64 representation for persistence
  terms: {
    baseSalary: number;
    hourlyRate: number;
    overtimeRate: number;
    weeklyTargetHours: number;
    signedDate: string;
  };
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  pin: string;
  status: 'In' | 'Out';
  avatar?: string; // base64/dataUrl
  joinedDate: string;
  contract?: ContractDocument;
  annualLeaveAllowance?: number;
  sickLeaveAllowance?: number;
  managerId?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  clockInTime: string; // ISO string
  clockOutTime: string | null; // ISO string or null if currently clocked in
  clockInLocation: LocationDescriptor;
  clockOutLocation: LocationDescriptor | null;
  clockInPhoto: string | null; // base64 image
  clockOutPhoto: string | null; // base64 image
  notes?: string;
  isLeave?: boolean;
  leaveType?: 'Annual' | 'Sick';
  leaveStatus?: 'Pending' | 'Approved' | 'Rejected';
}

export interface QuarterlyPerformance {
  id: string;
  employeeId: string;
  employeeName: string;
  year: number;
  quarter: number; // 1 | 2 | 3 | 4
  punctuality: number; // 1 to 5 stars
  productivity: number; // 1 to 5 stars
  compliance: number; // 1 to 5 stars
  comments: string;
  sharedAt: string; // ISO string
}

export interface MonthPayrollRow {
  employeeId: string;
  employeeName: string;
  role: string;
  hourlyRate: number;
  totalHours: number;
  overtimeHours: number;
  basePay: number;
  overtimePay: number;
  grossSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
}

export interface UserAccount {
  id?: string;
  username: string;
  passwordHash: string;
  role: 'admin' | 'employee';
  employeeId?: string; // links to corresponding Employee if role is 'employee'
  name: string;
  googleEmail?: string;
}

