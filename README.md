# Writely — *Your Words. Your World.*

A modern, full-stack editorial blogging platform built with React, TypeScript, Tailwind CSS, TipTap, Node.js, Express, and MongoDB/Mongoose.

## Features

- **Authentication & Security:** JWT stored in HTTP-only cookies, `bcrypt` password hashing, Zod validation, dual-layer XSS sanitization (`sanitize-html` + `DOMPurify`), Helmet, CORS, rate limiting, and backend RBAC/ownership checks.
- **Editorial Reading Experience:** Featured story hero, trending ranking, latest feed with pagination/load more, category and tag filtering, multi-field search (title, content, tags, author), comfortable serif typography, share links, and related articles.
- **Writer Studio & TipTap Editor:** Distraction-free rich-text editor with headings, bold/italic/underline, lists, blockquotes, code blocks, alignment, hyperlinks, inline & cover image uploads (Cloudinary with automatic local `/uploads` fallback), reading time estimation, live preview, drafts, and publishing.
- **Community Engagement:** Nested comments & replies, edit/delete own comments, comment likes, reporting for moderation, duplicate-free article likes and bookmarks enforced by MongoDB compound unique indexes.
- **User Profiles & Dashboard:** Public author profiles with bio, social links, stats, and published posts; private dashboard for post/draft management, bookmarks, and profile settings.
- **Admin Dashboard:** Recharts analytics (publishing velocity, status donut, category breakdown), user search & suspension/reactivation, featured post curation & deletion, comment moderation queue, and full category CRUD.

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Radix/Shadcn UI, React Router, Axios, Zustand, React Hook Form, Zod, TipTap, Recharts, Sonner, Lucide React.
- **Backend:** Node.js, Express, TypeScript, Mongoose, JWT, bcryptjs, Zod, Multer, Cloudinary, sanitize-html, Helmet, express-rate-limit.
- **Database:** MongoDB (6 collections: `users`, `posts`, `comments`, `categories`, `likes`, `bookmarks`).

## Quick Start

### 1. Environment Variables

Copy `.env.example` into `server/.env` and set your MongoDB URI and JWT secret:

```bash
cp .env.example server/.env
```

Optional Cloudinary variables enable cloud image uploads. When omitted, uploaded images are stored locally under `server/uploads/` and served at `/uploads`.

### 2. Install Dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 3. Seed MongoDB (Optional Sample Content)

Ensure MongoDB is running (local or Atlas URI in `server/.env`), then run:

```bash
npm run seed
```

Seeded accounts:
- **Admin:** `admin@writely.io` / `AdminPassword123!`
- **Writer:** `marcus@writely.io` / `WriterPassword123!`

### 4. Run in Development

In two terminals:

```bash
npm run dev:server   # API at http://localhost:5000
npm run dev:client   # App at http://localhost:5173 (proxies /api and /uploads)
```

### 5. Production Build

```bash
npm run build
```

## REST API Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Users:** `GET /api/users/:username`, `PUT /api/users/profile`, `GET /api/users/:username/posts`
- **Posts:** `GET /api/posts`, `GET /api/posts/featured`, `GET /api/posts/trending`, `GET /api/posts/search`, `GET /api/posts/my`, `GET /api/posts/id/:id`, `GET /api/posts/:slug`, `POST /api/posts`, `PUT /api/posts/:id`, `DELETE /api/posts/:id`, `POST /api/posts/upload`
- **Comments:** `GET|POST /api/posts/:postId/comments`, `PUT|DELETE /api/comments/:id`, `POST /api/comments/:id/replies`, `POST|DELETE /api/comments/:id/like`, `POST /api/comments/:id/report`
- **Likes & Bookmarks:** `POST|DELETE /api/posts/:postId/like`, `GET /api/bookmarks`, `POST|DELETE /api/bookmarks/:postId`
- **Categories:** `GET /api/categories`, `GET /api/categories/:slug`, `POST /api/categories`, `PUT|DELETE /api/categories/:id`
- **Admin:** `GET /api/admin/dashboard`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/posts`, `PATCH /api/admin/posts/:id/featured`, `DELETE /api/admin/posts/:id`, `GET /api/admin/comments`, `PATCH /api/admin/comments/:id/dismiss-report`, `DELETE /api/admin/comments/:id`
