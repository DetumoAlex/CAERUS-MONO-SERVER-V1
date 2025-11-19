# 📘 Caerus Auth Service API Specification

## Version

`v1`

This service handles user operations including profile management, password update, bank info, and account deactivation. Admin-level operations for managing users are also included.

---

## 🔐 Authentication

All endpoints require authentication using a valid Bearer token unless stated otherwise.

---

## Base URL

```
http://localhost:8001/api/v1/auth
```

## 📚 Endpoints

---

### POST `/register`

**Summary:**  
Start user registration — validates input, generates OTP, sends email.

#### Request Body

| Field    | Type   | Required | Description                 |
| -------- | ------ | -------- | --------------------------- |
| name     | String | Yes      | User’s full name            |
| email    | String | Yes      | User’s unique email address |
| password | String | Yes      | Minimum 6 characters        |

#### Success Response

```json
{
  "status": 201,
  "message": "Registration successful. OTP sent successfully"
}
```

- **201**: Registration successful. OTP sent successfully

#### Error Responses

- **400**: Validation error
- **409**: Email already in use
- **500**: Internal server error

---

---

### POST `/verify-otp`

**Summary:**  
Validates OTP code for signup or forgot-password verification.

#### Request Body

| Field | Type   | Required | Description          |
| ----- | ------ | -------- | -------------------- |
| email | String | Yes      | User’s email address |
| code  | String | Yes      | 6-digit OTP code     |

#### Success Response

```json
{
  "status": 200,
  "message": "OTP verified successfully."
}
```

- **200**: OTP verified successfully

#### Error Responses

- **400**: Email and OTP code are required
- **404**: No OTP found for this email
- **410**: OTP expired
- **409**: OTP already used
- **429**: Too many incorrect attempts. OTP locked
- **401**: Incorrect OTP

---

---

### ### POST `/accept-terms`

**Summary:**  
Finalize signup after OTP by accepting terms and conditions.

#### Request Body

| Field | Type   | Required | Description          |
| ----- | ------ | -------- | -------------------- |
| email | String | Yes      | User’s email address |

#### Success Response

```json
{
  "message": "Account created successfully"
}
```

- **201**: Account created successfully

#### Error Responses

- **400**: Terms already accepted
- **404**: No signup record found
- **500**: Internal server error

---

### ### POST `/login`

**Summary:**  
User logs in with email and password.

#### Request Body

| Field    | Type   | Required | Description      |
| -------- | ------ | -------- | ---------------- |
| email    | String | Yes      | Registered email |
| password | String | Yes      | Account password |

#### Success Response

```json
{
  "token": "jwt-token",
  "user": {
    "id": "65e39383a5c7c4e111111",
    "email": "kingsley@gmail.com",
    "fullName": "Kingsley"
  }
}
```

- **200**: Login successful

#### Error Responses

- **401**: Invalid credentials

---

### ### POST `/forgot-password`

**Summary:**  
Initiates a password reset by sending a reset OTP.

#### Request Body

| Field | Type   | Required | Description      |
| ----- | ------ | -------- | ---------------- |
| email | String | Yes      | Registered email |

- **200**: Reset OTP sent successfully

---

### ### POST `/verify-reset-otp`

**Summary:**  
Verifies the OTP sent for password reset.

#### Request Body

| Field   | Type   | Required | Description  |
| ------- | ------ | -------- | ------------ |
| email   | String | Yes      | User’s email |
| otpCode | String | Yes      | 6-digit OTP  |

- **200**: OTP verified successfully

---

### ### POST `/reset-password`

**Summary:**  
Resets user’s password after successful OTP verification.

#### Request Body

| Field       | Type   | Required | Description  |
| ----------- | ------ | -------- | ------------ |
| email       | String | Yes      | User’s email |
| newPassword | String | Yes      | New password |

- **200**: Password updated successfully

---

### ### GET `/google`

**Summary:**  
Redirects user to Google OAuth consent screen.

---

### ### GET `/google/callback`

**Summary:**  
Google OAuth callback route — generates JWT token and logs user in.

---

## ⚠️ Error Format

For all errors, expect a consistent response format:

```json
{
  "message": "Error description"
}
```

---

## ⏱️ Rate Limits & Constraints

- Max OTP resend attempts: `5` per hour
- OTP expiration: `1 minute`
- After 5 failed resends: Block resending for 1 hour

---

### 🔸 GET `/profile`

**Description:** Fetch the authenticated user's profile.

**Headers:**

- `Authorization: Bearer <token>`

**Response:**

```json
{
  "status": "success",
  "data": {
    "_id": "userId",
    "fullName": "John Doe",
    "email": "john@example.com"
  }
}
```

---

### 🔸 PATCH `/profile`

**Description:** Update the authenticated user's profile.

**Body (JSON):**

```json
{
  "fullName": "New Name",
  "phone": "+2348000000000"
}
```

**Headers:**

- `Authorization: Bearer <token>`

---

### 🔸 PATCH `/update-password`

**Description:** Change current password.

**Body (JSON):**

```json
{
  "currentPassword": "oldPass123",
  "newPassword": "newPass456"
}
```

---

### 🔸 DELETE `/delete-account`

**Description:** Deactivate (soft-delete) the user’s account.

**Headers:**

- `Authorization: Bearer <token>`

---

### 🔸 GET `/bank-info`

**Description:** Fetch user's bank details.

---

### 🔸 PATCH `/bank-info`

**Description:** Update user's bank information.

**Body (JSON):**

```json
{
  "bankName": "GTBank",
  "accountNumber": "0123456789",
  "accountName": "John Doe"
}
```

---

### 🔸 PATCH `/notifications`

**Description:** Update notification preferences.

**Body (JSON):**

```json
{
  "emailNotifications": true,
  "smsNotifications": false
}
```

---

## 🛠️ Admin Endpoints

````

All endpoints require **admin privileges**.

---

### 🔸 GET `/users`

**Description:** Get all users (with pagination and filters).

**Query Params:**

- `status` - Filter by verification status.
- `page` - Page number.
- `limit` - Number per page.

---

### 🔸 GET `/:id`

**Description:** Get a single user by ID.

---

### 🔸 PATCH `/:id/disable`

**Description:** Disable or enable a user account.

**Body (JSON):**

```json
{
  "isActive": false
}
````

---

### 🔸 PATCH `/:id/enable`

**Description:** Disable or enable a user account.

**Body (JSON):**

```json
{
  "isActive": true
}
```

---

### 🔸 GET `/users`

**Description:** Fetch users.

**Response:**

```json
{
    "status":200,
    "message":"users fetched successfully",
    "data":[{
  "totalUsers": 203,
  "verifiedUsers": 180,
  "unverifiedUsers": 23,
  "currentPage":1,
  ""
    }]
}
```

# Caerus Investment Service API

This service provides endpoints for managing user investments in properties.

## Authentication

All endpoints require authentication via a valid token.

## Endpoints

| Method | Endpoint                              | Description                       |
| ------ | ------------------------------------- | --------------------------------- |
| POST   | `/api/v1/investments`                 | Create a new investment           |
| GET    | `/api/v1/investments`                 | Get all investments               |
| GET    | `/api/v1/investments/:id`             | Get investment by ID              |
| POST   | `/api/v1/investments/:id/withdraw`    | Withdraw from an investment       |
| POST   | `/api/v1/investments/:id/rollover`    | Rollover a completed investment   |
| POST   | `/api/v1/investments/:id/vest`        | Mark investment as vested         |
| POST   | `/api/v1/investments/:id/certificate` | Regenerate investment certificate |

## Request Examples

### Create Investment

````http
POST /api/v1/investments
Content-Type: application/json
```json
{
  "investmentPropertyId": "property_id_here",
  "category": "real-estate",
  "unitsBought": 10,
  "pricePerUnit": 50000,
  "withdrawalBank": {
    "bankName": "Access Bank",
    "accountNumber": "0123456789"
  }
}
```



**Response**

```json
{
  "message": "Investment created successfully",
  "investment": {
    "_id": "INVESTMENT_ID",
    "user": "USER_ID",
    "property": "property123",
    "amount": 10000,
    "duration": 12,
    "status": "active",
    "createdAt": "2025-08-01T12:00:00.000Z"
  }
}
````

### Withdraw Investment

```http
POST /api/v1/investments/{id}/withdraw
Content-Type: application/json

{
  "amount": 10000
}
```

``
**Response**

```json
{
  "message": "Investment withdrawn successfully",
  "investment": {
    "_id": "{id}",
    "status": "withdrawn",
    "withdrawalDate": "2025-08-01T12:05:00.000Z"
  }
}
```

``

### Rollover Investment

```http
POST /api/v1/investments/{id}/rollover
Content-Type: application/json

{
  "duration": 12
}
```

``
**Response**

```json
{
  "message": "Investment rolled over successfully",
  "investment": {
    "_id": "{id}",
    "status": "active",
    "isRolledOver": true,
    "startDate": "2025-08-01T12:10:00.000Z",
    "maturityDate": "2026-08-01T12:10:00.000Z"
  }
}
```

### Get Investment By ID

```http
GET /api/v1/investments/{id}
```

``
**Response**

```json
{
  "investment": {
    "_id": "{id}",
    "user": "USER_ID",
    "property": "property123",
    "amount": 10000,
    "duration": 12,
    "status": "active",
    "createdAt": "2025-08-01T12:00:00.000Z"
  }
}
```

# Cearus Appointment Service 📅

A comprehensive appointment management system for real estate businesses with Google Calendar integration. Built with Node.js, Express, MongoDB, and Google Calendar API.

The server will start on `http://localhost:8000` (or your configured PORT)

## 📚 API Documentation

### Base URL

```
http://localhost:8000/api/v1/appointments
```

### Authentication

Most endpoints require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

For admin-only endpoints, the user must have an admin role.

---

## 📍 Endpoints

### **Public Endpoints** (No Authentication Required)

#### 1. Test Service Health

```http
GET /api/appointments/test
```

**Response:**

```json
{
  "success": true,
  "message": "✅ Cearus Appointment service is alive",
  "service": "appointments",
  "version": "1.0.0",
  "timestamp": "2024-11-19T12:00:00.000Z"
}
```

---

#### 2. Create Appointment

```http
POST /api/appointments
```

**Request Body:**

```json
{
  "fullname": "John Doe",
  "email": "john@example.com",
  "phone": "+2347080007565",
  "date": "2024-12-25",
  "time": "14:30",
  "appointmentType": "property_viewing",
  "propertyType": "residential",
  "notes": "Interested in 3-bedroom apartment"
}
```

**Field Descriptions:**
| Field | Type | Required | Options | Description |
|-------|------|----------|---------|-------------|
| `fullname` | String | Yes | - | Client's full name (2-100 chars) |
| `email` | String | Yes | - | Valid email address |
| `phone` | String | Yes | - | Phone number (min 10 digits, international format) |
| `date` | String | Yes | - | Appointment date (YYYY-MM-DD, today or future) |
| `time` | String | Yes | - | Appointment time (HH:MM, 24-hour format) |
| `appointmentType` | String | No | `property_viewing`, `consultation`, `document_signing`, `evaluation` | Default: `consultation` |
| `propertyType` | String | No | `residential`, `commercial`, `land`, `rental`, `consultation` | Default: `consultation` |
| `notes` | String | No | - | Additional notes (max 500 chars) |

**Success Response (201):**

```json
{
  "success": true,
  "message": "Appointment created successfully",
  "appointment": {
    "id": "507f1f77bcf86cd799439011",
    "fullname": "John Doe",
    "email": "john@example.com",
    "phone": "+2347080007565",
    "date": "2024-12-25T00:00:00.000Z",
    "time": "14:30",
    "appointmentType": "property_viewing",
    "propertyType": "residential",
    "notes": "Interested in 3-bedroom apartment",
    "status": "pending",
    "createdAt": "2024-11-19T12:00:00.000Z"
  }
}
```

**Error Responses:**

- **400 Bad Request** - Validation failed

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    "Valid email address is required",
    "Appointment must be scheduled for a future date and time"
  ]
}
```

- **409 Conflict** - Time slot already booked

```json
{
  "success": false,
  "message": "Time slot already booked. Please choose another time."
}
```

---

#### 3. Check Available Time Slots

```http
GET /api/appointments/date/:date/availability
```

**Parameters:**

- `date` - Format: YYYY-MM-DD (today or future date)

**Example:**

```http
GET /api/appointments/date/2024-12-25/availability
```

**Success Response (200):**

```json
{
  "success": true,
  "date": "2024-12-25",
  "availableSlots": [
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "11:00",
    "11:30",
    "12:00",
    "12:30",
    "13:00",
    "13:30",
    "14:00",
    "15:00",
    "15:30",
    "16:00",
    "16:30"
  ],
  "totalSlots": 15
}
```

**Error Response (400):**

```json
{
  "success": false,
  "message": "Cannot check availability for past dates. Please select today or a future date.",
  "requestedDate": "2024-11-01",
  "minimumDate": "2024-11-19"
}
```

---

### **Protected Endpoints** (Authentication Required)

#### 4. Get All Appointments

```http
GET /api/appointments
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | Number | 1 | Page number for pagination |
| `limit` | Number | 10 | Number of results per page |
| `status` | String | - | Filter by status: `pending`, `confirmed`, `cancelled`, `completed` |
| `date` | String | - | Filter by specific date (YYYY-MM-DD) |
| `sortBy` | String | `createdAt` | Field to sort by |
| `sortOrder` | String | `desc` | Sort order: `asc` or `desc` |

**Example:**

```http
GET /api/appointments?page=1&limit=20&status=confirmed&sortBy=date&sortOrder=asc
```

**Success Response (200):**

```json
{
  "success": true,
  "appointments": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "fullname": "John Doe",
      "email": "john@example.com",
      "phone": "+2347080007565",
      "date": "2024-12-25T00:00:00.000Z",
      "time": "14:30",
      "status": "confirmed",
      "appointmentType": "property_viewing",
      "propertyType": "residential",
      "notes": "Interested in 3-bedroom apartment",
      "createdAt": "2024-11-19T12:00:00.000Z",
      "updatedAt": "2024-11-19T12:00:00.000Z",
      "confirmedAt": "2024-11-19T13:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "pages": 5
  }
}
```

---

#### 5. Get Appointment by ID

```http
GET /api/appointments/:id
```

**Parameters:**

- `id` - MongoDB ObjectId

**Success Response (200):**

```json
{
  "success": true,
  "appointment": {
    "_id": "507f1f77bcf86cd799439011",
    "fullname": "John Doe",
    "email": "john@example.com",
    "phone": "+2347080007565",
    "date": "2024-12-25T00:00:00.000Z",
    "time": "14:30",
    "status": "pending",
    "appointmentType": "property_viewing",
    "propertyType": "residential",
    "notes": "Interested in 3-bedroom apartment",
    "googleEventId": "abc123xyz789",
    "createdAt": "2024-11-19T12:00:00.000Z",
    "updatedAt": "2024-11-19T12:00:00.000Z"
  }
}
```

**Error Response (404):**

```json
{
  "success": false,
  "message": "Appointment not found"
}
```

---

#### 6. Update Appointment

```http
PUT /api/appointments/:id
```

**Request Body:** (All fields optional - only send what you want to update)

```json
{
  "fullname": "John Smith",
  "time": "15:00",
  "appointmentType": "consultation",
  "notes": "Updated preferences"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Appointment updated successfully",
  "appointment": {
    "_id": "507f1f77bcf86cd799439011",
    "fullname": "John Smith",
    "email": "john@example.com",
    "phone": "+2347080007565",
    "date": "2024-12-25T00:00:00.000Z",
    "time": "15:00",
    "appointmentType": "consultation",
    "propertyType": "residential",
    "notes": "Updated preferences",
    "status": "pending",
    "updatedAt": "2024-11-19T14:00:00.000Z"
  }
}
```

**Error Responses:**

- **400** - Cannot update cancelled appointment
- **409** - New time slot already booked

---

#### 7. Cancel Appointment

```http
DELETE /api/appointments/:id
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Appointment cancelled successfully",
  "appointment": {
    "id": "507f1f77bcf86cd799439011",
    "status": "cancelled",
    "cancelledAt": "2024-11-19T14:30:00.000Z"
  }
}
```

**Error Response (400):**

```json
{
  "success": false,
  "message": "Appointment is already cancelled"
}
```

---

### **Admin-Only Endpoints**

#### 8. Confirm Appointment

```http
PATCH /api/appointments/:id/confirm
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Appointment confirmed successfully",
  "appointment": {
    "id": "507f1f77bcf86cd799439011",
    "status": "confirmed",
    "confirmedAt": "2024-11-19T15:00:00.000Z"
  }
}
```

---

#### 9. Get Appointments by Date Range

```http
GET /api/appointments/range?startDate=2024-12-01&endDate=2024-12-31&status=confirmed
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `startDate` | String | Yes | Start date (YYYY-MM-DD) |
| `endDate` | String | Yes | End date (YYYY-MM-DD) |
| `status` | String | No | Filter by status |

**Success Response (200):**

```json
{
  "success": true,
  "appointments": [...],
  "count": 12
}
```

---

#### 10. Get Appointment Statistics

```http
GET /api/appointments/stats/summary
```

**Success Response (200):**

```json
{
  "success": true,
  "stats": {
    "total": 150,
    "today": 5,
    "byStatus": {
      "pending": 45,
      "confirmed": 80,
      "cancelled": 15,
      "completed": 10
    }
  }
}
```

---

## 🗂️ Database Schema

### Appointment Model

```javascript
{
  fullname: String,        // Required, 2-100 characters
  email: String,           // Required, valid email format
  phone: String,           // Required, 10+ digits
  date: Date,              // Required, today or future
  time: String,            // Required, HH:MM format
  status: String,          // Enum: pending, confirmed, cancelled, completed
  appointmentType: String, // Enum: property_viewing, consultation, document_signing, evaluation
  propertyType: String,    // Enum: residential, commercial, land, rental, consultation
  notes: String,           // Optional, max 500 characters
  googleEventId: String,   // Google Calendar event ID
  createdAt: Date,         // Auto-generated
  updatedAt: Date,         // Auto-generated
  confirmedAt: Date,       // Set when status changes to confirmed
  cancelledAt: Date        // Set when status changes to cancelled
}
```

**Indexes:**

- `{ date: 1, time: 1 }` - For availability queries
- `{ email: 1 }` - For user lookup
- `{ status: 1 }` - For filtering
- `{ date: 1, time: 1, status: 1 }` - Prevent double-booking (partial index)

---

## 🔧 Configuration

### Time Slot Configuration

Default working hours: **9:00 AM - 5:00 PM**

To modify, edit the `findAvailableSlots` method in `appointment.model.js`:

```javascript
const startHour = 9; // Change start hour
const endHour = 17; // Change end hour
const duration = 30; // Slot duration in minutes
```

### Appointment Duration

Default: **30 minutes**

To modify, edit the Google Calendar event creation:

```javascript
const eventEnd = new Date(eventStart);
eventEnd.setMinutes(eventEnd.getMinutes() + 30); // Change duration here
```

### Booking Window

Default: **1 year in advance**

To modify, edit the validation in `appointment.route.js`:

```javascript
const maxDate = new Date(today);
maxDate.setFullYear(maxDate.getFullYear() + 1); // Change years here
```

---

## 🚨 Error Handling

All endpoints follow a consistent error response format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error 1", "Detailed error 2"],
  "error": "Stack trace (development only)"
}
```

### Common HTTP Status Codes

| Code | Meaning      | When It Happens                      |
| ---- | ------------ | ------------------------------------ |
| 200  | OK           | Request successful                   |
| 201  | Created      | Resource created successfully        |
| 400  | Bad Request  | Invalid input data                   |
| 401  | Unauthorized | Missing or invalid authentication    |
| 403  | Forbidden    | Insufficient permissions (non-admin) |
| 404  | Not Found    | Resource doesn't exist               |
| 409  | Conflict     | Time slot already booked             |
| 500  | Server Error | Internal server error                |

---

## 🧪 Testing

### Using cURL

**Create an appointment:**

```bash
curl -X POST http://localhost:8000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "fullname": "Test User",
    "email": "test@example.com",
    "phone": "+1234567890",
    "date": "2024-12-25",
    "time": "10:00",
    "appointmentType": "consultation"
  }'
```

**Check availability:**

```bash
curl http://localhost:8000/api/appointments/date/2024-12-25/availability
```

### Using Postman

1. Import the API endpoints into Postman
2. Set base URL: `http://localhost:5000/api/appointments`
3. For protected routes, add Authorization header:
   - Type: Bearer Token
   - Token: `<your-jwt-token>`

---

## ``

## 🛠️ Tech Stack

- **Node.js (Express.js)**
- **MongoDB / Mongoose**
- **JWT Authentication**
- **Google OAuth (Passport.js)**
- **Docker**
- **Nodemailer (Email)**
- **Microservices Architecture**

---

## 📄 License

**MIT License**

---

## 📫 Contact

**Kingsley O. Ifeanyi**
