# Aawash — Frontend Client

React + Tailwind CSS frontend for the **Aawash** rental platform, with dedicated workspaces for **Tenants**, **Property Owners (Landlords)**, and **Administrators**.

Backend repository: https://github.com/trevorlmak/Aawash

---

## Features

- **Role-Based Workspaces & Protected Routes**: Separate navigation bars, dashboards, and route guards for `tenant`, `landlord`, and `admin` accounts.
- **Tenant Experience**:
  - Browse & filter listings by city, area/keyword, property type, bedrooms, furnishing, budget range, amenities, and **Sort** (`Newest`, `Price: Low to High`, `Price: High to Low`, `Bedrooms: Most First` — powered by backend Merge Sort & Binary Search).
  - Rich property details page with photo gallery, video walkthrough (YouTube or uploaded video), 360° virtual tour, embedded map, verified owner badge, and step-by-step progress guide.
  - Schedule physical visits, apply to book, pay via **Khalti Sandbox v2**, sign digital rental agreements, and view printable receipts & move-in details.
  - Live Tenant Dashboard showing active visits, active bookings, and unread messages.
- **Property Owner (Landlord) Workspace**:
  - Dedicated workspace (`Dashboard`, `Properties`, `Visits`, `Bookings`, `Tenants`, `Earnings`, `Chat`).
  - Owner identity verification upload & contact info management.
  - **List Your Property** form with map picker, amenities, up to 5 photos, video file/URL, optional 360° tour URL, and admin verification submission (or save as draft).
  - Approve/complete visits, accept/reject bookings, manage active tenants & monthly rent ledger, configure Khalti payout account, and track earnings/payout releases.
- **Admin Control Center (`/admin/dashboard`)**:
  - 7-tab panel: **Overview** (live KPIs & queues), **Properties** (preview modal, approve/reject, hide/show, delete), **Identities**, **Users**, **Bookings** (inspect modal), **Visits**, and **Payouts** (release with reference).
- **Real-Time Messaging & Notifications**: Persistent Socket.IO chat with direct `/chat?user=<id>` buttons across listings/bookings/visits/tenants, online indicators, unread badges, search, and Sent/Delivered/Read receipts.

---

## Prerequisites

- **Node.js** 18+
- **npm** 9+
- Running **Aawash backend** on `http://localhost:5000` (https://github.com/trevorlmak/Aawash)

---

## Setup on a New Machine

1. **Clone the repository**
   ```bash
   git clone https://github.com/trevorlmak/aawash_client.git
   cd aawash_client
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Verify backend API URL**
   Check [src/utils/api.js](src/utils/api.js) — it defaults to:
   ```js
   const API = "http://localhost:5000/api";
   ```
   Update it if your backend runs on a different host/port.

4. **Start the development server**
   ```bash
   npm start
   ```
   Opens at `http://localhost:3000`.

5. **Production build**
   ```bash
   npm run build
   ```
   Generates an optimized bundle inside `build/`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Starts the React dev server on port `3000` |
| `npm run build` | Builds the production bundle to `build/` |
| `npm test` | Launches the Jest test runner |

---

## Main Routes

| Route | Role | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/room`, `/room/:id` | Public | Browse listings & property details |
| `/map` | Public | Interactive Leaflet map view |
| `/login`, `/register` | Public | Authentication & email OTP signup |
| `/profile`, `/profile/edit` | Authenticated | Profile, contact info & owner ID verification |
| `/chat` | Authenticated | Real-time Socket.IO messaging (`?user=<id>` opens a direct thread) |
| `/tenant/dashboard`, `/tenant/visits`, `/tenant/bookings` | Tenant | Tenant workspace |
| `/landlord/dashboard`, `/landlord/add-room`, `/landlord/my-rooms`, `/landlord/edit-room/:roomId`, `/landlord/visits`, `/landlord/bookings`, `/landlord/tenants`, `/landlord/earnings` | Landlord | Landlord workspace |
| `/admin/dashboard` | Admin | Full Admin Control Center |
| `/pay/:bookingId`, `/agreement/:bookingId`, `/move-in/:bookingId` | Tenant / Landlord | Khalti checkout/receipt, agreement signing, move-in details |

---

## Demo Accounts & Khalti Sandbox

If using the seeded development database:
- **Tenant**: `bimal.tenant@example.com` / `testpass123`
- **Landlord**: `ram.landlord@example.com` / `testpass123`
- **Admin**: `admin@aawash.com` *(configured separately)*

For **Khalti Sandbox** testing (once `KHALTI_SECRET_KEY` is configured on the backend):
- Test IDs: `9800000000` – `9800000005`
- MPIN: `1111`
- OTP: `987654`

---

## Tech Stack

- **React 19** + **React Router 7**
- **Tailwind CSS 3** + **Framer Motion** + **Lucide Icons**
- **Leaflet / React-Leaflet** (interactive maps)
- **Socket.IO Client** (real-time chat & notifications)
- **Swiper** (image carousels) + **React Hot Toast** (toasts)
