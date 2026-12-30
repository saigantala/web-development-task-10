# Week 10: Task Management API with MongoDB

A RESTful Task Management API built with **Node.js**, **Express.js**, **MongoDB Atlas**, **Mongoose ODM**, **bcryptjs**, and **JSON Web Tokens (JWT)**. This project fulfills the Week 10 curriculum assignment on NoSQL database integration, schema modeling, user authentication, and user-scoped CRUD operations with pagination, filtering, and sorting.

---

## Project Overview

### Goals & Objectives
- Integrate a cloud-hosted **MongoDB Atlas** database into a Node.js/Express backend using **Mongoose ODM**.
- Design validated `User` and `Task` schemas with a one-to-many (`User -> Tasks`) collection relationship.
- Implement secure user authentication using **bcryptjs** password hashing and stateless **JWT** Bearer tokens.
- Build full user-associated **CRUD** endpoints for tasks with **pagination**, **multi-field filtering**, **keyword search**, **sorting**, and **aggregation statistics**.
- Optimize query performance using MongoDB compound and single-field indexes.

### Tech Stack
| Layer | Technology |
| --- | --- |
| Runtime | Node.js |
| Web Framework | Express.js |
| Database | MongoDB Atlas (NoSQL Document DB) |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| Configuration | `dotenv`, `cors` |

---

## Setup Instructions

### Prerequisites
- [Node.js](https://www.google.com/search?q=https%3A%2F%2Fnodejs.org%2F) (v18+ recommended) and `npm`
- A free [MongoDB Atlas](https://www.google.com/search?q=https%3A%2F%2Fwww.mongodb.com%2Fatlas) account
- Optional: [MongoDB Compass](https://www.google.com/search?q=https%3A%2F%2Fwww.mongodb.com%2Fproducts%2Fcompass) for visual database inspection and [Postman](https://www.google.com/search?q=https%3A%2F%2Fwww.postman.com%2F) or Thunder Client for testing endpoints

### Step 1: Clone or Extract the Project
```bash
git clone https://github.com/saigantala/web-development-task-10.git
cd web-development-task-10
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Set Up MongoDB Atlas (Free Tier)
1. Sign in to [MongoDB Atlas](https://www.google.com/search?q=https%3A%2F%2Fcloud.mongodb.com%2F) and create a new project (e.g., `TaskManagementAPI`).
2. Click **Build a Database** -> select the **M0 Free** tier -> choose a cloud provider and region -> click **Create Deployment**.
3. Under **Security -> Database Access**, click **Add New Database User**, choose **Password** authentication, create a username/password, and assign the **Read and write to any database** role.
4. Under **Security -> Network Access**, click **Add IP Address** -> select **Add Current IP Address** (or `0.0.0.0/0` for development/deployment access).
5. Return to **Database**, click **Connect -> Drivers -> Node.js**, and copy your connection string (`mongodb+srv://...`).

### Step 4: Configure Environment Variables
Create a `.env` file in the project root by copying `.env.example`:
```bash
cp .env.example .env
```
Update `.env` with your actual credentials:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/task_management_db?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRE=7d
```

### Step 5: Run the Server
```bash
# Development mode with auto-reload (nodemon)
npm run dev

# Production mode
npm start
```
When connected successfully, the terminal displays:
```text
MongoDB Connected: <cluster-host> (Database: task_management_db)
Server running in development mode on http://localhost:5000
```

---

## Code Structure

```text
week10-task-management-api/
├── server.js                        # Express app entry point, middleware, route mounting, error handling
├── package.json                     # Project metadata, scripts, and dependencies
├── .env.example                     # Template for environment variables
├── .gitignore                       # Ignored files (node_modules, .env, logs)
├── README.md                        # Complete project documentation
└── src/
    ├── config/
    │   └── database.js              # Mongoose connection setup and lifecycle listeners
    ├── models/
    │   ├── User.js                  # User schema, validation, bcrypt password hashing hook
    │   └── Task.js                  # Task schema, User ObjectId ref, indexes, title capitalization hook
    ├── middleware/
    │   └── auth.js                  # JWT Bearer token verification middleware (`protect`)
    ├── controllers/
    │   ├── userController.js        # Register, login, get profile, update profile handlers
    │   └── taskController.js        # Task CRUD, pagination, filtering, sorting, and stats handlers
    └── routes/
        ├── userRoutes.js            # /api/users (and /api/auth) route definitions
        └── taskRoutes.js            # /api/tasks protected route definitions
```

---

## Database Schema

### Entity-Relationship Diagram
```mermaid
erDiagram
    USER ||--o{ TASK : "owns"
    USER {
        ObjectId _id PK
        String name "required, 2-50 chars"
        String email "required, unique, lowercase"
        String password "required, bcrypt hashed, select:false"
        String role "enum: user | admin"
        Date createdAt
        Date updatedAt
    }
    TASK {
        ObjectId _id PK
        String title "required, 3-200 chars, capitalized"
        String description "max 1000 chars"
        Boolean completed "default: false"
        String priority "enum: low | medium | high"
        Date dueDate
        String category "enum: work | personal | shopping | health | other"
        ObjectId user FK "ref: User, required"
        Date createdAt
        Date updatedAt
    }
```

### Collection Relationships & Indexes
- **One-to-Many Relationship**: Each `Task` document stores a `user` field referencing `User._id` (`mongoose.Schema.Types.ObjectId`, `ref: 'User'`). Single-task lookups (`GET /api/tasks/:id`) populate the owner's `name` and `email`.
- **Indexes on `tasks` Collection**:
  - `{ user: 1, completed: 1 }` — speeds up user-scoped queries filtered by completion status.
  - `{ user: 1, priority: 1, category: 1 }` — optimizes combined priority and category filtering per user.
  - `{ dueDate: 1 }` — accelerates sorting and range lookups by due date.
- **Unique Index on `users` Collection**: `email` has a unique index to prevent duplicate accounts.

---

## Technical Details

### Architecture
The API follows an **MVC-inspired layered architecture**:
1. **Routes (`src/routes/`)** map HTTP methods and paths to middleware and controller functions.
2. **Middleware (`src/middleware/auth.js`)** intercepts protected routes, extracts the `Authorization: Bearer <token>` header, verifies the JWT signature, and attaches `req.userId` and `req.user`.
3. **Controllers (`src/controllers/`)** handle request parsing, validation checks, database operations, and standardized JSON responses (`{ success, data, error }`).
4. **Models (`src/models/`)** enforce schema validation, execute pre-save hooks, and manage database indexes.

### Authentication & Security Flow
1. On registration (`POST /api/users/register`), Mongoose's `pre('save')` hook generates a salt (`bcrypt.genSalt(10)`) and hashes the password before persisting to MongoDB.
2. On login (`POST /api/users/login`), the controller explicitly selects `+password` (hidden by default via `select: false`) and compares hashes using `user.comparePassword()`.
3. Upon success, the server returns a signed JWT (`JWT_SECRET`, default expiry `7d`).
4. Every `/api/tasks` endpoint requires a valid JWT and scopes all queries with `{ user: req.userId }` so users can only view, update, or delete their own tasks.

### Pagination, Filtering & Sorting Algorithm
`GET /api/tasks` dynamically constructs a MongoDB query filter object:
- **Filtering**: Supports `completed=true|false`, `priority=low|medium|high`, `category=work|personal|shopping|health|other`, and case-insensitive regex `search` across `title` and `description`.
- **Sorting**: Whitelists safe sort fields (`createdAt`, `updatedAt`, `dueDate`, `priority`, `title`, `completed`) and accepts `order=asc|desc`.
- **Pagination**: Computes `skip = (page - 1) * limit` (clamping `limit` between `1` and `100`), executes `Task.find(...)` and `Task.countDocuments(filter)` in parallel via `Promise.all`, and returns metadata (`page`, `limit`, `total`, `pages`).

### API Endpoints Reference
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/users/register` | Public | Register a new user and return JWT |
| `POST` | `/api/users/login` | Public | Login user and return JWT |
| `GET` | `/api/users/profile` | Private | Get authenticated user profile |
| `PUT` | `/api/users/profile` | Private | Update authenticated user name/password |
| `POST` | `/api/tasks` | Private | Create a new task |
| `GET` | `/api/tasks` | Private | List tasks with pagination, filtering, search, sorting |
| `GET` | `/api/tasks/stats` | Private | Get aggregated task statistics by status, priority, category |
| `GET` | `/api/tasks/:id` | Private | Get a single task by ID |
| `PUT` / `PATCH` | `/api/tasks/:id` | Private | Update an existing task |
| `DELETE` | `/api/tasks/:id` | Private | Delete a task |

---

## Testing Evidence

Replace `<TOKEN>` with the JWT returned from `/api/users/register` or `/api/users/login`, and `<TASK_ID>` with a created task's `_id`.

### 1. Register a User (`201 Created`)
```bash
curl -X POST http://localhost:5000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Yethendra Sai",
    "email": "yethendra@example.com",
    "password": "securePassword123"
  }'
```

### 2. Login User (`200 OK`)
```bash
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "yethendra@example.com",
    "password": "securePassword123"
  }'
```

### 3. Create a Task (`201 Created`)
```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "title": "finish week 10 mongodb assignment",
    "description": "Implement Mongoose schemas, JWT auth, and pagination",
    "priority": "high",
    "category": "work",
    "dueDate": "2027-01-18T00:00:00.000Z"
  }'
```
*Expected behavior*: The `pre('save')` hook automatically capitalizes `title` to `"Finish week 10 mongodb assignment"`.

### 4. Filter, Search, Sort & Paginate Tasks (`200 OK`)
```bash
curl "http://localhost:5000/api/tasks?page=1&limit=5&priority=high&completed=false&sortBy=dueDate&order=asc" \
  -H "Authorization: Bearer <TOKEN>"
```

### 5. Update a Task (`200 OK`)
```bash
curl -X PUT http://localhost:5000/api/tasks/<TASK_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "completed": true,
    "priority": "medium"
  }'
```

### 6. Delete a Task (`200 OK`)
```bash
curl -X DELETE http://localhost:5000/api/tasks/<TASK_ID> \
  -H "Authorization: Bearer <TOKEN>"
```

### 7. Validation & Auth Error Cases
| Test Case | Request | Expected Status & Error |
| --- | --- | --- |
| Missing JWT | `GET /api/tasks` without `Authorization` header | `401 Unauthorized` — Missing or malformed Bearer token |
| Short Title | `POST /api/tasks` with `"title": "Hi"` | `400 Bad Request` — Title must be at least 3 characters |
| Invalid Enum | `POST /api/tasks` with `"priority": "urgent"` | `400 Bad Request` — Priority must be low, medium, or high |
| Duplicate Email | `POST /api/users/register` with existing email | `409 Conflict` — An account with this email already exists |
| Invalid ObjectId | `GET /api/tasks/12345` | `400 Bad Request` — Invalid task ID format |

---

## Visual Documentation

Add your captured screenshots to a `screenshots/` folder in the repository before final submission:
1. `screenshots/mongodb-atlas-cluster.png` — MongoDB Atlas active cluster & collections view (`users` and `tasks`)
2. `screenshots/mongodb-compass.png` — MongoDB Compass showing stored documents and indexes
3. `screenshots/auth-register-login.png` — Postman/Thunder Client response showing JWT generation
4. `screenshots/task-crud-pagination.png` — Postman/Thunder Client response showing filtered & paginated tasks

---

## Author

- **Yethendra Sai Gantala**
- GitHub: [https://github.com/saigantala](https://github.com/saigantala)
- LinkedIn: [https://www.linkedin.com/in/gantala-yethendra-sai-40953b312](https://www.linkedin.com/in/gantala-yethendra-sai-40953b312)
