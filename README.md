================================================================================
  PacificKode HR Management System
  Technical Documentation & Setup Guide
  Author  : Asanga Fernando
  Version : 1.0.0
================================================================================


────────────────────────────────────────────────────────────────────────────────
SECTION 1 — PROJECT OVERVIEW
────────────────────────────────────────────────────────────────────────────────

This project is a full-stack HR Management System built with a clean, layered
architecture. It provides role-based employee management, department management,
and login activity reporting.

The system is split into two independent projects:

  1. PacificKode_Backend  — ASP.NET Core 8 Web API
  2. PacificKode_Frontend — React 18 + Vite SPA


────────────────────────────────────────────────────────────────────────────────
SECTION 2 — TECHNOLOGY STACK
────────────────────────────────────────────────────────────────────────────────

BACKEND
  Runtime         : .NET 8 (ASP.NET Core)
  Architecture    : Clean Architecture (4 layers)
  Pattern         : CQRS with MediatR
  ORM / Data      : Dapper (micro-ORM) + SQL Server stored procedures
  Authentication  : JWT Bearer tokens (HS256, 8-hour expiry)
  Password Hashing: BCrypt.Net-Next (work factor 12)
  Validation      : FluentValidation (pipeline behavior)
  Caching         : Redis (optional) with NullCache fallback
  Logging         : Serilog (console + SQL Server sinks)
  Documentation   : Swagger / OpenAPI (Swashbuckle)
  Rate Limiting   : ASP.NET Core 8 built-in rate limiter
  Testing         : xUnit + Moq + FluentAssertions

FRONTEND
  Framework       : React 18
  Build Tool      : Vite 6
  State Management: Redux Toolkit + React-Redux
  Routing         : React Router DOM v6
  UI Library      : Ant Design 5
  HTTP Client     : Axios (with JWT interceptor)
  Date Handling   : Day.js

DATABASE
  Engine          : Microsoft SQL Server (any edition)
  Access Pattern  : Stored procedures only — zero inline SQL in application code


────────────────────────────────────────────────────────────────────────────────
SECTION 3 — ARCHITECTURE DECISIONS
────────────────────────────────────────────────────────────────────────────────

3.1  CLEAN ARCHITECTURE (Backend)
     The backend is split into four projects with strict dependency rules:

     PacificKode.Domain          No external dependencies
       └─ Entities, enums (Permissions), repository interfaces

     PacificKode.Application     Depends only on Domain
       └─ MediatR commands/queries, FluentValidation, DTOs, pipeline behaviors

     PacificKode.Infrastructure  Depends on Application + Domain
       └─ Dapper repositories, JWT service, BCrypt hasher, Redis cache

     PacificKode.API             Depends on Application + Infrastructure
       └─ Controllers, middleware, Program.cs, Swagger config

     WHY: This enforces separation of concerns. Business logic (Application layer)
     has no knowledge of how data is stored or how HTTP works. This makes the
     system easier to test, maintain, and extend.

3.2  CQRS WITH MEDIATR
     Every operation is a Command (write) or Query (read) handled by a dedicated
     handler class. Controllers are thin — they only dispatch to MediatR.

     Example flow for login:
       AuthController.Login()
         → mediator.Send(LoginCommand)
           → LoggingBehavior (timing)
             → ValidationBehavior (FluentValidation)
               → LoginCommandHandler (business logic)

     WHY: CQRS prevents bloated service classes and makes each use case
     independently testable. Pipeline behaviors add cross-cutting concerns
     (logging, validation) without touching handler code.

3.3  DAPPER + STORED PROCEDURES
     All database access uses Dapper calling SQL Server stored procedures.
     There is zero inline SQL anywhere in the C# codebase.

     WHY: Stored procedures centralise query logic in the database, allow
     the DBA to optimise queries without touching application code, and
     provide a natural security boundary. Dapper gives full control over
     SQL with minimal overhead compared to Entity Framework.

3.4  SOFT DELETES
     All entities have IsDeleted, DeletedAt columns. Delete operations set
     IsDeleted = 1 rather than removing the row. All queries filter
     WHERE IsDeleted = 0.

     WHY: Preserves audit history. Accidental deletions can be recovered.
     Required for compliance in HR systems.

3.5  JWT AUTHENTICATION
     Login returns a signed JWT token (HS256). The token contains:
       - User ID, username, email, role
     Token expiry is 8 hours. The frontend stores the token in localStorage
     and sends it as a Bearer header on every request.

     Three authorization policies are defined:
       - AdminOnly  : role = Admin
       - HROrAdmin  : role = Admin or HR
       - AllRoles   : role = Admin, HR, or User

3.6  ROLE-BASED PERMISSIONS
     Three roles exist with different permission levels:

       Role   | Permission Value | Can Do
       -------|-----------------|-----------------------------------------------
       Admin  | 1023 (all bits) | Everything including delete
       HR     | 895             | Create/edit users & depts, assign, reports
       User   | 17              | View users and departments only

     The Permissions enum uses [Flags] so permissions can be combined
     with bitwise OR.

3.7  REDIS CACHING WITH GRACEFUL FALLBACK
     Departments are cached for 5 minutes, users for 3 minutes.
     If Redis is not configured, NullCacheService is injected automatically —
     the application runs normally without any caching.

     WHY: Cache-aside pattern reduces database load for frequent read queries.
     The null fallback means Redis is completely optional for development.

3.8  VALIDATION PIPELINE
     FluentValidation runs automatically via MediatR pipeline before any
     handler executes. Validation errors are collected and thrown as a
     ValidationAppException, which the global exception middleware converts
     to a 400 response with field-level error details.

3.9  GLOBAL EXCEPTION MIDDLEWARE
     A single middleware catches all unhandled exceptions and maps them to
     appropriate HTTP status codes:

       Exception Type          HTTP Status   Code
       ----------------------  -----------  ------------------
       ValidationAppException  400          VALIDATION_ERROR
       UnauthorizedException   401          UNAUTHORIZED
       ForbiddenException      403          FORBIDDEN
       NotFoundException       404          NOT_FOUND
       ConflictException       409          CONFLICT
       Anything else           500          INTERNAL_ERROR

3.10 FRONTEND STATE MANAGEMENT
     Redux Toolkit manages authentication state. The JWT token and user info
     are persisted in localStorage so the user stays logged in across page
     refreshes. An Axios interceptor automatically attaches the token to
     every API request and logs out the user on 401 responses.


────────────────────────────────────────────────────────────────────────────────
SECTION 4 — PREREQUISITES
────────────────────────────────────────────────────────────────────────────────

  Item                  Minimum Version   Notes
  --------------------  ---------------  ------------------------------------
  .NET SDK              8.0              dotnet.microsoft.com
  SQL Server            2019             Express edition is sufficient
  SSMS / Azure Studio   Any              To run the SQL script
  Node.js               18.x             For the React frontend
  npm                   9.x              Comes with Node.js
  Redis (optional)      7.x              Leave blank to skip caching


────────────────────────────────────────────────────────────────────────────────
SECTION 5 — BACKEND SETUP & RUN
────────────────────────────────────────────────────────────────────────────────

STEP 1 — Create the database

  Open SQL Server Management Studio (SSMS) or Azure Data Studio.
  Connect to your SQL Server instance.
  Open and execute the entire file:

    PacificKode_Backend/src/PacificKode.Infrastructure/Persistence/Scripts/001_Database_Setup.sql

  This script will:
    • Create the PacificKodeHR database
    • Create all 6 tables with indexes
    • Create all 19 stored procedures
    • Seed the 3 roles (Admin, HR, User)
    • Create a default admin user

  Verify success by running:
    USE PacificKodeHR;
    SELECT name FROM sys.procedures ORDER BY name;
    SELECT * FROM Roles;

STEP 2 — Set the admin password

  The seeded admin user does not have a valid BCrypt hash by default.
  Run this helper to generate and set a real password:

  a) Start the API once (Step 3)
  b) Add this temporary endpoint to AuthController.cs:

       [HttpGet("hash/{password}")]
       public IActionResult GetHash(string password) =>
           Ok(new { hash = BCrypt.Net.BCrypt.HashPassword(password, 12) });

  c) Call: https://localhost:7001/api/auth/hash/Admin123
  d) Copy the hash value from the JSON response
  e) Run in SSMS:
       USE PacificKodeHR;
       UPDATE Users SET PasswordHash = '<paste-hash>' WHERE Username = 'admin';

  Default credentials after password is set:
    Username : admin
    Password : Admin123
  f) Remove the temporary endpoint

STEP 3 — Configure connection string

  Edit:  PacificKode_Backend/src/PacificKode.API/appsettings.json

  Update the Server value to match your SQL Server instance:

    "DefaultConnection": "Server=.;Database=PacificKodeHR;Trusted_Connection=True;TrustServerCertificate=True;"

  Common Server values:
    .                      — default local instance
    .\SQLEXPRESS           — SQL Server Express
    DESKTOP-ABC\SQLEXPRESS — named instance (use your machine name)

  To find your instance name, run in SSMS:
    SELECT @@SERVERNAME

  Redis (optional):
    "Redis": { "ConnectionString": "localhost:6379" }
  Leave ConnectionString empty to disable Redis.

STEP 4 — Run the API

  Open a terminal in the project root and run:

    cd PacificKode_Backend/src/PacificKode.API
    dotnet run

  The API will start at:
    https://localhost:7001

  Swagger UI is available at the root URL:
    https://localhost:7001


────────────────────────────────────────────────────────────────────────────────
SECTION 6 — FRONTEND SETUP & RUN
────────────────────────────────────────────────────────────────────────────────

STEP 1 — Install dependencies

  Open a terminal in the frontend folder:

    cd PacificKode_Frontend
    npm install

STEP 2 — Verify proxy configuration

  The Vite dev server proxies /api requests to the backend.
  Check vite.config.js:

    proxy: {
      '/api': {
        target: 'https://localhost:7001',
        changeOrigin: true,
        secure: false        ← required for self-signed dev cert
      }
    }

  If your backend runs on a different port, update the target here.

STEP 3 — Run the dev server

    npm run dev

  The app will open at:
    http://localhost:3000

  Default login credentials:
    Username : admin
    Password : Admin123


────────────────────────────────────────────────────────────────────────────────
SECTION 7 — API ENDPOINTS REFERENCE
────────────────────────────────────────────────────────────────────────────────

  Method  Endpoint                        Policy      Description
  ------  ------------------------------  ----------  -------------------------
  POST    /api/auth/login                 Public      Get JWT token
  GET     /api/users                      AllRoles    List users (paginated)
  GET     /api/users/{id}                 AllRoles    Get single user
  POST    /api/users                      HROrAdmin   Create user
  PUT     /api/users/{id}                 HROrAdmin   Update user
  DELETE  /api/users/{id}                 AdminOnly   Soft-delete user
  PUT     /api/users/{id}/departments     HROrAdmin   Assign departments
  GET     /api/departments                AllRoles    List departments
  GET     /api/departments/{id}           AllRoles    Get single department
  POST    /api/departments                HROrAdmin   Create department
  PUT     /api/departments/{id}           HROrAdmin   Update department
  DELETE  /api/departments/{id}           AdminOnly   Soft-delete department
  GET     /api/roles                      HROrAdmin   List roles
  GET     /api/reports/user-logins        HROrAdmin   Login activity report

  All responses follow this envelope:
    { "success": true, "data": { ... }, "message": "..." }
    { "success": false, "errors": ["..."], "code": "..." }


────────────────────────────────────────────────────────────────────────────────
SECTION 8 — PROJECT STRUCTURE
────────────────────────────────────────────────────────────────────────────────

BACKEND
  PacificKode.sln
  src/
    PacificKode.Domain/
      Entities/           BaseEntity, User, Role, Department, UserRole,
                          UserDepartment, UserLogin
      Enums/              Permissions (Flags enum)
      Interfaces/         IUserRepository, IDepartmentRepository,
                          IJwtService, IPasswordHasher, ICacheService ...
    PacificKode.Application/
      Common/
        Behaviors/        ValidationBehavior, LoggingBehavior
        Exceptions/       NotFoundException, ConflictException ...
        Models/           ApiResponse<T>, PaginatedResult<T>
      Features/
        Auth/Commands/    LoginCommand + Handler + Validator
        Departments/      Commands (Create/Update/Delete) + Queries + DTO
        Users/            Commands (Create/Update/Delete/AssignDepts) + Queries + DTO
        Reports/          GetLoginReportQuery + Handler
    PacificKode.Infrastructure/
      Persistence/
        Repositories/     UserRepository, DepartmentRepository, ...
        Scripts/          001_Database_Setup.sql
      Security/           JwtService, PasswordHasher, CurrentUser
      Caching/            RedisCacheService, NullCacheService
    PacificKode.API/
      Controllers/        AuthController, UsersController, DepartmentsController,
                          RolesController, ReportsController
      Middleware/         GlobalExceptionMiddleware, SecurityHeadersMiddleware
      Program.cs
  tests/
    PacificKode.Tests/
      Unit/               DepartmentTests, UserValidatorTests

FRONTEND
  PacificKode_Frontend/
    src/
      api/                axios.js (interceptors), services.js (all API calls)
      app/                store.js (Redux store)
      features/           authSlice.js (login state, localStorage persistence)
      hooks/              useAuth.js
      components/layout/  MainLayout.jsx (sidebar, header)
      pages/              LoginPage, DashboardPage, UsersPage,
                          DepartmentsPage, ReportsPage
      index.css           Global styles + Ant Design overrides
    vite.config.js        Proxy config for /api → backend


────────────────────────────────────────────────────────────────────────────────
SECTION 9 — RUNNING TESTS
────────────────────────────────────────────────────────────────────────────────

  cd PacificKode_Backend/tests/PacificKode.Tests
  dotnet test

  Test coverage includes:
    • CreateDepartmentHandler — valid creation, duplicate code conflict,
      code normalised to uppercase
    • DeleteDepartmentHandler — NotFoundException on missing ID
    • LoginCommandValidator   — missing username/password validation
    • CreateUserValidator     — underage, invalid email, zero salary,
      empty departments


────────────────────────────────────────────────────────────────────────────────
SECTION 10 — SECURITY NOTES
────────────────────────────────────────────────────────────────────────────────

  • Passwords are hashed with BCrypt (work factor 12) — never stored in plain text
  • JWT tokens are signed with HMAC-SHA256
  • Rate limiting: 5 login attempts per minute per IP
  • Security headers applied on every response:
      X-Content-Type-Options: nosniff
      X-Frame-Options: DENY
      X-XSS-Protection: 1; mode=block
      Referrer-Policy: strict-origin-when-cross-origin
  • CORS restricted to localhost:3000 only
  • All soft-deleted records are excluded from all queries


────────────────────────────────────────────────────────────────────────────────
SECTION 11 — KNOWN LIMITATIONS / FUTURE IMPROVEMENTS
────────────────────────────────────────────────────────────────────────────────

  • Refresh tokens not implemented — users must re-login after 8 hours
  • No email notification system
  • Frontend has no dedicated user profile/password-change screen
  • Redis cache invalidation uses pattern matching which may be slow at scale
    (can be replaced with cache tags in a future version)
  • Unit test coverage can be extended to integration tests using
    TestContainers for SQL Server


────────────────────────────────────────────────────────────────────────────────
  END OF DOCUMENT
  PacificKode HR System — Asanga Fernando
================================================================================
