# FPL Intelligence App

A comprehensive Fantasy Premier League analytics platform with AI-powered predictions, transfer optimization, and Monte Carlo simulations.

## Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS, React Query, Zustand
- **Backend**: Hono.js, Node.js, TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Queue**: BullMQ with Redis
- **ML Models**: Expected Minutes, Expected Points, BPS Prediction
- **Payments**: Stripe Subscriptions
- **Deployment**: Docker & Docker Compose

## Quick Start (Development)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Build Packages

```bash
pnpm --filter @fplapp/types build
pnpm --filter @fplapp/database build
```

### 3. Start Infrastructure (PostgreSQL & Redis)

```bash
docker compose -f docker-compose.dev.yml up -d
```

### 4. Run Database Migrations

```bash
cd packages/database
pnpm migrate
```

### 5. Start Services

**Terminal 1 - API Server:**
```bash
cd apps/api
pnpm dev
```

**Terminal 2 - Workers:**
```bash
cd apps/workers
pnpm dev
```

**Terminal 3 - Frontend:**
```bash
cd apps/web
pnpm dev
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **API**: http://localhost:8080
- **PostgreSQL**: localhost:5433
- **Redis**: localhost:6380

## Docker Compose (Full Stack)

To run everything in Docker:

```bash
# Build all services
docker compose build

# Start all services
docker compose up -d

# View logs
docker compose logs -f

# Stop all services
docker compose down
```

Access at http://localhost

## Environment Variables

Copy `.env.example` to `.env` and configure:

- Database credentials
- Stripe API keys
- JWT secret
- API URLs

## Project Structure

```
fplapp/
├── apps/
│   ├── api/          # Hono REST API
│   ├── workers/      # BullMQ background jobs
│   └── web/          # React frontend
├── packages/
│   ├── database/     # Drizzle ORM schema & migrations
│   └── types/        # Shared TypeScript types
└── docker-compose.yml
```

## Features

### Free Tier
- Player stats & analysis
- Fixture difficulty ratings
- Squad builder
- Basic expected points (3 players/day limit)

### Plus Tier ($4.99/mo)
- Unlimited expected points
- Transfer optimizer with AI suggestions
- Template analysis (top 10k ownership)
- Full news aggregation
- xG & advanced stats
- Odds integration

### Elite Tier ($9.99/mo)
- Everything in Plus
- Monte Carlo season simulations
- Rank probability projections
- Optimal chip timing analysis
- API access
- Priority support

## API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/players` - Get all players
- `GET /api/fixtures` - Get fixtures
- `GET /api/expected-points/top` - Top picks by xPts
- `POST /api/subscription/checkout` - Create Stripe checkout
- `POST /webhooks/stripe` - Stripe webhooks

## Background Jobs

- FPL API scraper (hourly)
- xG scraper - Understat & FBRef (daily)
- Odds scraper (every 6 hours)
- News scraper - BBC, Sky Sports, Guardian (hourly)
- Expected Minutes model runner (daily)
- Expected Points model runner (hourly)
- BPS prediction model runner (weekly)

## License

MIT
