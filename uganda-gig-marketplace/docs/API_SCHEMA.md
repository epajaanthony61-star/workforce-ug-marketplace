# Uganda Gig Economy Marketplace - API Schema & Technical Design

## Overview
A marketplace connecting verified blue-collar workers (plumbers, mechanics, tailors, electricians) with clients in Uganda. Key features include NIN verification, GPS-based matching, portfolio uploads, reviews, and Mobile Money escrow payments.

---

## 1. User Onboarding API Schema

### 1.1 Worker Registration
**Endpoint:** `POST /api/v1/auth/register/worker`

**Request Body:**
```json
{
  "phone_number": "+256701234567",
  "full_name": "John Mukasa",
  "national_id_number": "CF123456789012",
  "date_of_birth": "1990-05-15",
  "gender": "male",
  "skills": ["plumbing", "pipe_repair", "water_heater_installation"],
  "location": {
    "latitude": 0.3476,
    "longitude": 32.5825,
    "address": "Kampala, Nakawa Division",
    "district": "Kampala"
  },
  "hourly_rate": 15000,
  "currency": "UGX",
  "availability": "full_time",
  "portfolio_images": [
    {
      "url": "https://storage.example.com/portfolio/img1.jpg",
      "caption": "Bathroom pipe installation in Kololo",
      "uploaded_at": "2024-01-15T10:30:00Z"
    }
  ],
  "mobile_money_number": "+256701234567",
  "mobile_money_provider": "MTN"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Worker registration initiated. OTP sent for phone verification.",
  "data": {
    "user_id": "usr_7k8m9n0p1q2r3s4t",
    "phone_number": "+256701234567",
    "verification_status": "pending_phone",
    "nin_verification_status": "pending",
    "profile_completion": 85,
    "next_steps": ["verify_phone", "upload_nin_document", "complete_profile"]
  }
}
```

### 1.2 Client Registration
**Endpoint:** `POST /api/v1/auth/register/client`

**Request Body:**
```json
{
  "phone_number": "+256772345678",
  "full_name": "Sarah Namukwaya",
  "user_type": "residential",
  "location": {
    "latitude": 0.3136,
    "longitude": 32.5811,
    "address": "Entebbe Road, Kampala",
    "district": "Kampala"
  },
  "preferred_contact_method": "phone_call"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Client registration successful. OTP sent for verification.",
  "data": {
    "user_id": "usr_5a6b7c8d9e0f1g2h",
    "phone_number": "+256772345678",
    "verification_status": "pending_phone",
    "profile_completion": 70
  }
}
```

### 1.3 Phone Number Verification (OTP)
**Endpoint:** `POST /api/v1/auth/verify-phone`

**Request Body:**
```json
{
  "phone_number": "+256701234567",
  "otp_code": "123456"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Phone number verified successfully",
  "data": {
    "user_id": "usr_7k8m9n0p1q2r3s4t",
    "verification_status": "phone_verified",
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "dGhpcyBpcyBhIHJlZnJlc2ggdG9rZW4..."
  }
}
```

### 1.4 National ID (NIN) Verification
**Endpoint:** `POST /api/v1/verification/nin`

**Request Body:**
```json
{
  "user_id": "usr_7k8m9n0p1q2r3s4t",
  "national_id_number": "CF123456789012",
  "nin_document_image_front": "https://storage.example.com/nin/front.jpg",
  "nin_document_image_back": "https://storage.example.com/nin/back.jpg",
  "selfie_with_nin": "https://storage.example.com/nin/selfie.jpg"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "NIN verification submitted for processing",
  "data": {
    "verification_id": "ver_3x4y5z6a7b8c9d0e",
    "nin_verification_status": "processing",
    "estimated_completion": "2024-01-16T14:00:00Z"
  }
}
```

---

## 2. Job Posting API Schema

### 2.1 Create Job Post
**Endpoint:** `POST /api/v1/jobs`

**Request Body:**
```json
{
  "client_id": "usr_5a6b7c8d9e0f1g2h",
  "title": "Fix leaking bathroom pipes",
  "description": "Water leakage in the main bathroom pipe. Need urgent repair.",
  "category": "plumbing",
  "subcategories": ["pipe_repair", "leak_detection"],
  "job_type": "one_time",
  "budget": {
    "amount": 50000,
    "currency": "UGX",
    "negotiable": true
  },
  "location": {
    "latitude": 0.3136,
    "longitude": 32.5811,
    "address": "Entebbe Road, Kampala",
    "district": "Kampala",
    "radius_km": 5
  },
  "urgency": "high",
  "preferred_start_date": "2024-01-17T09:00:00Z",
  "images": [
    "https://storage.example.com/jobs/leak_photo1.jpg",
    "https://storage.example.com/jobs/leak_photo2.jpg"
  ],
  "milestones": [
    {
      "title": "Diagnosis and parts identification",
      "description": "Identify the source of leak and required parts",
      "amount": 15000,
      "due_date": "2024-01-17T12:00:00Z"
    },
    {
      "title": "Pipe repair completion",
      "description": "Complete pipe replacement and testing",
      "amount": 35000,
      "due_date": "2024-01-17T16:00:00Z"
    }
  ]
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Job posted successfully",
  "data": {
    "job_id": "job_9m8n7o6p5q4r3s2t",
    "status": "open",
    "posted_at": "2024-01-16T10:00:00Z",
    "matched_workers_count": 12,
    "escrow_account": "esc_1a2b3c4d5e6f7g8h",
    "total_escrow_amount": 50000
  }
}
```

### 2.2 Get Matched Workers for Job
**Endpoint:** `GET /api/v1/jobs/{job_id}/matches`

**Query Parameters:**
- `limit` (default: 10)
- `radius_km` (default: 10)
- `min_rating` (default: 3.0)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "job_id": "job_9m8n7o6p5q4r3s2t",
    "matched_workers": [
      {
        "worker_id": "usr_7k8m9n0p1q2r3s4t",
        "full_name": "John Mukasa",
        "skills": ["plumbing", "pipe_repair"],
        "distance_km": 2.3,
        "rating": 4.8,
        "total_jobs_completed": 145,
        "hourly_rate": 15000,
        "availability": "available",
        "verified": true,
        "portfolio_preview": [
          "https://storage.example.com/portfolio/img1.jpg"
        ],
        "match_score": 95.5
      }
    ],
    "total_matches": 12
  }
}
```

### 2.3 Worker Apply to Job
**Endpoint:** `POST /api/v1/jobs/{job_id}/apply`

**Request Body:**
```json
{
  "worker_id": "usr_7k8m9n0p1q2r3s4t",
  "proposed_amount": 48000,
  "estimated_duration_hours": 3,
  "availability_date": "2024-01-17T09:00:00Z",
  "cover_letter": "I have 8 years experience in plumbing. I can fix this today.",
  "milestone_proposals": [
    {
      "milestone_id": "msl_1",
      "amount": 15000,
      "notes": "Will bring necessary tools"
    },
    {
      "milestone_id": "msl_2",
      "amount": 33000,
      "notes": "Includes new pipe materials"
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Application submitted successfully",
  "data": {
    "application_id": "app_4h5i6j7k8l9m0n1o",
    "status": "pending_client_review",
    "submitted_at": "2024-01-16T11:30:00Z"
  }
}
```

---

## 3. Rating & Review Algorithm

### 3.1 Submit Rating
**Endpoint:** `POST /api/v1/jobs/{job_id}/rating`

**Request Body:**
```json
{
  "rater_id": "usr_5a6b7c8d9e0f1g2h",
  "ratee_id": "usr_7k8m9n0p1q2r3s4t",
  "job_id": "job_9m8n7o6p5q4r3s2t",
  "overall_rating": 5,
  "category_ratings": {
    "quality_of_work": 5,
    "punctuality": 4,
    "professionalism": 5,
    "value_for_money": 4,
    "communication": 5
  },
  "review_text": "Excellent work! Fixed the leak quickly and professionally.",
  "would_recommend": true,
  "images": [
    "https://storage.example.com/reviews/completed_work1.jpg"
  ]
}
```

### 3.2 Rating Algorithm Specification

#### Weighted Rating Calculation
```
Overall Rating = (Quality × 0.35) + (Punctuality × 0.20) + 
                 (Professionalism × 0.20) + (Value × 0.15) + (Communication × 0.10)

Where each category is rated 1-5 stars
```

#### Time-Decay Factor
Recent ratings carry more weight:
```
Weight(age_in_days) = e^(-age_in_days / 365)

Final_Rating = Σ(rating_i × weight_i) / Σ(weight_i)
```

#### Verification Bonus
Verified workers (NIN verified) receive a trust badge but no rating inflation.

#### Fraud Detection
- Multiple ratings from same IP/device flagged
- Ratings within 1 hour of job completion reviewed
- Pattern detection for fake reviews

### 3.3 Get Worker Rating Summary
**Endpoint:** `GET /api/v1/workers/{worker_id}/ratings`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "worker_id": "usr_7k8m9n0p1q2r3s4t",
    "overall_rating": 4.8,
    "total_reviews": 145,
    "rating_distribution": {
      "5_star": 98,
      "4_star": 35,
      "3_star": 8,
      "2_star": 3,
      "1_star": 1
    },
    "category_averages": {
      "quality_of_work": 4.9,
      "punctuality": 4.7,
      "professionalism": 4.8,
      "value_for_money": 4.6,
      "communication": 4.9
    },
    "recent_reviews": [
      {
        "review_id": "rev_1a2b3c4d",
        "client_name": "Sarah N.",
        "rating": 5,
        "review_text": "Excellent work!",
        "job_title": "Fix leaking bathroom pipes",
        "created_at": "2024-01-16T15:00:00Z"
      }
    ],
    "badges": ["verified_nin", "top_rated", "fast_responder"],
    "response_rate": 98,
    "average_response_time_minutes": 15
  }
}
```

---

## 4. Mobile Money Escrow Payment API Schema

### 4.1 Initialize Escrow Payment
**Endpoint:** `POST /api/v1/payments/escrow/initialize`

**Request Body:**
```json
{
  "job_id": "job_9m8n7o6p5q4r3s2t",
  "client_id": "usr_5a6b7c8d9e0f1g2h",
  "total_amount": 50000,
  "currency": "UGX",
  "payment_provider": "MTN_MOBILE_MONEY",
  "payer_phone": "+256772345678",
  "milestones": [
    {
      "milestone_id": "msl_1a2b3c4d",
      "amount": 15000,
      "description": "Diagnosis and parts identification"
    },
    {
      "milestone_id": "msl_5e6f7g8h",
      "amount": 35000,
      "description": "Pipe repair completion"
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "USSD push initiated. Please check your phone.",
  "data": {
    "escrow_id": "esc_1a2b3c4d5e6f7g8h",
    "transaction_reference": "TXN20240116100001UG",
    "status": "pending_approval",
    "ussd_code": "*165*...",
    "expires_at": "2024-01-16T10:15:00Z"
  }
}
```

### 4.2 Release Milestone Payment
**Endpoint:** `POST /api/v1/payments/escrow/{escrow_id}/release-milestone`

**Request Body:**
```json
{
  "milestone_id": "msl_1a2b3c4d",
  "released_by": "usr_5a6b7c8d9e0f1g2h",
  "approval_notes": "Milestone completed satisfactorily",
  "completion_images": [
    "https://storage.example.com/milestones/msl1_complete.jpg"
  ]
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Milestone payment released to worker",
  "data": {
    "payment_id": "pay_9z8y7x6w5v4u3t2s",
    "milestone_id": "msl_1a2b3c4d",
    "amount_released": 15000,
    "recipient_phone": "+256701234567",
    "provider": "MTN_MOBILE_MONEY",
    "transaction_id": "MM20240117120001UG",
    "released_at": "2024-01-17T12:00:00Z",
    "escrow_balance_remaining": 35000
  }
}
```

### 4.3 Dispute Escrow Payment
**Endpoint:** `POST /api/v1/payments/escrow/{escrow_id}/dispute`

**Request Body:**
```json
{
  "disputed_by": "usr_5a6b7c8d9e0f1g2h",
  "milestone_id": "msl_5e6f7g8h",
  "reason": "work_not_completed",
  "description": "Worker left before completing the second milestone",
  "evidence_images": [
    "https://storage.example.com/disputes/evidence1.jpg"
  ],
  "requested_resolution": "partial_refund"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Dispute created. Admin will review within 48 hours.",
  "data": {
    "dispute_id": "dsp_7k8l9m0n1o2p3q4r",
    "escrow_id": "esc_1a2b3c4d5e6f7g8h",
    "status": "under_review",
    "frozen_amount": 35000,
    "created_at": "2024-01-17T14:00:00Z",
    "expected_resolution_date": "2024-01-19T14:00:00Z"
  }
}
```

---

## 5. Location-Based Matching Algorithm

### 5.1 Matching Logic
```python
def calculate_match_score(worker, job):
    # Distance scoring (0-40 points)
    distance_km = haversine(worker.location, job.location)
    if distance_km <= 2:
        distance_score = 40
    elif distance_km <= 5:
        distance_score = 35
    elif distance_km <= 10:
        distance_score = 25
    elif distance_km <= 20:
        distance_score = 15
    else:
        distance_score = 5
    
    # Skills match (0-30 points)
    required_skills = set(job.subcategories)
    worker_skills = set(worker.skills)
    skill_overlap = len(required_skills.intersection(worker_skills))
    skill_score = min(30, (skill_overlap / len(required_skills)) * 30)
    
    # Rating score (0-20 points)
    rating_score = (worker.overall_rating / 5.0) * 20
    
    # Availability score (0-10 points)
    availability_score = 10 if worker.availability == "available" else 0
    
    # Total match score
    total_score = distance_score + skill_score + rating_score + availability_score
    
    return {
        "match_score": round(total_score, 2),
        "distance_km": distance_km,
        "skill_match_percentage": round((skill_overlap / len(required_skills)) * 100, 2)
    }
```

---

## 6. Data Models

### User Model
```javascript
{
  user_id: String (PK),
  phone_number: String (unique, indexed),
  full_name: String,
  user_type: Enum["worker", "client"],
  national_id_number: String (encrypted),
  nin_verification_status: Enum["pending", "verified", "rejected"],
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
    district: String
  },
  created_at: DateTime,
  updated_at: DateTime,
  last_active: DateTime
}
```

### Worker Profile Model
```javascript
{
  worker_id: String (FK -> User),
  skills: Array[String],
  hourly_rate: Number,
  currency: String,
  availability: Enum["full_time", "part_time", "available", "busy"],
  portfolio_images: Array[{
    url: String,
    caption: String,
    uploaded_at: DateTime
  }],
  mobile_money_number: String,
  mobile_money_provider: Enum["MTN", "AIRTEL", "AFRICELL"],
  overall_rating: Number,
  total_jobs_completed: Number,
  badges: Array[String],
  verified: Boolean
}
```

### Job Model
```javascript
{
  job_id: String (PK),
  client_id: String (FK -> User),
  title: String,
  description: String,
  category: String,
  subcategories: Array[String],
  budget: {
    amount: Number,
    currency: String,
    negotiable: Boolean
  },
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
    district: String,
    radius_km: Number
  },
  status: Enum["open", "in_progress", "completed", "cancelled", "disputed"],
  milestones: Array[{
    milestone_id: String,
    title: String,
    description: String,
    amount: Number,
    status: Enum["pending", "completed", "approved", "disputed"],
    due_date: DateTime
  }],
  escrow_id: String (FK -> Escrow),
  created_at: DateTime,
  updated_at: DateTime
}
```

### Review Model
```javascript
{
  review_id: String (PK),
  job_id: String (FK -> Job),
  rater_id: String (FK -> User),
  ratee_id: String (FK -> User),
  overall_rating: Number,
  category_ratings: {
    quality_of_work: Number,
    punctuality: Number,
    professionalism: Number,
    value_for_money: Number,
    communication: Number
  },
  review_text: String,
  would_recommend: Boolean,
  images: Array[String],
  created_at: DateTime,
  is_verified_purchase: Boolean
}
```

---

## 7. Security & Compliance

### Data Protection
- All NIN numbers encrypted at rest (AES-256)
- Phone numbers tokenized after verification
- GDPR/Uganda Data Protection Act compliance
- Secure image storage with access controls

### Payment Security
- PCI-DSS compliant payment processing
- Two-factor authentication for escrow releases
- Transaction audit logs
- Fraud detection algorithms

### API Security
- JWT-based authentication
- Rate limiting (100 requests/minute per user)
- Input validation and sanitization
- HTTPS enforcement
- CORS policies

---

## 8. Technology Stack Recommendations

### Backend
- **Runtime:** Node.js with Express or Python with FastAPI
- **Database:** PostgreSQL with PostGIS for geospatial queries
- **Cache:** Redis for session management and caching
- **Message Queue:** RabbitMQ or AWS SQS for async tasks
- **Storage:** AWS S3 or Cloudinary for images
- **SMS/OTP:** Africa's Talking or Twilio

### Frontend
- **Web:** React.js with TypeScript
- **Mobile:** React Native or Flutter
- **State Management:** Redux Toolkit or Zustand
- **Maps:** Mapbox GL or Google Maps API
- **Styling:** Tailwind CSS

### DevOps
- **Containerization:** Docker
- **Orchestration:** Kubernetes or AWS ECS
- **CI/CD:** GitHub Actions
- **Monitoring:** Prometheus + Grafana
- **Logging:** ELK Stack

---

## 9. Integration Points

### External Services
1. **Uganda National ID Authority API** - NIN verification
2. **MTN Mobile Money API** - Payments (UGX)
3. **Airtel Money API** - Payments (UGX)
4. **Africa's Talking** - SMS OTP and notifications
5. **Google Maps/Mapbox** - Geolocation and routing
6. **Cloudinary** - Image optimization and storage

### Webhooks
- Payment confirmation webhooks from Mobile Money providers
- NIN verification status updates
- SMS delivery reports

---

## 10. Error Handling Standards

### Standard Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid phone number format",
    "details": [
      {
        "field": "phone_number",
        "message": "Must start with +256"
      }
    ],
    "timestamp": "2024-01-16T10:00:00Z",
    "request_id": "req_1a2b3c4d5e6f"
  }
}
```

### Common Error Codes
- `AUTH_001` - Invalid credentials
- `AUTH_002` - Token expired
- `VERIF_001` - NIN verification failed
- `PAY_001` - Payment declined
- `PAY_002` - Insufficient escrow balance
- `JOB_001` - Job not found
- `LOC_001` - Invalid coordinates
- `RATE_001` - Already rated this job

---

This API schema provides a comprehensive foundation for building the Uganda Gig Economy Marketplace with all requested features including NIN verification, GPS matching, portfolio uploads, reviews, and Mobile Money escrow payments.
