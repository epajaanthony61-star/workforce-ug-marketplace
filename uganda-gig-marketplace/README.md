# Uganda Gig Economy Marketplace

A comprehensive marketplace platform connecting verified blue-collar workers (plumbers, mechanics, tailors, electricians) with residential and commercial clients in Uganda.

## Features

### Core Functionality
- **Phone Number Verification** - OTP-based authentication via SMS
- **National ID (NIN) Verification** - Integration with Uganda National ID system
- **Work Portfolio Uploads** - Image galleries showcasing worker projects
- **Location-Based Matching** - GPS-powered worker-job matching using Haversine formula
- **User Reviews & Ratings** - 5-category weighted rating system with time-decay algorithm
- **Mobile Money Escrow** - Milestone-based payments via MTN/Airtel Mobile Money

### Technical Highlights
- JWT-based authentication
- Geospatial queries with MongoDB
- Real-time OTP verification
- Secure payment escrow system
- Fraud detection for reviews
- Rate limiting and security headers

## Project Structure

```
uganda-gig-marketplace/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Business logic
│   │   ├── models/           # Mongoose schemas
│   │   ├── routes/           # API endpoints
│   │   ├── middleware/       # Auth, validation
│   │   ├── services/         # External integrations
│   │   ├── utils/            # Helpers, logger
│   │   └── server.js         # Express app entry
│   ├── tests/
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI
│   │   ├── pages/            # Route pages
│   │   ├── services/         # API client
│   │   ├── hooks/            # Custom hooks
│   │   └── context/          # React context
│   ├── public/
│   └── package.json
└── docs/
    └── API_SCHEMA.md         # Complete API documentation
```

## Quick Start

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your credentials

# Start development server
npm run dev

# Server runs on http://localhost:5000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
echo "REACT_APP_API_URL=http://localhost:5000/api/v1" > .env

# Start development server
npm start

# App runs on http://localhost:3000
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register/worker` - Register new worker
- `POST /api/v1/auth/register/client` - Register new client
- `POST /api/v1/auth/verify-phone` - Verify phone with OTP
- `POST /api/v1/auth/resend-otp` - Resend OTP code

### Jobs
- `POST /api/v1/jobs` - Create job post
- `GET /api/v1/jobs` - List jobs with filters
- `GET /api/v1/jobs/:id/matches` - Get matched workers
- `POST /api/v1/jobs/:id/apply` - Apply to job

### Ratings
- `POST /api/v1/jobs/:id/rating` - Submit review
- `GET /api/v1/workers/:id/ratings` - Get worker ratings

## Technology Stack

### Backend
- Node.js + Express
- MongoDB + Mongoose
- JWT for authentication
- Winston for logging
- Helmet + CORS + Rate Limiting

### Frontend
- React 18
- Redux Toolkit
- Tailwind CSS
- Mapbox GL
- Formik + Yup

### Integrations
- MTN/Airtel Mobile Money APIs
- Africa's Talking (SMS)
- Uganda NIN Verification API
- Cloudinary (image storage)

## Rating Algorithm

The platform uses a sophisticated rating system:

```javascript
// Weighted calculation
Overall = (Quality × 0.35) + (Punctuality × 0.20) + 
          (Professionalism × 0.20) + (Value × 0.15) + 
          (Communication × 0.10)

// Time-decay factor
Weight = e^(-age_in_days / 365)
Final_Rating = Σ(rating × weight) / Σ(weight)
```

## Location Matching

Workers are matched to jobs based on:
- Distance (40 points max)
- Skills match (30 points max)
- Rating score (20 points max)
- Availability (10 points max)

## Security Features

- AES-256 encryption for NIN data
- JWT token authentication
- Rate limiting (100 req/15min)
- Input validation with express-validator
- HTTPS enforcement
- CORS policies
- Payment fraud detection

## License

MIT

## Support

For issues or questions, please contact the development team.
