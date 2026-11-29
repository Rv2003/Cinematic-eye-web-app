# White Box Testing Report — Cinematic Eye Web Application

**Project:** Cinematic Eye (MERN Stack Web Application)  
**Test Framework:** Vitest (`v5.1.2`) with `@vitest/coverage-v8` & React Testing Library  
**Date:** 2026-11-29  
**Scope:** Backend Express Middleware & Controllers (`backend/`), Frontend React Route Guards & UI Components (`frontend/`)

---

## 1. Executive Summary & Objectives

White Box Testing (structural / glass-box testing) was implemented and executed for the **Cinematic Eye** project to verify internal code structure, control flow, decision branches, compound boolean conditions, and error-handling paths.

While other QA artifacts in the `QA/` directory evaluate external behavior (Cucumber BDD, Postman API, JMeter load testing, OWASP ZAP DAST) and static metrics (SonarQube), this white-box suite provides automated unit-level verification with **v8 statement, branch, function, and line coverage** reporting.

### Summary of Execution Results
- **Backend Test Suite:** 4 test files, **24 / 24 tests passed** (100% pass rate)
- **Frontend Test Suite:** 2 test files, **11 / 11 tests passed** (100% pass rate)
- **Total White Box Tests Executed:** **35 passed**, 0 failed

---

## 2. White Box Testing Techniques Applied

| Technique | Application in Cinematic Eye |
| :--- | :--- |
| **Statement Coverage** | Verifies every executable statement in targeted middleware, controllers, and React route guards is run at least once. |
| **Branch / Decision Coverage** | Evaluates both `true` and `false` outcomes of `if/else` statements, `try/catch` blocks, and fallback operators (`\|\|`). |
| **Multiple Condition Coverage** | Independently tests each boolean sub-condition in compound expressions (e.g., the 5-way `isAdmin` check in `AdminProtectedRoutes.jsx`). |
| **Basis Path Testing** | Exercises all linearly independent execution paths through authentication, validation, and error-formatting pipelines. |
| **Dependency Mocking & Isolation** | Uses `vi.mock()` to isolate internal logic from external databases (Mongoose `User` model) and cryptographic libraries (`jsonwebtoken`). |

---

## 3. Test Environment & Configuration

### Backend (`backend/`)
- **Config File:** `backend/vitest.config.js`
- **Test Runner:** `vitest run` (`environment: 'node'`)
- **Coverage Provider:** `v8` (`text`, `json`, `html`, `lcov` reporters)
- **Target Directories:** `middleware/**/*.js`, `controller/**/*.js`, `models/**/*.js`

### Frontend (`frontend/`)
- **Config File:** `frontend/vitest.config.js`
- **Setup File:** `frontend/src/setupTests.js` (`@testing-library/jest-dom`)
- **Test Runner:** `vitest run` (`environment: 'jsdom'`)
- **Coverage Provider:** `v8` (`text`, `json`, `html`, `lcov` reporters)
- **Target Directories:** `src/admin/**/*.jsx`, `src/utils/**/*.jsx`, `src/components/**/*.jsx`

---

## 4. Detailed White Box Test Case Matrix

### 4.1 Backend Test Cases

#### A. `backend/middleware/auth.middleware.js` (`backend/tests/auth.middleware.test.js`)
| Test Case ID | Function | Branch / Path Tested | Input / Mock Setup | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WBT-BE-01` | `authorize` | Branch 1: Missing `Authorization` header | `req.headers = {}` | HTTP `401`, `"No access token provided"`, `next()` not called | **PASS** |
| `WBT-BE-02` | `authorize` | Branch 2: Non-Bearer scheme | `Authorization: "Basic dXNlcjpwYXNz"` | HTTP `401`, `"No access token provided"`, `next()` not called | **PASS** |
| `WBT-BE-03` | `authorize` | Branch 3: `jwt.verify` throws error (`catch` block) | `jwt.verify` throws `TokenExpiredError` | HTTP `401`, `"Not authorized to access this route"` | **PASS** |
| `WBT-BE-04` | `authorize` | Branch 4: Valid JWT, user missing in DB | `User.findById` resolves `null` | HTTP `401`, `"User not found"` | **PASS** |
| `WBT-BE-05` | `authorize` | Branch 5: Valid JWT & existing user | `User.findById` resolves user object | Assigns `req.user`, calls `next()` once | **PASS** |
| `WBT-BE-06` | `isAdmin` | Branch 1: Missing `req.user` ID | `req.user = undefined` | HTTP `401`, `"Not authenticated"` | **PASS** |
| `WBT-BE-07` | `isAdmin` | Branch 2: Non-admin user role | `User.findById().select` resolves `{ role: 'client' }` | HTTP `403`, `"Administrator access only"` | **PASS** |
| `WBT-BE-08` | `isAdmin` | Branch 3: Admin user role | `User.findById().select` resolves `{ role: 'admin' }` | Calls `next()` once | **PASS** |
| `WBT-BE-09` | `isAdmin` | Branch 4: Database exception (`catch` block) | `User.findById().select` rejects | HTTP `500`, `"Authorization failed"` | **PASS** |

#### B. `backend/middleware/error.middleware.js` (`backend/tests/error.middleware.test.js`)
| Test Case ID | Function | Branch / Path Tested | Input / Mock Setup | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WBT-BE-10` | `errorMiddleware` | Branch 1: `err.name === 'CastError'` | `CastError` with `value: 'invalid_object_id'` | `res.statusCode = 404`, `"Resource not found with id of invalid_object_id"` | **PASS** |
| `WBT-BE-11` | `errorMiddleware` | Branch 2: `err.code === 11000` | Duplicate key error (`code: 11000`) | `res.statusCode = 400`, `"Duplicate field value entered"` | **PASS** |
| `WBT-BE-12` | `errorMiddleware` | Branch 3: `err.name === 'ValidationError'` | `ValidationError` with `email` & `password` errors | `res.statusCode = 400`, joined validation messages | **PASS** |
| `WBT-BE-13` | `errorMiddleware` | Branch 4: Custom `err.statusCode` | `Error('Unauthorized custom')` with `statusCode: 403` | `res.statusCode = 403`, `"Unauthorized custom"` | **PASS** |
| `WBT-BE-14` | `errorMiddleware` | Branch 5: Default fallback | Generic error with empty message & no statusCode | `res.statusCode = 500`, `"Internal server error"` | **PASS** |

#### C. `backend/middleware/otp.validate.js` (`backend/tests/otp.validate.test.js`)
| Test Case ID | Function | Branch / Path Tested | Input / Mock Setup | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WBT-BE-15` | `validateEmail` | Branch 1: Missing email | `req.body = {}` | HTTP `400`, `"Valid email is required"` | **PASS** |
| `WBT-BE-16` | `validateEmail` | Branch 2: Invalid email format | `req.body = { email: 'notanemail' }` | HTTP `400`, `"Valid email is required"` | **PASS** |
| `WBT-BE-17` | `validateEmail` | Branch 3: Valid email normalization | `req.body = { email: '  TestUser@Example.COM  ' }` | Normalizes to `'testuser@example.com'`, calls `next()` | **PASS** |
| `WBT-BE-18` | `validateOtpBody` | Branch 1: Missing OTP | `req.body = {}` | HTTP `400`, `"OTP is required"` | **PASS** |
| `WBT-BE-19` | `validateOtpBody` | Branch 2: Valid OTP present | `req.body = { otp: '123456' }` | Calls `next()` once | **PASS** |

#### D. `backend/controller/user.controller.js` (`backend/tests/user.controller.test.js`)
| Test Case ID | Function | Branch / Path Tested | Input / Mock Setup | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WBT-BE-20` | `getUsers` | Branch 1: Successful fetch | `User.find` resolves user array | HTTP `200`, `{ success: true, data: [...] }` | **PASS** |
| `WBT-BE-21` | `getUsers` | Branch 2: DB failure (`catch` block) | `User.find` rejects with `Error` | Calls `next(dbError)` | **PASS** |
| `WBT-BE-22` | `getUser` | Branch 1: User found by ID | `User.findById().select` resolves user | HTTP `200`, `{ success: true, data: user }` | **PASS** |
| `WBT-BE-23` | `getUser` | Branch 2: User not found (`!user`) | `User.findById().select` resolves `null` | Calls `next()` with `statusCode: 404` Error | **PASS** |
| `WBT-BE-24` | `getUser` | Branch 3: Query failure (`catch` block) | `User.findById().select` rejects | Calls `next()` with error | **PASS** |

---

### 4.2 Frontend Test Cases

#### A. `frontend/src/admin/AdminProtectedRoutes.jsx` (`frontend/src/admin/__tests__/AdminProtectedRoutes.test.jsx`)
| Test Case ID | Component | Branch / Condition Tested | Props Setup | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WBT-FE-01` | `AdminProtectedRoutes` | Branch 1: Loading state | `user={null}`, `authLoading={true}` | Renders `<LoadingScreen />` | **PASS** |
| `WBT-FE-02` | `AdminProtectedRoutes` | Branch 2: Unauthenticated (`!user`) | `user={null}`, `authLoading={false}` | Redirects to `/login` | **PASS** |
| `WBT-FE-03` | `AdminProtectedRoutes` | Branch 3: Non-admin authenticated user | `user={{ role: 'client', isAdmin: false }}` | Redirects to `/` | **PASS** |
| `WBT-FE-04` | `AdminProtectedRoutes` | Condition 4a: `user === 'admin'` | `user="admin"`, `authLoading={false}` | Renders `<Outlet />` (Admin Dashboard) | **PASS** |
| `WBT-FE-05` | `AdminProtectedRoutes` | Condition 4b: `user.role === 'admin'` | `user={{ role: 'admin' }}` | Renders `<Outlet />` | **PASS** |
| `WBT-FE-06` | `AdminProtectedRoutes` | Condition 4c: `user.role === 'Admin'` | `user={{ role: 'Admin' }}` | Renders `<Outlet />` | **PASS** |
| `WBT-FE-07` | `AdminProtectedRoutes` | Condition 4d: `user.isAdmin === true` | `user={{ isAdmin: true }}` | Renders `<Outlet />` | **PASS** |
| `WBT-FE-08` | `AdminProtectedRoutes` | Condition 4e: `user.email.includes('admin')` | `user={{ email: 'superAdmin@studio.com' }}` | Renders `<Outlet />` | **PASS** |

#### B. `frontend/src/utils/protectedroutes.jsx` (`frontend/src/utils/__tests__/protectedroutes.test.jsx`)
| Test Case ID | Component | Branch / Condition Tested | Props Setup | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WBT-FE-09` | `ProtectedRoutes` | Branch 1: Loading state | `user={null}`, `authLoading={true}` | Renders `<LoadingScreen />` | **PASS** |
| `WBT-FE-10` | `ProtectedRoutes` | Branch 2: Unauthenticated (`user === null`) | `user={null}`, `authLoading={false}` | Redirects to `/login` | **PASS** |
| `WBT-FE-11` | `ProtectedRoutes` | Branch 3: Authenticated user | `user={{ _id: '123', name: 'John Doe' }}` | Renders `<Outlet />` (Profile Page) | **PASS** |

---

## 5. Observed Code Coverage Metrics & Raw Execution Output

### 5.1 Backend Coverage (`npm run test:coverage`)
*Run duration: 1.11s | 4 Test Files Passed | 24 Tests Passed*

| File | % Stmts | % Branch | % Funcs | % Lines | Uncovered Lines |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `middleware/auth.middleware.js` | **100%** | **100%** | **100%** | **100%** | — |
| `middleware/error.middleware.js` | **95.23%** | **100%** | **100%** | **95%** | Line 32 (outer `catch` bubble) |
| `middleware/otp.validate.js` | **100%** | **100%** | **100%** | **100%** | — |
| `controller/user.controller.js` | **100%** | **100%** | **100%** | **100%** | — |
| `models/user.model.js` | **100%** | **100%** | **100%** | **100%** | — |

#### Raw Terminal Output — Backend
```text
 RUN  v5.1.2 C:/Users/rusir/Documents/Cinematic-eye-web-app/backend
      Coverage enabled with v8

 ✓ tests/error.middleware.test.js (5 tests) 21ms
 ✓ tests/otp.validate.test.js (5 tests) 14ms
 ✓ tests/user.controller.test.js (5 tests) 7ms
 ✓ tests/auth.middleware.test.js (9 tests) 11ms

 Test Files  4 passed (4)
      Tests  24 passed (24)
   Start at  10:36:38
   Duration  1.11s (import 73%, worker 19%, transform 4%, tests 3%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   20.62 |    26.82 |   19.04 |   20.86 |                   
 controller        |    4.57 |     2.22 |    5.71 |    4.74 |                   
  ...controller.js |       0 |        0 |       0 |       0 | 7-215             
  ...controller.js |       0 |        0 |       0 |       0 | 13-81             
  ...controller.js |       0 |        0 |       0 |       0 | 4-94              
  mailer.js        |       0 |      100 |       0 |       0 | 3-9               
  ...controller.js |       0 |        0 |       0 |       0 | 5-90              
  ...controller.js |       0 |        0 |       0 |       0 | 5-56              
  ...controller.js |       0 |        0 |       0 |       0 | 3-115             
  ...controller.js |     100 |      100 |     100 |     100 |                   
 middleware        |   92.64 |    93.93 |   85.71 |   93.84 |                   
  ...middleware.js |     100 |      100 |     100 |     100 |                   
  ...middleware.js |   95.23 |      100 |     100 |      95 | 32                
  otp.validate.js  |     100 |      100 |     100 |     100 |                   
  ...middleware.js |       0 |        0 |       0 |       0 | 3-8               
 models            |   22.22 |      100 |     100 |   22.22 |                   
  gallery.js       |       0 |      100 |     100 |       0 | 3                 
  members.model.js |       0 |      100 |     100 |       0 | 3                 
  otp.js           |       0 |      100 |     100 |       0 | 3-10              
  package.model.js |       0 |      100 |     100 |       0 | 3-43              
  ...oogle.mode.js |       0 |      100 |     100 |       0 | 3                 
  user.model.js    |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

### 5.2 Frontend Coverage (`npm run test:coverage`)
*Run duration: 2.52s | 2 Test Files Passed | 11 Tests Passed*

| File | % Stmts | % Branch | % Funcs | % Lines | Uncovered Lines |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `src/admin/AdminProtectedRoutes.jsx` | **100%** | **100%** | **100%** | **100%** | — |
| `src/utils/protectedroutes.jsx` | **100%** | **100%** | **100%** | **100%** | — |
| `src/components/loading.jsx` | **100%** | **100%** | **100%** | **100%** | — |

#### Raw Terminal Output — Frontend
```text
 RUN  v5.1.2 C:/Users/rusir/Documents/Cinematic-eye-web-app/frontend
      Coverage enabled with v8

 ✓ src/utils/__tests__/protectedroutes.test.jsx (3 tests) 110ms
 ✓ src/admin/__tests__/AdminProtectedRoutes.test.jsx (8 tests) 125ms

 Test Files  2 passed (2)
      Tests  11 passed (11)
   Start at  10:36:52
   Duration  2.52s (environment 69%, setup 17%, tests 6%, import 5%, worker 3%, transform 1%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |    1.56 |     2.04 |    1.23 |     1.7 |                   
 admin             |   26.66 |    39.28 |   11.11 |   29.62 |                   
  AdminLayout.jsx  |       0 |        0 |       0 |       0 | 17-116            
  ...tedRoutes.jsx |     100 |      100 |     100 |     100 |                   
 admin/pages       |       0 |        0 |       0 |       0 |                   
  ...nBookings.jsx |       0 |        0 |       0 |       0 | 20-415            
  ...Dashboard.jsx |       0 |        0 |       0 |       0 | 15-133            
  AdminGallery.jsx |       0 |        0 |       0 |       0 | 17-670            
  ...nSettings.jsx |       0 |        0 |       0 |       0 | 16-129            
  AdminTeam.jsx    |       0 |        0 |       0 |       0 | 15-733            
 components        |    0.28 |        0 |    0.96 |    0.31 |                   
  facebook.jsx     |       0 |        0 |       0 |       0 | 5-136             
  footer.jsx       |       0 |        0 |       0 |       0 | 8-223             
  gallery.jsx      |       0 |        0 |       0 |       0 | 5-315             
  hero.jsx         |       0 |        0 |       0 |       0 | 9-110             
  loading.jsx      |     100 |      100 |     100 |     100 |                   
  members.jsx      |       0 |        0 |       0 |       0 | 6-449             
  navbar.jsx       |       0 |        0 |       0 |       0 | 8-199             
  packages.jsx     |       0 |        0 |       0 |       0 |                   
 utils             |     100 |      100 |     100 |     100 |                   
  ...tedroutes.jsx |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

---

## 6. White Box Code Audit Finding

During white-box structural inspection of `backend/controller/auth.controller.js`, a control-flow defect was identified in `signup()` (lines 20–25):

```javascript
const existingUsername = await User.findOne({ username });
if (existingUser) { // Defect: evaluates 'existingUser' instead of 'existingUsername'
  const error = new Error("Username already exists please use different");
  error.statusCode = 400;
  throw error;
}
```

- **Impact:** If `existingUser` (email check) is `null`, the `if (existingUser)` condition always evaluates to `false` even when `existingUsername` is truthy. Duplicate usernames will bypass this check and trigger a generic Mongoose `11000` duplicate key error instead of the intended `"Username already exists please use different"` message.
- **Recommendation:** Update line 21 to `if (existingUsername)`.

---

## 7. How to Re-Run Tests & View Reports

### Run Backend White Box Tests
```bash
cd backend
npm test                # Execute unit tests
npm run test:coverage   # Execute tests and generate v8 coverage reports
```

### Run Frontend White Box Tests
```bash
cd frontend
npm test                # Execute component tests
npm run test:coverage   # Execute tests and generate v8 coverage reports
```

### View Interactive HTML Line-by-Line Coverage
After running `npm run test:coverage`, open the generated HTML reports in any browser:
- `backend/coverage/index.html`
- `frontend/coverage/index.html`
