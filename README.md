# WAYPOINT

**A student talent and project marketplace connecting students with businesses.**

WAYPOINT helps students showcase their skills, discover real-world opportunities, build professional experience, and earn through project work. Businesses can discover emerging talent, publish projects, review applications, and collaborate with students.

## Features

### Student Platform
- Student profiles and professional portfolios
- Project discovery and applications
- Skill-based opportunity matching
- AI-assisted career and talent recommendations
- Skill Verification Arena with assessments
- Verified badges and digital certificates
- Project workspaces and milestone tracking
- Messaging and collaboration
- Earnings and invoice dashboard
- Reviews, reputation, and contribution tracking

### Business Platform
- Business profiles and onboarding
- Project and opportunity publishing
- Student discovery and talent matching
- Application and bidding management
- Hiring and project collaboration
- Milestone and deliverable management
- Business dashboard and project tracking

### Platform Features
- Student and business account roles
- Firebase Authentication
- Cloud Firestore data synchronisation
- Real-time messaging
- Notifications
- Public certificate verification
- Admin dashboard and moderation
- Reporting and user safety tools
- Responsive interface for desktop and mobile

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS 4 |
| Backend | Node.js, Express |
| Database | Firebase Cloud Firestore |
| Authentication | Firebase Authentication |
| File Storage | Firebase Storage |
| AI Integration | Google Gemini API |
| Animation | GSAP |
| Charts | Recharts |
| Icons | Lucide React |

## Getting Started

### Prerequisites

- Node.js (compatible with the installed Vite version)
- npm
- A Firebase project configured for the application

### 1. Clone the repository

```bash
git clone https://github.com/rydencrexo-stack/Waypoint-.git
cd Waypoint-
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

```env
GEMINI_API_KEY=
APP_URL=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
STRIPE_SECRET_KEY=

RESEND_API_KEY=
EMAIL_FROM=
```

These integrations are optional. Configure only the services you intend to use.

**Important:** Never commit `.env` files, API keys, private credentials, or service secrets to GitHub.

### 4. Configure Firebase

The application uses Firebase Authentication, Cloud Firestore, and Firebase Storage.

Before running the platform, ensure that:

- Firebase Authentication providers are enabled.
- Cloud Firestore is configured.
- The required Firestore security rules are deployed.
- Firebase Storage is configured if file uploads are required.
- The Firebase configuration matches your project.

Relevant configuration and rules files:

```text
firebase-applet-config.json
firestore.rules
storage.rules
```

### 5. Start the development server

```bash
npm run dev
```

The application server starts at:

```text
http://localhost:3000
```

### 6. Build the application

```bash
npm run build
```

### 7. Run TypeScript checks

```bash
npm run lint
```

## Project Structure

```text
WAYPOINT/
├── api/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── ui/
│   │   ├── AdminDashboard.tsx
│   │   ├── AuthPages.tsx
│   │   ├── BusinessDashboard.tsx
│   │   ├── StudentDashboard.tsx
│   │   ├── MessagesView.tsx
│   │   ├── SkillVerificationArena.tsx
│   │   └── CertificateVerificationPage.tsx
│   ├── data/
│   ├── lib/
│   ├── services/
│   │   ├── dataStore.tsx
│   │   ├── firebase.ts
│   │   └── themeStore.tsx
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── .gitignore
├── firebase-applet-config.json
├── firestore.rules
├── storage.rules
├── server.ts
├── package.json
└── README.md
```

## Security

WAYPOINT uses Firebase Authentication and Firestore security rules to control access to platform data.

- User roles distinguish students, businesses, and administrators.
- Private account information should remain restricted.
- Messaging data is accessible to conversation participants.
- Public certificate verification should expose only the information required to verify a credential.
- API secrets must remain server-side.

Review the Firebase security rules before deploying changes to production.

## Project Status

WAYPOINT is under active development. Features, integrations, and workflows are being tested and improved.

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your changes locally.
5. Submit a pull request with a clear description.

## Repository

GitHub: https://github.com/rydencrexo-stack/Waypoint-

---

**WAYPOINT — Discover talent. Build experience. Create opportunities.**
