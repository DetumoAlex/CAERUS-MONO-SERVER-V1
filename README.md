# 📘 Caerus Service API Specification

## Version

`v1`

This service handles user operations including profile management, password update, bank info, and account deactivation. Admin-level operations for managing users are also included.

---

## 🔐 Authentication

All endpoints require authentication using a valid Bearer token unless stated otherwise.

---

## Base URL

```
http://localhost:8001/api/v1/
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
curl -X POST http://localhost:8000/api/v1/appointments \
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
curl http://localhost:8000/api/v1/appointments/date/2024-12-25/availability
```

### Using Postman

1. Import the API endpoints into Postman
2. Set base URL: `http://localhost:5000/api/appointments`
3. For protected routes, add Authorization header:
   - Type: Bearer Token
   - Token: `<your-jwt-token>`

---

# Cearus Messaging Systems Documentation 📬💬

Complete messaging infrastructure for the Cearus Real Estate platform, featuring both contact form submissions and real-time user-to-user chat.

## 🎯 Overview

The Cearus platform includes two distinct messaging systems:

| System           | Purpose          | Users          | Technology           |
| ---------------- | ---------------- | -------------- | -------------------- |
| **Contact Form** | Public inquiries | Public → Admin | REST API + Email     |
| **User Chat**    | Direct messaging | User ↔ User    | REST API + Socket.io |

### Key Features

**Contact System:**

- ✉️ Public contact form submissions
- 📧 Email notifications to admin
- 🤖 Auto-acknowledgment emails to users
- 📊 Admin dashboard for managing inquiries
- 🏷️ Status tracking (pending, in progress, resolved)

**Chat System:**

- 💬 Real-time user-to-user messaging
- 🔔 Instant delivery notifications
- ✅ Read receipts
- 👥 Conversation threads
- 📱 Online/offline status
- ⌨️ Typing indicators

---

---

## System 1: Contact Form (Inquiries)

### Purpose

Allows public visitors to contact the Cearus team through a contact form. Admins receive email notifications and can manage inquiries through a dashboard.

### Database Schema

```javascript
Contact {
  firstName: String,      // Required, 2-50 chars
  lastName: String,       // Required, 2-50 chars
  email: String,          // Required, valid email
  phone: String,          // Required, 7-20 chars
  subject: String,        // Required, 3-200 chars
  message: String,        // Required, 10-2000 chars
  status: String,         // Enum: pending, in_progress, resolved
  isRead: Boolean,        // Default: false
  isResolved: Boolean,    // Default: false
  adminNotes: String,     // Optional
  replyMessage: String,   // Set when admin replies
  repliedAt: Date,        // Timestamp of reply
  repliedBy: ObjectId,    // Admin who replied
  createdAt: Date,        // Auto-generated
  updatedAt: Date         // Auto-generated
}
```

### API Endpoints

#### 📬 Submit Contact Form (PUBLIC)

```http
POST /api/v1/contacts
```

**Request Body:**

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "phone": "+234-800-123-4567",
  "subject": "Property Inquiry",
  "message": "I'm interested in learning more about your 3-bedroom apartments in Lekki."
}
```

**Success Response (201):**

```json
{
  "success": true,
  "message": "Your message has been received. We will get back to you soon!",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "status": "pending"
  }
}
```

**What Happens:**

1. Contact is saved to database
2. Email sent to admin (`ADMIN_EMAIL`)
3. Acknowledgment email sent to user
4. Returns success response

---

#### 📋 Get All Contacts (ADMIN)

```http
GET /api/contacts?page=1&limit=20&status=pending&isRead=false
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | Number | 1 | Page number |
| `limit` | Number | 20 | Results per page |
| `status` | String | - | Filter by status: `pending`, `in_progress`, `resolved` |
| `isRead` | Boolean | - | Filter by read status |

**Success Response (200):**

```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "phone": "+234-800-123-4567",
      "subject": "Property Inquiry",
      "message": "I'm interested in...",
      "status": "pending",
      "isRead": false,
      "isResolved": false,
      "createdAt": "2024-11-19T10:00:00.000Z",
      "updatedAt": "2024-11-19T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

---

#### 🔍 Get Contact by ID (ADMIN)

```http
GET /api/contacts/:id
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "phone": "+234-800-123-4567",
    "subject": "Property Inquiry",
    "message": "I'm interested in...",
    "status": "pending",
    "isRead": true,
    "createdAt": "2024-11-19T10:00:00.000Z"
  }
}
```

**Note:** Automatically marks contact as `isRead: true` when admin views it.

---

#### 🔄 Update Contact Status (ADMIN)

```http
PATCH /api/contacts/:id/status
```

**Request Body:**

```json
{
  "status": "in_progress",
  "isResolved": false,
  "adminNotes": "Scheduled callback for tomorrow at 2 PM"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Contact updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "status": "in_progress",
    "isResolved": false,
    "adminNotes": "Scheduled callback for tomorrow at 2 PM"
  }
}
```

---

#### 💬 Reply to Contact (ADMIN)

```http
POST /api/contacts/:id/reply
```

**Request Body:**

```json
{
  "replyMessage": "Thank you for your inquiry. Our agent will contact you within 24 hours to discuss available properties in Lekki."
}
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Reply sent successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "replyMessage": "Thank you for your inquiry...",
    "repliedAt": "2024-11-19T14:30:00.000Z",
    "repliedBy": "admin_user_id",
    "status": "in_progress"
  }
}
```

**Note:** Reply is also sent via email to the user.

---

#### 🗑️ Delete Contact (ADMIN)

```http
DELETE /api/contacts/:id
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Contact deleted successfully"
}
```

---

#### 📊 Get Contact Statistics (ADMIN)

```http
GET /api/contacts/stats
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "total": 150,
    "unread": 12,
    "resolved": 120,
    "byStatus": {
      "pending": 18,
      "in_progress": 12,
      "resolved": 120
    }
  }
}
```

---

## System 2: User Chat (Real-Time Messaging)

### Purpose

Enables authenticated users (buyers, agents, property owners) to send real-time messages to each other. Uses Socket.io for instant delivery, read receipts, and online status.

### Database Schema

```javascript
Message {
  senderId: ObjectId,        // Required, ref: User
  receiverId: ObjectId,      // Required, ref: User
  conversationId: String,    // Generated: "userId1_userId2"
  content: String,           // Required, max 2000 chars
  messageType: String,       // Enum: text, image, file, system
  isRead: Boolean,           // Default: false
  isDelivered: Boolean,      // Default: false
  metadata: Object,          // Additional data (URLs, etc.)
  editedAt: Date,            // Timestamp if edited
  deletedAt: Date,           // Soft delete timestamp
  createdAt: Date,           // Auto-generated
  updatedAt: Date            // Auto-generated
}
```

### Conversation ID Format

```
conversationId = sorted([userId1, userId2]).join('_')
Example: "507f191e810c19729de860ea_507f1f77bcf86cd799439011"
```

This ensures the same conversation ID regardless of who initiates the chat.

### API Endpoints

#### 📤 Send Message

```http
POST /api/v1/messages
```

**Headers:**

```
Authorization: Bearer <jwt-token>
```

**Request Body:**

```json
{
  "receiverId": "507f1f77bcf86cd799439011",
  "content": "Hi, I'm interested in the property you listed",
  "messageType": "text",
  "metadata": {}
}
```

**Success Response (201):**

```json
{
  "success": true,
  "message": "Message sent successfully",
  "data": {
    "messageId": "507f191e810c19729de860ea",
    "conversationId": "507f191e810c19729de860ea_507f1f77bcf86cd799439011",
    "isDelivered": true
  }
}
```

**Real-Time Behavior:**

- If receiver is **online**: Message delivered instantly via Socket.io, `isDelivered: true`
- If receiver is **offline**: Message stored in DB, `isDelivered: false`, delivered when they come online

---

#### 💬 Get Conversation with User

```http
GET /api/messages/conversation/:otherUserId?page=1&limit=50
```

**Headers:**

```
Authorization: Bearer <jwt-token>
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | Number | 1 | Page number |
| `limit` | Number | 50 | Messages per page |

**Success Response (200):**

```json
{
  "success": true,
  "data": [
    {
      "_id": "507f191e810c19729de860ea",
      "senderId": {
        "_id": "current_user_id",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      },
      "receiverId": {
        "_id": "other_user_id",
        "firstName": "Jane",
        "lastName": "Smith",
        "email": "jane@example.com"
      },
      "conversationId": "current_user_id_other_user_id",
      "content": "Hi, I'm interested in the property",
      "messageType": "text",
      "isRead": true,
      "isDelivered": true,
      "createdAt": "2024-11-19T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "hasMore": false
  }
}
```

**Note:** Automatically marks unread messages as read when conversation is fetched.

---

#### 📋 Get All Conversations

```http
GET /api/messages/conversations
```

**Headers:**

```
Authorization: Bearer <jwt-token>
```

**Success Response (200):**

```json
{
  "success": true,
  "data": [
    {
      "_id": "user1_user2",
      "lastMessage": {
        "_id": "507f191e810c19729de860ea",
        "content": "Thanks for the info!",
        "createdAt": "2024-11-19T14:30:00.000Z",
        "messageType": "text"
      },
      "unreadCount": 3,
      "sender": [
        {
          "_id": "user1_id",
          "firstName": "John",
          "lastName": "Doe"
        }
      ],
      "receiver": [
        {
          "_id": "user2_id",
          "firstName": "Jane",
          "lastName": "Smith"
        }
      ]
    }
  ]
}
```

---

#### ✅ Mark Message as Read

```http
PATCH /api/messages/:messageId/read
```

**Headers:**

```
Authorization: Bearer <jwt-token>
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Message marked as read"
}
```

**Real-Time Behavior:**

- Sender receives `messageRead` event via Socket.io

---

#### 🗑️ Delete Message

```http
DELETE /api/messages/:messageId
```

**Headers:**

```
Authorization: Bearer <jwt-token>
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

**Note:** Soft delete - message is hidden from sender but remains in DB.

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
