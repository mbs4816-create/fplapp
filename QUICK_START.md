# FPL App - Quick Start Guide

## ✅ Currently Running

Your full stack is now running with:

- **Frontend**: http://localhost:3000 (React + Vite)
- **API**: http://localhost:3001 (Hono.js)
- **Database**: localhost:5433 (PostgreSQL in Docker)
- **Cache**: localhost:6380 (Redis in Docker)

## 🎯 How to Use

### 1. Access the App
Open Chrome and go to: **http://localhost:3000**

You should see the **Login page** (not stuck on loading anymore!)

### 2. Register a New User
- Click "Create Account" 
- Fill in: Email, Password, Name
- Click "Register"

### 3. Explore the App
Once logged in, you can access:

- **Dashboard** - Overview with stats (mock data)
- **Players** - Browse all players with filters
- **Squad Builder** - Build your 15-player squad
- **Transfer Optimizer** - AI suggestions (Plus tier)
- **Template Analysis** - Top 10k ownership (Plus tier)
- **Simulation** - Monte Carlo predictions (Elite tier)
- **Fixtures** - Fixture difficulty ratings
- **Subscription** - Upgrade plans

### 4. Test Different Tiers
The UI will show tier-gated features:
- **Free** - Basic features available
- **Plus** ($4.99/mo) - Transfer optimizer, template analysis
- **Elite** ($9.99/mo) - Monte Carlo simulations, API access

## 🔧 Troubleshooting

### "Stuck on Loading"
✅ **Fixed!** - Changed initial `isLoading: false` in auth store

### "Cannot connect to API"
- Check API is running on port 3001
- Verify `.env.local` has `VITE_API_URL=http://localhost:3001`

### "Login doesn't work"
- Database might be empty (no users yet)
- Register a new account first
- Check API logs for errors

### "Features show fake data"
- Expected! Workers aren't running yet
- FPL data needs to be scraped
- Pages use mock data for UI preview

## 📦 Database Setup (Optional)

To get real data, you need to run migrations:

```bash
cd packages/database
pnpm migrate
```

Then start the workers to scrape data:
```bash
cd apps/workers
# Fix Redis URL first, then:
pnpm dev
```

## 🐳 Docker Services

Stop services:
```bash
docker compose -f docker-compose.dev.yml down
```

Restart services:
```bash
docker compose -f docker-compose.dev.yml up -d
```

View logs:
```bash
docker compose -f docker-compose.dev.yml logs -f
```

## 🎨 UI Components Built

All pages are complete with:
- TailwindCSS styling
- Dark theme (FPL green accents)
- Responsive design
- Loading states
- Error handling
- Mock data for preview

## 🚀 Next Steps

1. ✅ App is accessible at localhost:3000
2. Register a user account
3. Explore the UI
4. (Optional) Set up migrations for real data
5. (Optional) Configure Stripe for payments
6. (Optional) Run workers for data scraping

Enjoy exploring your FPL Intelligence platform! 🏆
