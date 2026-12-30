# WAYPOINT

**Discover talent. Build experience. Create opportunities.**

WAYPOINT is a student talent and project marketplace connecting students with businesses. It helps students showcase their skills, discover real-world opportunities, build professional experience, and earn through project work.

Businesses can discover emerging talent, publish projects, review applications, hire students, and collaborate through a unified platform.

---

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
- Responsive desktop and mobile interface

---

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

---

## Getting Started

### Prerequisites

- Node.js compatible with the project's Vite version
- npm
- A configured Firebase project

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

These integrations are optional. Configure only the services required for your development environment.

**Important:** Never commit `.env` files, API keys, private credentials, or service secrets to GitHub.

### 4. Configure Firebase

WAYPOINT uses Firebase Authentication, Cloud Firestore, and Firebase Storage.

Before running the platform, ensure that:

- Firebase Authentication providers are enabled.
- Cloud Firestore is configured.
- Required Firestore security rules are deployed.
- Firebase Storage is configured if file uploads are required.
- Firebase configuration matches your project.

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

The application is configured to run at:

```text
http://localhost:3000
```

### 6. Build the application

```bash
npm run build
```

### 7. Run project checks

```bash
npm run lint
```

---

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

---

## Security

Security and user privacy are important to WAYPOINT.

- User roles distinguish students, businesses, and administrators.
- Private account information must remain restricted.
- Messaging data should only be accessible to authorised conversation participants.
- Public certificate verification should expose only the information necessary to verify a credential.
- API secrets must remain server-side.
- Firebase security rules must be reviewed before production deployment.

For security concerns, please refer to [SECURITY.md](SECURITY.md).

---

## Project Status

WAYPOINT is under active development. Features, integrations, and workflows are continuously being developed, tested, and improved.

Some features and integrations may still be in progress.

---

## Contributing

We welcome contributions from developers, designers, testers, and documentation contributors.

Whether you want to fix a bug, improve the interface, introduce a feature, or improve documentation, your contribution is appreciated.

### How to Contribute

1. Fork the repository.
2. Clone your fork.
3. Create a new feature or fix branch.
4. Make your changes following the project's development guidelines.
5. Test your changes locally.
6. Commit and push your changes.
7. Open a pull request against the original repository's `main` branch.

For complete instructions, read **[CONTRIBUTING.md](CONTRIBUTING.md)**.

### Community Guidelines

All contributors are expected to maintain a respectful, inclusive, and professional environment.

Please read our **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** before participating.

### Reporting Bugs and Requesting Features

- Check existing GitHub issues before opening a new one.
- Provide clear reproduction steps when reporting bugs.
- Explain the problem and proposed solution when requesting features.

---

## Repository

**GitHub:** [rydencrexo-stack/Waypoint-](https://github.com/rydencrexo-stack/Waypoint-)

**Contribution Guidelines:** [CONTRIBUTING.md](CONTRIBUTING.md)

**Code of Conduct:** [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

**Security Policy:** [SECURITY.md](SECURITY.md)

---

<p align="center">

**WAYPOINT**

*Discover talent. Build experience. Create opportunities.*

</p>
