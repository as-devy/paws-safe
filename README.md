# Paws Safe

![Paws Safe dog](public/imgs/paws-safe.png)

Paws Safe is a peer-to-peer platform that connects pets with people who want to adopt or foster them.

## Main Features

### Public browsing

- Home page with featured urgent listings, site statistics, a “how it works” section, donation information, and contact form.
- Separate adoption and foster listing pages.
- Filtering by listing type, country, and pet category.
- Pet detail pages with photos, descriptions, care information, location, poster details, and request actions.
- Public poster profiles showing their available listings.
- Public contact, terms, and donation sections.
- Light and dark theme support.

### Accounts and authentication

- Email and password registration and login.
- Google OAuth sign-in.
- Email verification through Supabase Auth.
- Profile completion for required information such as phone number, country, and city.
- Verification-aware access control for requests, profiles, posting, and messaging.
- Secure password hashing with bcrypt.

### Pet listings

- Owners can create, edit, and manage adoption or foster listings.
- Multi-step listing form for pet information, location, care details, and contact information.
- Support for emergency listings.
- Pet photo uploads hosted through ImgBB.
- Owners can view and manage requests received for their listings.
- Users can manage their own listings from their profile.

### Adoption and foster requests

- Structured request questionnaire covering household information, other pets, experience, finances, and foster duration.
- One request per user for each pet.
- Owners can approve or decline requests.
- Requesters can withdraw pending requests.
- Approving a request marks the pet as matched and rejects other pending requests.
- Poster email and phone number remain private until the owner or an approved requester is allowed to view them.

### Messaging

- Direct chat between pet owners and interested users.
- Conversations can be opened from pet listings, public profiles, requests, and the inbox.
- Message history is retained per conversation and can optionally be connected to a pet listing.
- Inbox and chat updates are refreshed automatically.
- Opening a conversation marks related message notifications as read.

### Notifications

- Notifications for new requests, approvals, declined requests, and messages.
- Header notification bell with unread count.
- Real-time notification updates through server-sent events with polling fallback.
- Mark individual notifications or all notifications as read.
- Clear all notifications.
- Optional sound alert for new unread notifications.

### Administration

- Role-protected admin dashboard.
- Dashboard statistics for users and pet listings.
- Searchable user and pet management tables.
- Admin listing view, edit, and delete controls.
- Admin user editing, including role and email verification status.
- User deletion safeguards that prevent deleting yourself or the last administrator.

## Technologies Used

| Category | Technologies | Use |
| --- | --- | --- |
| Framework | Next.js 16, React 19 | Full-stack application, routing, server-rendered pages, server actions, and route handlers |
| Language | TypeScript | Application development and type safety |
| Styling | Tailwind CSS 4, CSS Modules/files | Layout, responsive styling, forms, and themes |
| Database | PostgreSQL via Supabase | Stores users, pets, requests, messages, and notifications |
| ORM | Prisma 7, `@prisma/adapter-pg` | Database models and queries |
| Authentication | Auth.js 5 / NextAuth, Google OAuth | Sessions, credentials login, and Google sign-in |
| Email verification | Supabase Auth, `@supabase/supabase-js` | Signup confirmation and verification email flows |
| Validation | Zod | Validation for accounts, listings, requests, and admin updates |
| Password security | bcrypt | Password hashing and comparison |
| Messaging and updates | Server-Sent Events, PostgreSQL `LISTEN/NOTIFY`, `pg` | Live notification delivery and chat refreshes |
| Icons | lucide-react | Interface icons |
| Images | ImgBB HTTP API | Pet photo hosting |
| Fonts | Google Fonts: Nunito and Outfit | Interface typography |
| Development tools | ESLint, PostCSS, Tailwind CSS | Code quality and CSS processing |

## Getting Started

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in the values (see `supabase/README.md` for the database and optional demo data).
3. Start the dev server: `npm run dev`
4. Check code quality: `npm run lint`

Email confirmation is on by default. Set `REQUIRE_EMAIL_VERIFICATION=false` to let new accounts
sign in immediately, with no confirmation email sent.

Never commit `.env` or real credentials. Demo accounts from `npm run seed` use a password you set in `SEED_PASSWORD` or one generated for that run.
