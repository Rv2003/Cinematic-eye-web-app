# Defect Log, Root Cause Analysis & Lifecycle Report (3.8)

**Project:** Cinematic Eye Web Application  
**Author:** Rv2003  
**Repository:** `https://github.com/Rv2003/Cinematic-eye-web-app`  
**Date:** 2026-11-29  

---

## 1. Defect Log from QA Runs

### GitHub Issue Register

All issues below are assigned to and authored by `Rv2003`.

| Defect ID | GitHub Issue |
| :--- | :--- |
| `DEF-PM-01` | [#1](https://github.com/Rv2003/Cinematic-eye-web-app/issues/1) |
| `DEF-PM-02` | [#2](https://github.com/Rv2003/Cinematic-eye-web-app/issues/2) |
| `DEF-PM-03` | [#3](https://github.com/Rv2003/Cinematic-eye-web-app/issues/3) |
| `DEF-PM-04` | [#4](https://github.com/Rv2003/Cinematic-eye-web-app/issues/4) |
| `DEF-PM-05` | [#5](https://github.com/Rv2003/Cinematic-eye-web-app/issues/5) |
| `DEF-PM-06` | [#6](https://github.com/Rv2003/Cinematic-eye-web-app/issues/6) |
| `DEF-SQ-01` | [#7](https://github.com/Rv2003/Cinematic-eye-web-app/issues/7) |
| `DEF-SQ-02` | [#8](https://github.com/Rv2003/Cinematic-eye-web-app/issues/8) |
| `DEF-SQ-03` | [#9](https://github.com/Rv2003/Cinematic-eye-web-app/issues/9) |
| `DEF-SQ-04` | [#10](https://github.com/Rv2003/Cinematic-eye-web-app/issues/10) |
| `DEF-SQ-05` | [#11](https://github.com/Rv2003/Cinematic-eye-web-app/issues/11) |
| `DEF-SQ-06` | [#12](https://github.com/Rv2003/Cinematic-eye-web-app/issues/12) |

### 1.1 Postman API Test Failures (`QA/postman/api-report.xml`)

| Defect ID | Severity | Title | Observed Failure | Source |
| :--- | :--- | :--- | :--- | :--- |
| `DEF-PM-01` | **Critical** | Broken Access Control: Regular user can access all bookings (`GET /api/v1/bookings/all`) | `expected response to have status code 403 but got 200` | `03 - Booking API / Get all bookings - regular user is forbidden` |
| `DEF-PM-02` | **Critical** | Sensitive Data Exposure: `GET /api/v1/users` leaks password hashes | `expected { …(6) } to not have property 'password'` | `02 - Public API and user routes / List users` |
| `DEF-PM-03` | **Medium** | `sign-out` clears `refreshToken` cookie without `HttpOnly` flag | `expected 'refreshtoken=; path=/; expires=thu, 0…' to include 'httponly'` | `01 - Authentication / Sign out - revoke refresh token` |
| `DEF-PM-04` | **High** | Google Sign-In returns HTTP `500` instead of `400`/`401` for invalid credentials | `expected 500 to be one of [ 400, 401 ]` | `01 - Authentication / Google sign-in - invalid credential rejected` |
| `DEF-PM-05` | **Medium** | Untrusted `Origin` still receives `Access-Control-Allow-Origin: http://localhost:5173` | `expected 'http://localhost:5173' to be undefined` | `05 - Authorization checks / Untrusted origin receives no CORS allow-origin header` |
| `DEF-PM-06` | **High** | `DELETE /api/v1/users/:id` does not delete user (stubbed route) | `expected undefined to deeply equal true` | `06 - Admin workflows (requires adminToken) / Delete user - endpoint should remove the selected test user` |

### 1.2 SonarQube Static Analysis Issues (`QA/SonarQube/overview.pdf`, `2.pdf`–`4.pdf`)
*Summary: 43 total open issues (6 Security, 35 Reliability, 11 Maintainability).*

| Defect ID | Severity | Title | Location | Rule / Category |
| :--- | :--- | :--- | :--- | :--- |
| `DEF-SQ-01` | **Medium** | Missing/unsafe content length limit on file upload middleware | `backend/middleware/upload.middleware.js:5` | Security (Express.js / CWE) |
| `DEF-SQ-02` | **Medium** | Insecure pseudorandom number generator (`Math.random()`) | `frontend/src/admin/pages/AdminDashboard.jsx:134`, `frontend/src/webpages/profile.jsx:1249,1330` | Security (Cryptography / CWE) |
| `DEF-SQ-03` | **Low** | Express discloses framework version via `X-Powered-By` header | `backend/app.js:16` | Security (Express.js / CWE) |
| `DEF-SQ-04` | **Low** | Insecure `http://` protocol reference instead of `https://` | `backend/controller/mailer.js:3` | Security (Clear-text protocol) |
| `DEF-SQ-05` | **Medium** | Potential `TypeError`: `newUsers` might be null or undefined | `backend/controller/authgoogle.controller.js:54` | Reliability |
| `DEF-SQ-06` | **Medium** | Unawaited promises (`session.endSession()` / async calls) | `backend/controller/auth.controller.js:37`, `backend/controller/authgoogle.controller.js:64` | Reliability (`async`) |

### 1.3 JMeter & OWASP ZAP Status
- **JMeter (`QA/jmeter/runs/staged-20261123-054005-051/summary.csv`):** All 3 staged load runs passed with **0% error rate** (Stage 1: 50 users / 725 samples; Stage 2: 75 users / 1,093 samples; Stage 3: 100 users / 1,445 samples; P95 $\le$ 276 ms). No JMeter failures to log.
- **OWASP ZAP (`QA/owasp-zap/reports/`):** Baseline scan scripts are configured (`run-zap-baseline.ps1`), but no `zap-report.html` or `zap-report.json` output has been generated in `reports/` yet.

---

## 2. Root Cause Analysis (RCA) for the 2 Most Significant Bugs

### RCA #1: Broken Access Control on `GET /api/v1/bookings/all` (`DEF-PM-01`)
- **Symptom:** A regular authenticated client (`role: "client"`) calling `GET /api/v1/bookings/all` received HTTP `200 OK` with all customers' booking records instead of HTTP `403 Forbidden`.
- **Root Cause:** In `backend/routes/booking.routes.js` (line 11), the route was defined as:
  ```javascript
  bookingRouter.get('/all', authorize, getAll);
  ```
  The `authorize` middleware only validates that the JWT is genuine and attaches `req.user` to the request—it does **not** check whether `req.user.role === 'admin'`. The `isAdmin` middleware (already implemented in `backend/middleware/auth.middleware.js`) was omitted from the `/all` route chain.
- **Impact:** Any registered client could enumerate all customer bookings, exposing PII (full names, emails, phone numbers, event dates, and notes).
- **Resolution:** Import `isAdmin` in `backend/routes/booking.routes.js` and enforce it on the route:
  ```javascript
  bookingRouter.get('/all', authorize, isAdmin, getAll);
  ```

### RCA #2: Sensitive Data Exposure — Password Hashes Leaked by `GET /api/v1/users` (`DEF-PM-02`)
- **Symptom:** Calling `GET /api/v1/users` returns an array of user documents that include the `password` field (bcrypt hashes).
- **Root Cause:**
  1. In `backend/controller/user.controller.js` (line 6), `getUsers()` executes `await User.find()` without a field projection (`.select("-password")`), unlike `getUser()` on line 15 which explicitly calls `.select("-password")`.
  2. In `backend/routes/user.routes.js` (line 7), `userRouter.get('/', getUsers)` has neither `authorize` nor `isAdmin` middleware, making the endpoint publicly accessible.
- **Impact:** Unauthenticated callers can dump all user accounts, emails, roles, and password hashes, enabling offline brute-force attacks.
- **Recommended Resolution:** Update `getUsers()` to `await User.find().select("-password")` and protect `userRouter.get('/', authorize, isAdmin, getUsers)`.

---

## 3. Defect Lifecycle Walkthrough (`DEF-PM-01`)

**Defect:** `DEF-PM-01` — Broken Access Control on `GET /api/v1/bookings/all`  
**Reporter / Author:** Rv2003  

| Stage | Date | Details & Evidence |
| :--- | :--- | :--- |
| **1. New** | 2026-11-22 | Logged from Postman Newman report (`QA/postman/api-report.xml`, line 33+): `"03 - Booking API / Get all bookings - regular user is forbidden"` failed with `expected response to have status code 403 but got 200`. |
| **2. Assigned** | 2026-11-29 | Assigned to Rv2003 with Priority **Critical** / Label `security`, `bug`. |
| **3. Fixed** | 2026-11-29 | Updated `backend/routes/booking.routes.js` to import `isAdmin` from `../middleware/auth.middleware.js` and add it to the `/all` route: `bookingRouter.get('/all', authorize, isAdmin, getAll)`. |
| **4. Verified** | 2026-11-29 | Created automated route-stack retest `backend/tests/booking.routes.test.js` and executed `cd backend && npm test`. |
| **5. Closed** | 2026-11-29 | Retest passed (45/45 backend tests passing); defect closed. |

### Retest Evidence (`cd backend && npm test`)
```text
stdout | tests/booking.routes.test.js > Defect Retest - GET /api/v1/bookings/all Access Control > rejects regular client user with HTTP 403 Administrator access only
Authorization middleware reached: GET /api/v1/bookings/all
Token is valid

stdout | tests/booking.routes.test.js > Defect Retest - GET /api/v1/bookings/all Access Control > allows admin user with HTTP 200 and returns all bookings
Authorization middleware reached: GET /api/v1/bookings/all
Token is valid

 ✓ tests/booking.routes.test.js (2 tests) 9ms

 Test Files  7 passed (7)
      Tests  45 passed (45)
   Duration  1.49s
```
