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
