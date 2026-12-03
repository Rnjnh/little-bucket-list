# Little Bucket List

> **Dream a little. Do a little. Remember it forever.**

A full-stack, luxury Pinterest-inspired digital planner, bucket-list tracker, travel organizer, and personal memory scrapbook built with **React + TypeScript + Tailwind CSS** and **Django + Django REST Framework + JWT**.

---

## Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React, React Hook Form, Zod, Recharts, `@dnd-kit`, `jsPDF`, Axios
- **Backend:** Python, Django 5.2, Django REST Framework, SimpleJWT, `django-filter`, `django-cors-headers`, Pillow
- **Database:** PostgreSQL (via `DATABASE_URL`) or SQLite for local development
- **Testing:** Django `TestCase` / DRF `APIClient` + Vitest / React Testing Library

---

## Project Structure

```text
Little Bucket List/
├── backend/
│   ├── config/              # Django settings, URLs, WSGI/ASGI
│   ├── apps/
│   │   ├── accounts/        # Custom User, Profile, Preferences, JWT Auth, Backup/Restore
│   │   ├── bucketlists/     # BucketList, BucketListItem, Category, Tag, Achievements, Dashboard
│   │   ├── inspiration/     # Collections, Ideas, Wishlist/SavedIdea
│   │   ├── planner/         # CalendarEvent, TravelPlan, Destinations, Activities, Packing
│   │   ├── memories/        # Memory, MemoryPhoto (Polaroid & Timeline)
│   │   ├── social/          # SharedList, Public Profiles, Notifications, Reports
│   │   └── core/            # Landing Content, Global Search, Newsletter, Admin Console & Audit Logs
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with automatic JWT refresh
│   │   ├── components/      # BrandLogo, DashboardLayout, DreamFormModal, ProgressRing, etc.
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── pages/           # Landing, Auth, Dashboard, BucketList, Explore, Planner, Travel, Memories, Admin
│   │   └── utils/           # PDF export helper
│   └── package.json
└── README.md
```

---

## Installation & Setup

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

#### Environment Variables (`backend/.env`)

- `SECRET_KEY`: Django secret key
- `DEBUG`: `True` for local development
- `ALLOWED_HOSTS`: `localhost,127.0.0.1`
- `CORS_ALLOWED_ORIGINS`: `http://localhost:5173,http://127.0.0.1:5173`
- `DATABASE_URL`: Optional PostgreSQL connection string (e.g. `postgres://user:pass@localhost:5432/little_bucket_list`). Leave empty to use SQLite (`db.sqlite3`).
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`: Optional SMTP credentials (uses console email backend when empty).
- `GOOGLE_CLIENT_ID`: Optional Google OAuth Client ID.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Optional Cloudinary credentials.

#### Database Migrations & Seed Data

```powershell
python manage.py makemigrations
python manage.py migrate
python manage.py seed_data
```

This creates:
- 12 predefined categories, 7 achievements, 6 inspiration collections, curated ideas, FAQs, and testimonials
- **Demo User:** `dreamer@littlebucketlist.app` / `Dreamer123!`
- **Admin User:** `admin@littlebucketlist.app` / `Admin123!`

To create an additional admin account:
```powershell
python manage.py createsuperuser
```

#### Run Backend Server

```powershell
python manage.py runserver 8000
```

---

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` and `/media` requests to `http://127.0.0.1:8000`.

---

## Running Tests

### Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py test apps.core.tests
```

### Frontend Tests & Build
```powershell
cd frontend
npm test
npm run build
```
