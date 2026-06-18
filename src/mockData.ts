/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, AttendanceRecord } from './types';

// Let's create reusable vector-based SVG avatars so they render gracefully without depending on external domains.
export const AVATAR_MALE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%23E0E7FF"/><circle cx="50" cy="40" r="20" fill="%234338CA"/><path d="M20,80 C20,60 30,60 50,60 C70,60 80,60 80,80" fill="%234338CA" stroke="%234338CA" stroke-width="4"/></svg>`;
export const AVATAR_FEMALE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%23FEE2E2"/><circle cx="50" cy="40" r="18" fill="%23B91C1C"/><path d="M18,80 C18,62 30,55 50,55 C70,55 82,62 82,80" fill="%23B91C1C" stroke="%23B91C1C" stroke-width="4"/></svg>`;
export const DATA_PHOTO_WAREHOUSE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" fill="%23374151"/><text x="100" y="80" fill="%239CA3AF" font-family="monospace" font-size="12" text-anchor="middle">SNAP: SITE_A_ENTRANCE</text><line x1="10" y1="10" x2="30" y2="10" stroke="%2310B981" stroke-width="2"/><line x1="10" y1="10" x2="10" y2="30" stroke="%2310B981" stroke-width="2"/><circle cx="100" cy="70" r="3" fill="%2310B981"/><rect x="20" y="20" width="160" height="110" fill="none" stroke="%234B5563" stroke-width="1" stroke-dasharray="4"/></svg>`;
export const DATA_PHOTO_OFFICE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" fill="%231F2937"/><text x="100" y="80" fill="%239CA3AF" font-family="monospace" font-size="12" text-anchor="middle">SNAP: OFF_ROOM_3</text><line x1="10" y1="10" x2="30" y2="10" stroke="%2310B981" stroke-width="2"/><line x1="10" y1="10" x2="10" y2="30" stroke="%2310B981" stroke-width="2"/><circle cx="100" cy="70" r="3" fill="%2310B981"/><rect x="20" y="20" width="160" height="110" fill="none" stroke="%234B5563" stroke-width="1" stroke-dasharray="4"/></svg>`;

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'EMP-148',
    name: 'Sarah Connor',
    email: 's.connor@cyberdyne.co',
    role: 'Operations Director',
    pin: '1482',
    status: 'Out',
    avatar: AVATAR_FEMALE,
    joinedDate: '2025-01-10',
    contract: {
      name: 'connor_director_contract_2025.pdf',
      size: 142000,
      type: 'application/pdf',
      uploadedAt: '2025-01-10T09:15:00Z',
      terms: {
        baseSalary: 6200,
        hourlyRate: 38.75,
        overtimeRate: 58.12,
        weeklyTargetHours: 40,
        signedDate: '2025-01-10'
      }
    }
  },
  {
    id: 'EMP-209',
    name: 'Marcus Wright',
    email: 'm.wright@cyberdyne.co',
    role: 'Logistics Supervisor',
    pin: '2091',
    status: 'Out',
    avatar: AVATAR_MALE,
    joinedDate: '2025-02-15',
    contract: {
      name: 'wright_supervisor_contract_signed.pdf',
      size: 185000,
      type: 'application/pdf',
      uploadedAt: '2025-02-15T11:30:00Z',
      terms: {
        baseSalary: 4800,
        hourlyRate: 30.00,
        overtimeRate: 45.00,
        weeklyTargetHours: 40,
        signedDate: '2025-02-15'
      }
    }
  },
  {
    id: 'EMP-800',
    name: 'Elena Rostova',
    email: 'e.rostova@cyberdyne.co',
    role: 'Head QA Specialist',
    pin: '8000',
    status: 'In',
    avatar: AVATAR_FEMALE,
    joinedDate: '2025-03-01',
    contract: {
      name: 'rostova_lead_qa_signed.pdf',
      size: 128000,
      type: 'application/pdf',
      uploadedAt: '2025-03-02T10:00:00Z',
      terms: {
        baseSalary: 5120,
        hourlyRate: 32.00,
        overtimeRate: 48.00,
        weeklyTargetHours: 40,
        signedDate: '2025-03-02'
      }
    }
  }
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  // Sarah Connor logs - May 2026
  {
    id: 'ATT-101',
    employeeId: 'EMP-148',
    employeeName: 'Sarah Connor',
    clockInTime: '2026-05-18T08:00:00Z',
    clockOutTime: '2026-05-18T17:00:00Z', // 9 hours total (1 hour unpaid lunch or 1 hour overtime)
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5085, longitude: -0.1250, label: 'London Head Office (West Gate)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE,
    notes: 'Arrived early for board coordination review'
  },
  {
    id: 'ATT-102',
    employeeId: 'EMP-148',
    employeeName: 'Sarah Connor',
    clockInTime: '2026-05-19T08:15:00Z',
    clockOutTime: '2026-05-19T16:45:00Z', // 8.5 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE,
  },
  {
    id: 'ATT-103',
    employeeId: 'EMP-148',
    employeeName: 'Sarah Connor',
    clockInTime: '2026-05-20T08:00:00Z',
    clockOutTime: '2026-05-20T18:00:00Z', // 10 hours (2 hours overtime)
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_WAREHOUSE,
    notes: 'Inspected warehouse logistics flows'
  },
  {
    id: 'ATT-104',
    employeeId: 'EMP-148',
    employeeName: 'Sarah Connor',
    clockInTime: '2026-05-21T08:30:00Z',
    clockOutTime: '2026-05-21T17:00:00Z', // 8.5 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE
  },
  {
    id: 'ATT-105',
    employeeId: 'EMP-148',
    employeeName: 'Sarah Connor',
    clockInTime: '2026-05-22T08:00:00Z',
    clockOutTime: '2026-05-22T16:00:00Z', // 8 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE,
    notes: 'Completed weekly sprint summary'
  },

  // Marcus Wright logs - May 2026
  {
    id: 'ATT-201',
    employeeId: 'EMP-209',
    employeeName: 'Marcus Wright',
    clockInTime: '2026-05-18T07:45:00Z',
    clockOutTime: '2026-05-18T17:15:00Z', // 9.5 hours
    clockInLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockOutLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockInPhoto: DATA_PHOTO_WAREHOUSE,
    clockOutPhoto: DATA_PHOTO_WAREHOUSE,
    notes: 'Morning cargo manifest validation'
  },
  {
    id: 'ATT-202',
    employeeId: 'EMP-209',
    employeeName: 'Marcus Wright',
    clockInTime: '2026-05-19T07:50:00Z',
    clockOutTime: '2026-05-19T18:20:00Z', // 10.5 hours (2.5 hours overtime)
    clockInLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockOutLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockInPhoto: DATA_PHOTO_WAREHOUSE,
    clockOutPhoto: DATA_PHOTO_WAREHOUSE,
    notes: 'Late delivery dispatch coordination'
  },
  {
    id: 'ATT-203',
    employeeId: 'EMP-209',
    employeeName: 'Marcus Wright',
    clockInTime: '2026-05-20T08:00:00Z',
    clockOutTime: '2026-05-20T16:00:00Z', // 8 hours
    clockInLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockOutLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockInPhoto: DATA_PHOTO_WAREHOUSE,
    clockOutPhoto: DATA_PHOTO_WAREHOUSE
  },
  {
    id: 'ATT-204',
    employeeId: 'EMP-209',
    employeeName: 'Marcus Wright',
    clockInTime: '2026-05-21T07:30:00Z',
    clockOutTime: '2026-05-21T18:00:00Z', // 10.5 hours (2.5 hours overtime)
    clockInLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockOutLocation: { latitude: 51.5060, longitude: -0.1300, label: 'Fulfilment Node B' },
    clockInPhoto: DATA_PHOTO_WAREHOUSE,
    clockOutPhoto: DATA_PHOTO_WAREHOUSE,
    notes: 'Transferred high priority shipments personally'
  },
  {
    id: 'ATT-205',
    employeeId: 'EMP-209',
    employeeName: 'Marcus Wright',
    clockInTime: '2026-05-22T08:00:00Z',
    clockOutTime: '2026-05-22T16:30:00Z', // 8.5 hours
    clockInLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockOutLocation: { latitude: 51.5090, longitude: -0.1200, label: 'Logistics Center A' },
    clockInPhoto: DATA_PHOTO_WAREHOUSE,
    clockOutPhoto: DATA_PHOTO_WAREHOUSE
  },

  // Elena Rostova logs - May 2026
  {
    id: 'ATT-301',
    employeeId: 'EMP-800',
    employeeName: 'Elena Rostova',
    clockInTime: '2026-05-18T09:00:00Z',
    clockOutTime: '2026-05-18T17:00:00Z', // 8 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE
  },
  {
    id: 'ATT-302',
    employeeId: 'EMP-800',
    employeeName: 'Elena Rostova',
    clockInTime: '2026-05-19T09:00:00Z',
    clockOutTime: '2026-05-19T17:00:00Z', // 8 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE
  },
  {
    id: 'ATT-303',
    employeeId: 'EMP-800',
    employeeName: 'Elena Rostova',
    clockInTime: '2026-05-20T08:50:00Z',
    clockOutTime: '2026-05-20T17:20:00Z', // 8.5 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE
  },
  {
    id: 'ATT-304',
    employeeId: 'EMP-800',
    employeeName: 'Elena Rostova',
    clockInTime: '2026-05-21T09:00:00Z',
    clockOutTime: '2026-05-21T17:00:00Z', // 8 hours
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: DATA_PHOTO_OFFICE
  },
  // Elena Rostova is CURRENTLY clocked in for the block today!
  {
    id: 'ATT-305',
    employeeId: 'EMP-800',
    employeeName: 'Elena Rostova',
    clockInTime: '2026-05-24T08:30:00Z', // Still Clocked In!
    clockOutTime: null,
    clockInLocation: { latitude: 51.5074, longitude: -0.1278, label: 'London Head Office (HQ)' },
    clockOutLocation: null,
    clockInPhoto: DATA_PHOTO_OFFICE,
    clockOutPhoto: null,
    notes: 'Running continuous batch regression cycles.'
  }
];

export const GEOLOCATION_PRESETS = [
  { label: 'London HQ (Central)', latitude: 51.5074, longitude: -0.1278 },
  { label: 'Fulfilment Logistics Node B', latitude: 51.5060, longitude: -0.1300 },
  { label: 'Docklands Distribution Depot', latitude: 51.5200, longitude: -0.0200 },
  { label: 'Tech Park Research Annex', latitude: 51.4800, longitude: -0.1800 },
  { label: 'Remote / Work From Home', latitude: 51.5500, longitude: -0.2500 }
];
