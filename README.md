# FreightFlow

A full-stack logistics and shipment management dashboard built with React and GraphQL. Track shipments, manage carriers, flag issues, and monitor delivery status — all from a clean, responsive interface.

![FreightFlow Dashboard](screenshot.png)

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4
- **Backend:** Apollo Server 5 (Vercel Serverless Functions)
- **API:** GraphQL
- **Database:** MongoDB Atlas (Mongoose 9)
- **Auth:** JWT with role-based access control

## Features

- JWT authentication with admin and employee roles
- Dashboard with real-time shipment stats
- Shipments list with grid (table) and tile (card) view toggle
- Filter by status, carrier, and priority
- Sortable columns and paginated results
- Shipment detail modal with status timeline
- Create, edit, and delete shipments (admin)
- Flag/unflag shipments with reasons (all users)
- Full-text search by tracking number or shipper
- Dark/light mode toggle (persisted)
- Responsive design with mobile sidebar

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas cluster (or local MongoDB)

### Setup

```bash
# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `.env` with your values:

```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/freightflow
JWT_SECRET=your-secret-key
```

### Seed the Database

```bash
npm run seed
```

### Run Locally

```bash
# Terminal 1 — API server
npm run dev:api

# Terminal 2 — Frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Demo Credentials

| Role     | Email              | Password     |
|----------|--------------------|--------------|
| Admin    | admin@tms.com      | admin123     |
| Employee | employee@tms.com   | employee123  |

Admin has full CRUD access. Employee can view and flag shipments only.

## Deployment

Deployed on Vercel. The GraphQL API runs as a serverless function at `/api/graphql`.

## Live Demo

[View Live App](https://freight-flow-app.vercel.app/)

## License

MIT
