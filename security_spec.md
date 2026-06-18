# Security Specification for Alkan Tanzania Attendance & Payroll Tracker

## 1. Data Invariants
- **Employee Identity**: Only authenticated administrators can add, update, or delete records in the `/employees/` collection. An employee can read their own profile, but cannot change their credentials/contracts directly (this must go through administrators).
- **Attendance Records Integrity**: Employees can create attendance records (clock-in) and update their specific record (clock-out). They can only write records where `employeeId` matches their owned `employeeId` and verify their authentication against the write.
- **Quarterly Performance Reviews**: Quarterly performance feedback can ONLY be written/shared by authenticated administrators. Anyone can read their own performance, but cannot edit or tamper with metrics.
- **Accounts**: Local account credential maps are managed by admins, or can be read by a user requesting their own account matching their login username.

## 2. Dirty Dozen payloads (Vulnerabilities and Security Gates)
1. **Malicious Actor creating Employee Record**: Unauthenticated client attempting to create a fake admin employee or update an allowance. (Denied by standard rule-based admin checks)
2. **Identity Spoofing in Clock-in**: User attempts to create an attendance record for another employee (`employeeId: "EMP-999"` instead of their own).
3. **Ghost Field / Shadow Update**: User tries to update their own clock record and adds a hidden field, such as `isLeave: true` or `leaveStatus: "Approved"`.
4. **Altering Status after Terminal State**: User tries to change their leave status from `Rejected` to `Approved` themselves.
5. **Admin Role Self-Assignment**: Creating a custom profile and setting roles to "admin".
6. **Denial of Wallet Long ID Attack**: Attempting to create an employee with an ID of 1MB in length to exhaust resources.
7. **PII Blanket Read Leak**: Attempting to read information of other employees globally without being an admin.
8. **Tamper with Performance Stars**: User trying to write a custom performance evaluation with 5 stars for themself.
9. **Fake Verification email**: Authenticating with an unverified email claiming to be an admin.
10. **Resource ID Poisoning**: Trying to create an ID containing special system characters (e.g. `../` or `%20`).
11. **Anomalous Clock Timestamps**: Supplying client-side future dates for clock-in to falsify hours.
12. **Relational Sync Break**: Deleting an employee while keeping active attendance logs or vice versa by a non-admin.

## 3. Firestore Rules draft
```javascript
// Rules written to /firestore.rules
```
