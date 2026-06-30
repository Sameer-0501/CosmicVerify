# CosmicVerify ✦ Premium Stellar Coordinates Registry

CosmicVerify is a scalable, simple fullstack web application designed as a **Cosmic Credential & Identity Verification Portal** for star-explorers. It allows users to register, authenticate securely, submit astronomical coordinates, and monitor background verification tasks that match stellar data against real-world external NASA databases.

Designed with **glassmorphism** styling and premium animations, the project serves as a showcase of robust full-stack architecture, clean coding practices, and defensive software design.

---

## 🚀 Key Talking Points (How to Explain this Project)

When explaining this project (e.g., in interviews, code reviews, or presentations), highlight these core pillars:

1. **Agile & Version-Controlled History:** The project was built using **4 Agile Sprints**, with changes tracked, staged, and committed systematically using git at the end of each sprint cycle.
2. **Premium Visual Styling (Rich Aesthetics):** Developed entirely with custom **Vanilla CSS** (avoiding templated frameworks) to craft a stunning dark mode theme featuring radial star gradients, glassmorphism card components, neon glowing accents, responsive layouts, and keyframe animations.
3. **Asynchronous Background Processing (Job Queue):** Employs an asynchronous queue worker (`queue.js`) that runs concurrently. Instead of blocking the HTTP thread during coordinate validation, submissions are queued in the database and processed asynchronously.
4. **Third-Party API Integration & Caching:** Integrates today's **NASA APOD (Astronomy Picture of the Day) API** to fetch celestial evidence. The NASA responses are cached using `node-cache` (TTL: 1 hour) to ensure fast load speeds and prevent external rate-limit exhaustion.
5. **Security & Defensive Design:**
   * **Authentication:** Signed JWTs stored securely in `httpOnly` cookies.
   * **Encryption:** Safe password hashing with `bcryptjs`.
   * **Rate Limiting:** Standard IP rate limit protection (`express-rate-limit`) on all API endpoints.
   * **Validation:** Double-layer validation (interactive inline checks in client-side JS + boundary checks on server endpoints).

---

## 🛠️ Technology Stack

* **Frontend:** EJS (Embedded JavaScript) Templates, Custom CSS, Hash-Based SPA Router, Vanilla Client-Side JavaScript
* **Backend:** Node.js, Express.js
* **Database:** SQLite3 (Persisted locally in `database.db`)
* **Background Worker:** Custom Event-Loop Queue Processor
* **APIs & Middlewares:** NASA Open APIs, JWT, BcryptJS, Cookie-Parser, Morgan (combined logging), Express-Rate-Limit, Node-Cache

---

## 📁 Repository Structure

```text
CosmicVerify/
├── db.js                 # SQLite Database initialization, connection, and async query wrappers
├── server.js             # Core Express server, middlewares, auth, controllers, and REST routes
├── queue.js              # Background queue processor, NASA API connection, and node-cache
├── package.json          # Dependency packages and configuration
├── public/               # Static client assets
│   ├── css/
│   │   └── style.css     # Premium custom visual styles and variables
│   └── js/
│       └── app.js        # SPA hash router, validations, and REST API fetch client
├── views/
│   └── index.ejs         # Main server-side rendered EJS view container
├── tests/
│   └── verify.js         # End-to-end integration and async queue testing suite
└── logs/
    └── access.log        # Combined server access logs (created dynamically)
```

---

## ⚙️ How to Setup and Run

### Prerequisites
Make sure [Node.js](https://nodejs.org/) (v18+) is installed on your system.

### 1. Install Dependencies
Initialize and install required dependencies:
```bash
npm install
```

### 2. Start the Server
Run the Express application:
```bash
node server.js
```
The server will start at **[http://localhost:3000](http://localhost:3000)**.
* Logging middleware will print request logs directly to the terminal console and append logs in `logs/access.log`.
* The background worker starts automatically, printing queue sweeps to the console.

---

## 🧪 Running Automated Tests

A complete automated integration script is included. It boots a temporary server instance, registers a test pilot, sends requests to the CRUD endpoints, validates JWT authentication headers, waits for the background queue worker to verify coordinates, and checks updates and deletions.

Run the test suite:
```bash
node tests/verify.js
```

---

## ⚡ Agile Sprint History

### Sprint 1: Foundation (Tasks 1 & 2)
* Setup Express server, basic EJS pages, coordinate form inputs, client-side/server-side range validations, and in-memory temporary storage.
* *Git Commit:* `feat: init project and implement sprint 1 foundation`

### Sprint 2: UI/UX & Interactivity (Tasks 3 & 4)
* Created a custom dark-mode theme utilizing glassmorphism, responsive grid flex layouts, and keyframe transitions.
* Coded a client-side hash router (`#home`, `#verify`, `#dashboard`, `#login`, `#register`) enabling smooth page changes without reloading.
* Added a password strength analyzer showing real-time password strength colors.
* *Git Commit:* `feat: add cosmic UI styling and client-side routing`

### Sprint 3: Database & Auth (Tasks 5 & 6)
* Integrated SQLite databases, password hashing via `bcryptjs`, and session JWTs stored inside httpOnly cookie tokens.
* Developed RESTful API endpoints for user registries and submissions.
* Dynamically loaded database records on the dashboard with full asynchronous CRUD actions (Edit modal, Withdraw).
* *Git Commit:* `feat: add sqlite db, authentication, and REST API`

### Sprint 4: Expert Features (Tasks 7 & 8)
* Integrated **NASA APOD API** to verify star catalogs, caching API responses via `node-cache`.
* Programmed a background worker queue process (`queue.js`) handling asynchronous coordinate verification checks.
* Applied express rate limiters for anti-spam security, and morgan file-stream loggers writing server actions into `logs/access.log`.
* *Git Commit:* `feat: add background queue, caching, rate limiting, and NASA API integration`
