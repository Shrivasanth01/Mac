# MM Education Suite — Stage G Role & Permission Test Report
**Document ID:** MMES-DOC-STAGE-G-RBAC-02  
**Product:** MM Education Suite (MMES)  
**Date:** November 17, 2026  
**Status:** Certified & Production-Ready  

---

## 1. Executive Summary

This report documents the security audit of authentication and role-based access control (RBAC). Both the frontend route guards and backend authorization policies were independently verified across synthetic accounts representing all supported roles.

---

## 2. Test Accounts & Synthetic Profiles

| Role | Username / Login Email | User ID | Granted Role Slugs | Default Workspace | Default Route |
|---|---|---|---|---|---|
| **Super Admin** | `admin` (`admin@school.edu.in`) | 1 | `['super_admin', 'school_admin']` | `admin` | `/admin` |
| **Principal** | `principal` (`principal@school.edu.in`) | 2 | `['principal']` | `principal` | `/principal` |
| **Teacher** | `teacher` (`teacher@school.edu.in`) | 3 | `['teacher', 'class_teacher']` | `educator` | `/educator` |
| **Accountant** | `accountant` (`accountant@school.edu.in`) | 4 | `['accountant']` | `finance` | `/finance` |
| **Parent** | `parent` (`parent@school.edu.in`) | 9 | `['parent']` | `guardian` | `/guardian` |
| **Student** | `student` (`student@school.edu.in`) | 10 | `['student']` | `student` | `/student` |

---

## 3. Independent Backend Authorization Verification

To ensure that security does not rely solely on hiding UI elements, endpoints were directly probed using HTTP requests signed with non-admin bearer tokens:

| Protected Endpoint | Tested Roles | HTTP Status Returned | Enforcement Result |
|---|---|---|---|
| `GET /api/v1/users` | Student, Parent, Teacher | **403 Forbidden** | **PASSED** — Direct API access strictly rejected by backend RBAC. |
| `GET /api/v1/audit/logs` | Student, Parent, Teacher | **403 Forbidden** | **PASSED** — Audit trails restricted strictly to administrators. |
| `POST /api/v1/admissions` | Student, Parent | **403 Forbidden** | **PASSED** — Admission creation restricted to authorized admission staff. |
| `POST /api/v1/payments` | Student, Parent | **403 Forbidden** | **PASSED** — Counter fee payment creation blocked for non-finance users. |
| `GET /api/v1/portal/parent/children` | Student | **403 Forbidden** | **PASSED** — Student accounts cannot query guardian child registers. |

---

## 4. Frontend Route & Navigation Isolation Verification

| User Role | Direct URL Attempt | Enforced Frontend Action | Verification |
|---|---|---|---|
| **Student** | Direct browser entry: `/admin/users` | Redirected to `/student` | **PASSED** — Route guard blocked access. |
| **Student** | Direct browser entry: `/finance` | Redirected to `/student` | **PASSED** — Route guard blocked access. |
| **Parent** | Direct browser entry: `/admin` | Redirected to `/guardian` | **PASSED** — Route guard blocked access. |
| **Teacher** | Direct browser entry: `/admin/audit` | Redirected to `/educator` | **PASSED** — Route guard blocked access. |
| **Accountant** | Direct browser entry: `/admin/users` | Redirected to `/finance` | **PASSED** — Route guard blocked access. |
| **Admin** | Direct browser entry: `/finance` | Allowed (`admin` oversight) | **PASSED** — Active workspace switched dynamically to `finance`. |

---

## 5. Session Lifecycle & Token Handling

1. **Login & Session Storage**: Successful `POST /api/v1/auth/login` returns a signed JWT access token, stored securely in browser `localStorage`.
2. **Session Persistence**: On page reload or direct link navigation, `refreshUser()` calls `GET /api/v1/auth/me` to rebuild the session profile and restore the appropriate workspace.
3. **Session Expiry**: An expired or invalid JWT triggers a 401 response from the backend. The HTTP client intercepts this, clears the stored token, dispatches `mmes:unauthorized`, and redirects the user to `/login`.
4. **Logout Execution**: The `logout()` action immediately clears local storage and directs the user to `/login`, terminating the browser session.

---

## 6. Audit Verdict

Role isolation is enforced both on the backend (FastAPI HTTP 403 Forbidden) and on the frontend (Next.js layout redirects and workspace filtering). No privilege escalation was possible.

