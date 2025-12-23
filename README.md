# NUST Event Management System

A centralized messaging and communication platform designed for NUST university societies and students. Built with modern web technologies to replace scattered communication channels (WhatsApp, Facebook groups) with a structured, Discord/Slack-like system focused on academic collaboration.

![NUST Events](https://img.shields.io/badge/NUST-Events-blue)
![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![React](https://img.shields.io/badge/React-18+-61DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-6+-47A248)

## 🎯 Project Overview

This web-based messaging platform enables structured message posting, discussions, announcements, and event communication for university societies. The core feature is message-based interaction organized by societies and channels with role-based access control.

### Target Users

- **Students** (Regular users)
- **Society Admins / Owners**

## 🌟 Features

### User Roles & Permissions

| Role                | Capabilities                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Guest**           | View public societies, view public messages (read-only)                                                            |
| **Registered User** | Register/login, join societies, send messages in allowed channels, edit/delete own messages, receive notifications |
| **Society Admin**   | Create/manage societies, create channels, post announcements, moderate messages, manage members                    |
| **Society Owner**   | Full control including admin management and society deletion                                                       |

### Core Functionality

- **Society Management**: Create, join, leave, and manage university societies (public/private)
- **Channel-based Communication**: Organized text channels (announcements, discussions, events)
- **Channel Access Control**: Request access to restricted channels, admin approval workflow
- **Real-time Messaging**: Instant messaging with WebSocket support
- **Role-based Access Control**: Owner, Admin, Member, and Guest roles

### User Features

- JWT-based authentication with secure password hashing
- Profile management with avatars
- Real-time notifications for messages and announcements
- Message editing and deletion (own messages)
- Typing indicators
- Read receipts

### Admin Features

- Society settings management (public/private, approval required)
- Member management (invite, promote, demote, remove)
- Channel creation and configuration
- Channel access request management (approve/reject)
- Announcement broadcasting (admin-only channels)
- Message moderation (delete any message)

## ✅ Requirements Checklist

### Functional Requirements

| Requirement              | Status | Notes                         |
| ------------------------ | ------ | ----------------------------- |
| **Authentication**       |        |                               |
| User registration        | ✅     | Email, username, password     |
| Login / logout           | ✅     | JWT-based                     |
| Password hashing         | ✅     | bcrypt                        |
| JWT authentication       | ✅     | 7-day expiry                  |
| **Society Management**   |        |                               |
| Create society           | ✅     | Admin creates, becomes owner  |
| Join / leave society     | ✅     | With approval for private     |
| View society details     | ✅     | Public/private visibility     |
| **Channel System**       |        |                               |
| Announcement channels    | ✅     | Admin-only posting            |
| General chat channels    | ✅     | Member access                 |
| Channel creation         | ✅     | Admin only                    |
| Channel permissions      | ✅     | View/send per role            |
| Channel access requests  | ✅     | Request → approve/reject flow |
| **Messaging System**     |        |                               |
| Send text messages       | ✅     | Real-time with Socket.IO      |
| Real-time updates        | ✅     | WebSocket-based               |
| Message timestamps       | ✅     | Created/edited times          |
| Sender name & role       | ✅     | Displayed with avatar         |
| Edit own messages        | ✅     | With edit indicator           |
| Delete own messages      | ✅     | Soft delete                   |
| Admin delete any message | ✅     | Moderation feature            |
| **Notifications**        |        |                               |
| New message indicator    | ✅     | Real-time                     |
| New announcement alert   | ✅     | Push notification             |
| **User Profile**         |        |                               |
| View profile             | ✅     | Name, avatar, bio             |
| Joined societies list    | ✅     | In profile                    |

### Non-Functional Requirements

| Requirement               | Status | Implementation               |
| ------------------------- | ------ | ---------------------------- |
| Messages load < 3 seconds | ✅     | Pagination, MongoDB indexes  |
| Support ~200-300 users    | ✅     | Redis for scaling WebSockets |
| Hashed passwords          | ✅     | bcrypt (12 rounds)           |
| Input validation          | ✅     | express-validator            |
| Authorization checks      | ✅     | Role-based middleware        |
| Secure APIs               | ✅     | CORS, rate limiting          |
| Clean minimal UI          | ✅     | Tailwind CSS                 |
| Responsive design         | ✅     | Mobile + desktop             |
| Modular codebase          | ✅     | MVC architecture             |

## 🏗️ Tech Stack

### Backend

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.IO
- **Caching**: Redis (optional, for scaling)

### Frontend

- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **HTTP Client**: Axios
- **Real-time**: Socket.IO Client
- **Icons**: Heroicons
- **UI Components**: Headless UI

## 📁 Project Structure

```
NUST-Event-Management-System/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Express middleware
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic services
│   │   └── server.js        # Entry point
│   ├── .env.example         # Environment template
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── auth/        # Authentication forms
│   │   │   ├── channel/     # Channel components
│   │   │   ├── chat/        # Messaging components
│   │   │   ├── common/      # Shared UI components
│   │   │   ├── layout/      # Layout components
│   │   │   └── society/     # Society components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API & Socket services
│   │   ├── stores/          # Zustand stores
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # Entry point
│   ├── index.html
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js v18 or higher
- MongoDB (local or Atlas)
- Redis (optional, for scaling)
- npm or yarn

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/NUST-Event-Management-System.git
   cd NUST-Event-Management-System
   ```

2. **Set up the backend**

   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Set up the frontend**
   ```bash
   cd frontend
   npm install
   ```

### Configuration

Create a `.env` file in the backend directory:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/nust-events

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# Redis (optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# CORS
CORS_ORIGIN=http://localhost:5173

# Logging
LOG_LEVEL=debug
```

### Running the Application

> **Note:** Redis is optional. The application will work perfectly fine without Redis. Redis is only needed for caching and scaling WebSocket connections across multiple server instances. If Redis is not available, you'll see a warning message, but the app will continue to function normally.

1. **Start MongoDB** (if running locally)

   ```bash
   mongod
   ```

2. **Start the backend server**

   ```bash
   cd backend
   npm run dev
   ```

3. **Start the frontend development server**

   ```bash
   cd frontend
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000

## 📚 API Documentation

### Authentication

| Endpoint             | Method | Description       |
| -------------------- | ------ | ----------------- |
| `/api/auth/register` | POST   | Register new user |
| `/api/auth/login`    | POST   | Login user        |
| `/api/auth/me`       | GET    | Get current user  |
| `/api/auth/logout`   | POST   | Logout user       |

### Societies

| Endpoint                             | Method | Description         |
| ------------------------------------ | ------ | ------------------- |
| `/api/societies`                     | GET    | List all societies  |
| `/api/societies`                     | POST   | Create society      |
| `/api/societies/:id`                 | GET    | Get society details |
| `/api/societies/:id`                 | PATCH  | Update society      |
| `/api/societies/:id`                 | DELETE | Delete society      |
| `/api/societies/:id/join`            | POST   | Join society        |
| `/api/societies/:id/leave`           | POST   | Leave society       |
| `/api/societies/:id/members`         | GET    | List members        |
| `/api/societies/:id/members/:userId` | PATCH  | Update member role  |

### Channels

| Endpoint                                   | Method | Description            |
| ------------------------------------------ | ------ | ---------------------- |
| `/api/societies/:id/channels`              | GET    | List channels          |
| `/api/societies/:id/channels`              | POST   | Create channel         |
| `/api/channels/:id`                        | GET    | Get channel            |
| `/api/channels/:id`                        | PUT    | Update channel         |
| `/api/channels/:id`                        | DELETE | Delete channel         |
| `/api/channels/:id/archive`                | PUT    | Archive channel        |
| `/api/channels/:id/unarchive`              | PUT    | Unarchive channel      |
| `/api/channels/:id/messages`               | GET    | Get messages           |
| `/api/channels/:id/messages`               | POST   | Send message           |
| `/api/channels/:id/request-access`         | POST   | Request channel access |
| `/api/channels/:id/access-requests`        | GET    | Get access requests    |
| `/api/channels/:id/approve-access/:userId` | POST   | Approve access request |
| `/api/channels/:id/reject-access/:userId`  | POST   | Reject access request  |
| `/api/channels/:id/access/:userId`         | DELETE | Revoke channel access  |

### Messages

| Endpoint                      | Method | Description    |
| ----------------------------- | ------ | -------------- |
| `/api/messages/:id`           | PATCH  | Edit message   |
| `/api/messages/:id`           | DELETE | Delete message |
| `/api/messages/:id/reactions` | POST   | Add reaction   |

### Notifications

| Endpoint                      | Method | Description         |
| ----------------------------- | ------ | ------------------- |
| `/api/notifications`          | GET    | Get notifications   |
| `/api/notifications/:id/read` | PATCH  | Mark as read        |
| `/api/notifications/read-all` | PATCH  | Mark all as read    |
| `/api/notifications/:id`      | DELETE | Delete notification |

## 🔌 WebSocket Events

### Client Events (Emit)

- `join_society` - Join society room
- `leave_society` - Leave society room
- `join_channel` - Join channel room
- `leave_channel` - Leave channel room
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator

### Server Events (Listen)

- `new_message` - New message received
- `message_edited` - Message was edited
- `message_deleted` - Message was deleted
- `user_typing` - User is typing
- `user_stopped_typing` - User stopped typing
- `notification` - New notification
- `member_joined` - New member joined society
- `member_left` - Member left society

## 🗄️ Database Schema

### User

```javascript
{
  name: String,
  username: String (unique),
  email: String (unique),
  password: String (hashed with bcrypt),
  avatar: String,
  bio: String,
  societies: [ObjectId],
  isOnline: Boolean,
  lastSeen: Date
}
```

### Society

```javascript
{
  name: String,
  slug: String (unique, auto-generated),
  description: String,
  avatar: String,
  banner: String,
  isPublic: Boolean,
  category: 'academic' | 'cultural' | 'sports' | 'technical' | 'social' | 'other',
  owner: ObjectId (ref: User),
  admins: [ObjectId] (ref: User),
  members: [{
    user: ObjectId,
    joinedAt: Date
  }],
  memberCount: Number,
  settings: {
    allowMemberInvites: Boolean,
    requireApproval: Boolean
  },
  pendingRequests: [{
    user: ObjectId,
    requestedAt: Date,
    message: String
  }]
}
```

### Channel

```javascript
{
  name: String,
  description: String,
  society: ObjectId (ref: Society),
  createdBy: ObjectId (ref: User),
  type: 'text' | 'announcements' | 'events',
  isDefault: Boolean,
  permissions: {
    canView: 'all' | 'members' | 'admins',
    canSend: 'all' | 'members' | 'admins'
  },
  // Access control for non-default channels
  allowedMembers: [ObjectId] (ref: User),
  accessRequests: [{
    user: ObjectId,
    requestedAt: Date,
    message: String
  }],
  lastMessage: ObjectId,
  lastActivity: Date,
  messageCount: Number,
  isArchived: Boolean
}
```

### Message

```javascript
{
  content: String,
  author: ObjectId (ref: User),
  channel: ObjectId (ref: Channel),
  society: ObjectId (ref: Society),
  isEdited: Boolean,
  isDeleted: Boolean,
  reactions: [{
    emoji: String,
    users: [ObjectId]
  }],
  readBy: [{
    user: ObjectId,
    readAt: Date
  }]
}
```

### Notification

```javascript
{
  recipient: ObjectId (ref: User),
  type: 'message' | 'mention' | 'announcement' | 'join_request' | 'join_approved' | 'role_change',
  title: String,
  message: String,
  data: {
    society: ObjectId,
    channel: ObjectId,
    message: ObjectId,
    fromUser: ObjectId
  },
  isRead: Boolean,
  readAt: Date
}
```

## 🔐 Security

- Passwords hashed with bcrypt
- JWT tokens for authentication
- Role-based access control
- Input validation with express-validator
- CORS configuration
- Rate limiting (with Redis)
- XSS protection

## 🚢 Deployment

### Using Docker

```bash
# Build and run with Docker Compose
docker-compose up -d
```

### Manual Deployment

1. Build the frontend:

   ```bash
   cd frontend
   npm run build
   ```

2. Set production environment variables

3. Start the backend:
   ```bash
   cd backend
   npm start
   ```

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Abdullah Janjua** - _Initial work_

## 🙏 Acknowledgments

- NUST for inspiring this project
- All contributors and testers
- Open source community for the amazing tools

---

Made with ❤️ for NUST students and societies
