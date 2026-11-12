# Architecture & Coding Guidelines (THP Region 6 Hub)

This document defines the technical architecture, tech stack, folder structure, and strict coding conventions for the THP Region 6 Hub project. AI agents MUST adhere to these rules when generating or modifying code.

## 1. Core Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (Strict mode)
- **Database ORM:** Prisma
- **Database:** PostgreSQL
- **Authentication:** NextAuth.js (Auth.js) v4+
- **UI Framework:** MUI (Material-UI) for interactive components
- **Styling Utility:** Tailwind CSS (for layout, spacing, and typography positioning)
- **Data Fetching/State:** TanStack Query (React Query)
- **Data Tables:** TanStack Table
- **Rich Text:** TipTap
- **Command Palette:** cmdk

## 2. Project Structure (`src/` directory)

Maintain a strict separation of concerns:

```text
src/
├── actions/        # Next.js Server Actions (Database mutations) - NO API ROUTES
├── app/            # App Router (Pages, Layouts, Loading, Error boundaries)
├── components/     # Reusable React components
│   ├── layout/     # Navbars, Footers, Sidebars
│   ├── ui/         # Base UI components (Buttons, Inputs wrapper around MUI)
│   └── shared/     # Domain-specific components (e.g., PriorityBadge)
├── hooks/          # Custom React Hooks (e.g., TanStack Query wrappers)
├── lib/            # Configurations & Utilities (prisma.ts, auth.ts, utils)
├── providers/      # React Context Providers (QueryClientProvider, ThemeProvider)
└── types/          # Global TypeScript interfaces and Zod schemas
```

## 3. Strict Coding Conventions

### 3.1. Next.js App Router Paradigms

- **Default to Server Components:** All components in `src/app/` MUST be Server Components by default.
- **Client Components ('use client'):** Push Client Components to the leaves of the component tree. Only use `'use client'` when you need interactivity (hooks, state, event listeners, MUI interactive components).
- **Data Fetching:**
  - Fetch initial data on the server in Server Components.
  - Use **TanStack Query** inside Client Components for client-side fetching, caching, and real-time updates (like the Acknowledgement system).
- **Mutations (Server Actions):** NEVER use `/app/api/...` route handlers for internal database mutations. Always use **Server Actions** (`"use server"`) placed inside `src/actions/`.

### 3.2. UI & Styling (MUI + Tailwind)

- **MUI for Primitives:** Use MUI for complex interactive components (Select, Dialog, Data Grid equivalents).
- **Tailwind for Layout:** Use Tailwind CSS classes for margins, paddings, flexbox, grid, and responsive layouts.
- **Design System adherence:** When applying colors, typography, or border-radius, you MUST reference the values defined in `design.md`.

### 3.3. Database & Prisma

- Always use the Prisma client instantiated in `src/lib/prisma.ts`.
- Treat the `schema.prisma` as the single source of truth for database models.
- **Soft Deletes:** For documents and news, NEVER perform a hard `DELETE`. Always perform an `UPDATE` to set `deleted_at = new Date()`.

### 3.4. Authentication & Authorization (RBAC)

- **Session Retrieval:** Use `getServerSession` in Server Components/Actions and `useSession` in Client Components.
- **Role Verification:** Always verify the user's `role` (Admin, Department User, Local PO User) inside **Server Actions** before allowing database modifications. Do not trust client-side validation alone.
- **Department Isolation:** When a Department User fetches data, always filter by their `department_id`.

## 4. Specific Feature Guidelines

- **Omni-Search (`cmdk`):** Needs to be a global Client Component mounted in the root layout, triggered by `Ctrl+K`.
- **File Uploads:** Files (for Documents) should be handled via multipart form data in Server Actions or a dedicated upload utility, saving the path/URL to PostgreSQL.
- **Rich Text (`TipTap`):** Store the rich text output as HTML string in the `content` field of the database.

## 5. Agent Instructions

When asked to build a feature:

1. Read the exact requirements from `function.md`.
2. Check the UI/UX rules from `design.md`.
3. Check the database relationships in `database.md` (or `schema.prisma`).
4. Write the code following this `architecture.md`.
