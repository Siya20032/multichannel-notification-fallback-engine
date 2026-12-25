# Multichannel Notification Fallback Engine

## 1. Project Overview

The Multichannel Notification Fallback Engine is a MERN stack application designed to schedule, manage, and monitor notifications across multiple communication channels.

The system attempts notification delivery through selected channels in a specified order. If one channel fails, it automatically tries the next available channel until delivery succeeds or all selected channels have been attempted.

## 2. Features

- User registration and login with JWT authentication.
- Schedule notifications for future delivery.
- Email, SMS, and WhatsApp channel selection.
- Automatic fallback when a delivery channel fails.
- Configurable maximum delivery attempts.
- Notification cancellation.
- Notification history and delivery logs.
- Real-time updates using Socket.IO.
- Dashboard for monitoring notification activity.
- Input validation and error handling.
- Protected API routes.

## 3. Technology Stack

### Frontend

- React.js
- React DOM
- Vite
- React Router DOM
- Axios
- Socket.IO Client
- Lucide React

### Backend

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JSON Web Token (jsonwebtoken)
- bcryptjs
- Socket.IO
- Node-Cron
- Nodemailer
- dotenv
- CORS
- Helmet
- Express Rate Limit
- Express Validator

### Testing and Development

- Jest
- Supertest
- MongoDB Memory Server
- Nodemon
- ESLint

## 4. Application Architecture

The application follows a client-server architecture.

### Project Folder Structure

```text
Multichannel Notification Fallback Engine/
│
├── client/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scheduler/
│   ├── services/
│   │   └── providers/
│   ├── tests/
│   ├── app.js
│   └── server.js
│
├── screenshots/
├── .gitignore
└── README.md
```

### Architecture Explanation

The frontend communicates with the backend through REST APIs.

- **Frontend:** React.js provides the interface for authentication, notification creation, history, and live monitoring.
- **Backend:** Node.js and Express.js handle API requests, authentication, validation, and notification processing.
- **Database:** MongoDB Atlas stores user information, notifications, and delivery logs using Mongoose.
- **Authentication:** JWT middleware protects API routes and verifies user tokens.
- **Scheduler:** Node-Cron checks for scheduled notifications and starts processing when they become due.
- **Notification Service:** Manages delivery attempts and fallback between selected channels.
- **Provider Services:** Handle email, SMS, and WhatsApp delivery attempts.
- **Real-Time Communication:** Socket.IO sends notification status updates to the frontend.

### System Architecture Flow

```text
                 User
                   |
                   v
            React Frontend
                   |
               REST APIs
                   |
                   v
            Express Backend
              /         \
             v           v
      JWT Middleware  MongoDB Atlas
                          ^
                          |
                Node-Cron Scheduler
                          |
                          v
               Notification Service
                          |
                   Fallback Logic
                          |
                +---------+---------+
                |         |         |
              Email      SMS    WhatsApp
                |
                v
             Delivery Logs
                |
                v
             Socket.IO
                |
                v
           React Frontend
```

### Communication Flow

1. The user creates a notification through the frontend.
2. The backend validates the request and stores the notification in MongoDB Atlas.
3. The scheduler identifies notifications that are due.
4. The notification service attempts delivery through the selected channels.
5. Failed attempts are recorded in delivery logs, and the next channel is attempted.
6. Socket.IO sends notification status updates to the frontend.

## 5. Notification Workflow

1. The user registers or logs into the application.
2. The user creates a notification and selects the required delivery channels.
3. The notification is stored in MongoDB Atlas.
4. The scheduler checks for notifications that are due.
5. A due notification is claimed for processing.
6. The system attempts delivery through the selected channels in order.
7. If a channel fails, the failure is recorded and the next channel is attempted.
8. If a channel succeeds, the notification is marked as delivered.
9. If all selected channels fail, the notification is marked as failed.
10. Delivery logs and status updates are available in the application.

## 6. Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Git
- Visual Studio Code

### Clone the Repository

```bash
git clone https://github.com/Siya20032/multichannel-notification-fallback-engine.git

cd multichannel-notification-fallback-engine
```

### Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5002
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
DEMO_MODE=true
```

Replace the MongoDB connection string and JWT secret with your own values.

Start the backend:

```bash
npm run dev
```

Backend URL: `http://localhost:5002`

### Frontend Setup

Open a second terminal from the project root:

```bash
cd client
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## 7. Testing and Validation

Backend tests are implemented using Jest and Supertest.

### Backend Test Results

- Test Suites: 3 passed
- Total Tests: 39 passed
- Failed Tests: 0

### Frontend Checks

- ESLint: Passed
- Production build: Passed

### Manually Tested Workflows

- User authentication.
- Notification creation.
- Notification scheduling and processing.
- Channel fallback behavior.
- Notification cancellation.
- Delivery logs.
- Real-time monitoring.
- Protected API access.

## 8. Screenshots and Demonstration

### Login Page

![Login Page](screenshots/login.png)

### Dashboard

![Dashboard](screenshots/dashboard.png)

### Create Notification

![Create Notification](screenshots/createnotification.png)

### Notification History

![Notification History](screenshots/notification.png)

### Live Monitoring

![Live Monitoring](screenshots/livemontioring.png)

![Live Monitoring - Additional View](screenshots/livemontioring2.png)

## 9. AI Development Experience

AI tools were used during the development of this project to understand errors, investigate bugs, review code, and explore possible solutions.

I used Code0, an AI coding assistant integrated into Visual Studio Code, to analyze different parts of my MERN application. I provided development problems, examined the explanations and suggested solutions, and considered their impact on the existing application.

### Tasks Performed Using Code0

**1. Notification Fallback Logic**

- **Problem investigated:** Incorrect attempt counting and channel progression in the notification fallback mechanism.
- **Prompt:** Asked Code0 to investigate why the fallback loop could skip channels or retry incorrectly.
- **Learning:** Explored how `currentChannelIndex`, maximum attempts, and channel progression should work.

**2. JWT Authentication**

- **Problem investigated:** Potential JWT token verification errors and unauthorized API access.
- **Prompt:** Asked Code0 to inspect the authentication middleware and identify possible token verification issues.
- **Learning:** Examined token verification, missing or invalid tokens, and protected API routes.

**3. Notification Scheduler**

- **Problem investigated:** Potential infinite loops and duplicate notification processing.
- **Prompt:** Asked Code0 to review the notification scheduler and identify possible processing issues.
- **Learning:** Explored scheduled notification selection, processing status, and error handling.

**4. React useEffect and ESLint**

- **Problem investigated:** React effect dependency warnings and unnecessary state updates.
- **Prompt:** Asked Code0 to inspect the Live Monitoring component and suggest improvements.
- **Learning:** Reviewed effect dependencies, component state updates, and cleanup behaviour.

**5. Socket.IO Real-Time Communication**

- **Problem investigated:** Potential connection issues and missing real-time notification updates.
- **Prompt:** Asked Code0 to inspect the Socket.IO client, server configuration, and Live Monitoring component.
- **Learning:** Examined socket connections, event communication, and real-time status updates.

### My Experience

Using Code0 helped me explore different debugging approaches and understand how AI-assisted code analysis can support software development.

I treated AI suggestions as guidance and reviewed them in the context of my existing implementation. I also used backend tests, frontend linting, production builds, and manual testing to check the application's functionality.

## 10. GitHub Repository

[Multichannel Notification Fallback Engine – GitHub](https://github.com/Siya20032/multichannel-notification-fallback-engine)
