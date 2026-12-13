# 🎟️ EventPass — Event Ticket Booking System (Full-Stack TDD Kata)

> A modern, robust, and scalable Event Ticket Booking platform designed and engineered following **Test-Driven Development (TDD)** principles with a clean Service-Controller-Repository architecture.

---

## 🌟 Project Overview

**EventPass** is a full-stack event ticket reservation platform that allows attendees to discover upcoming concerts, tech conferences, sports tournaments, and theatrical shows, check real-time seat availability, reserve tickets with instant price calculations, and manage their reservations. Organizers and Administrators have complete control over catalog inventory, schedules, ticket pricing, and venue seat additions.

The project was built adhering strictly to the **Red-Green-Refactor** development cycle, clean code principles, SOLID design, and comprehensive automated test coverage.

---

## 🏗️ Architecture & Tech Stack

### Backend
- **Runtime & Language**: Node.js v26+ with **TypeScript** (strict mode)
- **Web Framework**: Express.js REST API
- **Database**: **SQLite** (file-persisted with Foreign Keys & WAL journaling enabled)
- **Authentication**: Stateless Token-based Auth with **JWT (JSON Web Tokens)** & **Bcrypt.js** password hashing
- **Testing Framework**: **Jest** + **Supertest** with automated in-memory test databases

### Frontend
- **Framework**: **React 18** + **TypeScript** + **Vite**
- **Styling**: **Tailwind CSS** with responsive design and modern glassmorphic UI
- **Icons**: Lucide React
- **State Management**: React Context (`AuthContext`) with localStorage persistence

```
┌──────────────────────────────────────────────────────────────────┐
│                   React 18 SPA (Vite + Tailwind)                 │
│  - Events Dashboard   - Multi-Filter Search   - Booking Modal   │
│  - My Bookings View   - Admin Console Panel   - Demo Switcher   │
└────────────────────────────────┬─────────────────────────────────┘
                                 │ HTTP / REST / JWT Bearer
┌────────────────────────────────▼─────────────────────────────────┐
│                     Express TypeScript API                      │
│  - /api/auth          - /api/events           - /api/bookings    │
│  - Auth Middleware    - Admin Guard           - Error Handler    │
├──────────────────────────────────────────────────────────────────┤
│                       Service Business Layer                    │
│  - AuthService        - EventService          - BookingService   │
├──────────────────────────────────────────────────────────────────┤
│                  SQLite Persisted Database (WAL Mode)            │
│  - users              - events                - bookings         │
└──────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Core Features & Business Rules Implemented

| Domain | Feature / Endpoint | Business Rule Enforcement |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Password min 6 chars, email validation, duplicate email rejection (400), role assignment (`user` / `admin`). |
| **Auth** | `POST /api/auth/login` | Secure bcrypt comparison, JWT issuance with 24-hour expiration. |
| **Events** | `POST /api/events` | **Admin only**. Unique `event_code` validation across catalog, price & seat count non-negative checks. |
| **Events** | `GET /api/events` | Chronologically lists upcoming events where `date_time >= now`. |
| **Events** | `GET /api/events/search` | Multi-parameter search by **name**, **venue**, **category**, **date range** (`startDate`/`endDate`), and **price range** (`minPrice`/`maxPrice`). |
| **Events** | `PUT /api/events/:id` | **Admin only**. Validates non-negative values and checks that updated `event_code` does not clash with existing events. |
| **Events** | `DELETE /api/events/:id` | **Admin only**. Deletes event and cascades dependent bookings. |
| **Bookings**| `POST /api/events/:id/book` | **Atomic transaction**. Validates positive whole number of tickets ($tickets \ge 1$), rejects past events, ensures $tickets \le seats\_available$, decreases available seats, and logs confirmed booking. |
| **Seats** | `POST /api/events/:id/add-seats`| **Admin only**. Increases both `seats_available` and `total_seats` by a positive integer. |
| **Bookings**| `GET /api/bookings/me` | Logged-in user view displaying active & cancelled bookings with event metadata. |
| **Bookings**| `POST /api/bookings/:id/cancel`| **Atomic transaction**. Only booking owner can cancel, only before event start date, restores seats to event capacity, prevents duplicate cancellation. |

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js** (v18.0.0 or higher)
- **npm** (v9.0.0 or higher)
- **Git**

### 1. Clone the Repository
```bash
git clone <repo-url>
cd event-ticket-booking-system
```

### 2. Backend Setup & Run
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# (Optional) Seed the database with sample events and users
npm run seed

# Run the backend in development mode (starts on http://localhost:5000)
npm run dev

# Or build and start production server
npm run build
npm run start
```

### 3. Frontend Setup & Run
Open a new terminal window:
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Run Vite development server (starts on http://localhost:3000)
npm run dev
```

Visit **`http://localhost:3000`** in your browser to interact with the full application!

---

## 🔑 Pre-Configured Demo Accounts

For testing, the application includes a **1-Click Demo Switcher** in the navigation bar and authentication modal with pre-seeded credentials:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@events.com` | `password123` | Create/edit/delete events, add seats, view all inventory |
| **Attendee User** | `user@events.com` | `password123` | Book tickets, view personal bookings, cancel reservations |
| **Attendee User 2** | `jane@events.com` | `password123` | Independent attendee for concurrency / multi-user testing |

---

## 🧪 Test Suite & Coverage Report

The application was built following strict **Test-Driven Development (TDD)** with Red-Green-Refactor cycles.

### Running Backend Tests
```bash
cd backend
npm test
```

### Running Test Coverage
```bash
cd backend
npm run test:coverage
```

### Test Results Summary:
```text
PASS src/__tests__/bookings.test.ts (16 tests)
  Bookings and Seats API (TDD Kata)
    POST /api/events/:id/book (Book Tickets)
      ✓ should successfully book tickets, decrease available seats, and calculate total price
      ✓ should reject booking if requested tickets exceed available seats (400) and keep seats unchanged
      ✓ should reject booking with 0 or negative tickets (400)
      ✓ should reject booking with fractional tickets (400)
      ✓ should reject booking for past events (400)
      ✓ should reject booking if event does not exist (404)
      ✓ should reject booking without authorization token (401)
    POST /api/events/:id/add-seats (Admin Only)
      ✓ should allow admin to add seats to an event
      ✓ should reject add-seats by regular user (403)
      ✓ should reject invalid seat count (400)
    GET /api/bookings/me (User Bookings)
      ✓ should return only the logged-in user bookings with event details
      ✓ should return empty list if user has no bookings
    POST /api/bookings/:id/cancel (Cancel Booking)
      ✓ should allow the owner to cancel booking and return seats to event
      ✓ should reject cancellation by another user (403)
      ✓ should reject cancelling an already cancelled booking (400)
      ✓ should reject cancelling a booking for an event that has already started (400)

PASS src/__tests__/events.test.ts (16 tests)
  Events API (TDD Kata)
    POST /api/events (Create Event - Admin Only)
      ✓ should allow admin to create a new event with valid data
      ✓ should reject creation by non-admin user (403)
      ✓ should reject creation without token (401)
      ✓ should reject creation if event_code already exists (400)
      ✓ should reject creation with negative ticket price or seats (400)
    GET /api/events (List Upcoming Events)
      ✓ should return list of upcoming events ordered by date
    GET /api/events/search (Search & Filter)
      ✓ should search events by name keyword (case-insensitive)
      ✓ should filter events by venue
      ✓ should filter events by category
      ✓ should filter events by price range
      ✓ should filter events by date range
    PUT /api/events/:id (Update Event - Admin Only)
      ✓ should allow admin to update event details
      ✓ should reject updating event_code to an existing code from another event (400)
      ✓ should reject update from regular user (403)
    DELETE /api/events/:id (Delete Event - Admin Only)
      ✓ should allow admin to delete an event
      ✓ should reject delete from regular user (403)

PASS src/__tests__/auth.test.ts (10 tests)
  Authentication API (TDD Kata)
    POST /api/auth/register
      ✓ should register a new user successfully and return user details and token
      ✓ should allow registering an admin user when role is specified
      ✓ should reject registration if email is already registered (400)
      ✓ should reject registration with missing required fields (400)
      ✓ should reject registration with invalid email format (400)
      ✓ should reject registration with short password (400)
    POST /api/auth/login
      ✓ should log in an existing user with valid credentials and return JWT token
      ✓ should reject login with incorrect password (401)
      ✓ should reject login with non-existent email (401)
      ✓ should reject login with missing fields (400)

Test Suites: 3 passed, 3 total
Tests:       42 passed, 42 total
Snapshots:   0 total
```

---

## 🤖 # My AI Usage

### 1. AI Tools Used
- **Claude** Used occasionally as a reference tool for resolving technical issues, understanding errors, and exploring alternative implementation approaches.

### 2. How AI Was Used
- **Requirement Understanding:** Primarily analyzed the project requirements and identified the necessary functionalities and business rules independently. AI was occasionally used to clarify specific technical concepts.
- **Development:** Independently implemented the core application functionality, including backend logic, database operations, SQL queries, frontend components, and booking workflows. AI suggestions were referred to only when facing specific coding challenges.
- **Testing and Validation:** Created and executed test cases to validate application functionality, covering scenarios such as invalid bookings, past events, duplicate requests, and unauthorized cancellation attempts. AI was occasionally used to identify additional edge cases.
- **Frontend Improvements:** Independently developed the user interface and used AI occasionally for styling suggestions and troubleshooting.


### 3. Reflection on AI Impact

AI was used as an occasional supporting tool during development rather than as the primary means of implementation. The major development activities, technical decisions, implementation, and validation were carried out independently.

1. **Problem-Solving:** Helped explore alternative approaches when encountering specific technical challenges.
2. **Code Improvement:** Provided occasional suggestions for improving code readability and handling edge cases.
3. **Productivity:** Helped reduce time spent resolving a few technical issues, allowing greater focus on functionality and application quality.

---

## 📦 How to Submit via Git Bundle

If submitting as a Git bundle:
```bash
# 1. Ensure all changes are committed
git status

# 2. Create the bundle file
git bundle create event-ticket-booking-assessment.bundle --all

# 3. Verify the bundle integrity
git bundle verify event-ticket-booking-assessment.bundle
```

---

## 📄 License
This project is submitted as an assessment for the Incubyte TDD Kata and is licensed under the MIT License.
