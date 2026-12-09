# Security Specification — JS Barbearia

## 1. Data Invariants
1. **PII Isolation**: Client names, phone numbers, and booking notes reside strictly in `/appointments/{appointmentId}` which only authenticated Admins can read (`get`, `list`), update, or delete. Public schedule availability reads `/bookedSlots/{slotId}` which stores zero PII.
2. **Atomic Booking Sync**: Every `/appointments/{appointmentId}` creation must atomically create `/bookedSlots/{appointmentId}` in the same Firestore batch (`existsAfter`), and vice versa.
3. **Referential Integrity**: Creating an appointment requires both `professionalId` and `serviceId` to reference existing documents in `/professionals` and `/services`.
4. **Status Locking on Create**: Public visitors creating an appointment must initialize `status == 'pending'`. Only Admins can transition status to `'confirmed'`, `'completed'`, or `'cancelled'`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on updates with `createdAt` immutable.
6. **Privilege Escalation Prevention**: Only verified bootstrapped owner (`juniorwebcode@gmail.com` with `email_verified == true`) or existing registered admins in `/admins/{uid}` can manage shop settings, catalog items, or read/modify private appointments.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Admin Read on Appointments**: `GET /appointments/apt-1` without auth -> `PERMISSION_DENIED`.
2. **Unauthenticated List on Appointments**: `LIST /appointments` without auth -> `PERMISSION_DENIED`.
3. **Appointment Status Spoofing on Create**: `CREATE /appointments/apt-1` with `{ ..., status: "confirmed" }` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: `CREATE /appointments/apt-1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Orphaned Appointment (Non-existent Professional)**: `CREATE /appointments/apt-1` with `professionalId: "fake-barber"` -> `PERMISSION_DENIED`.
6. **Missing Atomic BookedSlot**: `CREATE /appointments/apt-1` without batched `CREATE /bookedSlots/apt-1` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: `CREATE /appointments/apt-1` with client-forged `createdAt: "2020-01-01"` instead of `request.time` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: `CREATE /appointments/invalid$id!with*badchars` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: `CREATE /appointments/apt-1` with `notes` > 400 chars -> `PERMISSION_DENIED`.
10. **Unauthenticated Shop Config Mutation**: `UPDATE /shopConfig/main` with `defaultTheme: "light"` without admin auth -> `PERMISSION_DENIED`.
11. **Unverified Email Spoof Attack**: Authenticated user with `email: "juniorwebcode@gmail.com"` and `email_verified: false` attempting `LIST /appointments` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempting `CREATE /admins/{uid}` with `role: "admin"` -> `PERMISSION_DENIED`.
