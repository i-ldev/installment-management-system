# Installment Management System

A full-stack web application designed to help businesses manage installment-based sales. The system allows administrators to manage customers, products, installment plans, payments, and user accounts through a modern and responsive interface.

---

## Features

- Secure User Authentication
- Admin Dashboard
- Customer Management
- Product Management
- Installment Plan Management
- Payment Tracking
- Payment History
- Search and Filter
- Responsive User Interface

---

## Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios

### Backend
- Node.js
- Express.js

### Database
- MongoDB
- Mongoose

### Authentication
- JSON Web Token (JWT)

---

## Project Structure

```
Installment-Management-System/
│
├── client/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── server/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   ├── package.json
│   └── server.js
│
├── .gitignore
├── README.md
└── package.json (if applicable)
```

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/i-ldev/Installment-Management-System.git
```

### 2. Navigate to the Project

```bash
cd Installment-Management-System
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
```

### 4. Install Backend Dependencies

```bash
cd ../server
npm install
```

---

## Environment Variables

Create a `.env` file inside the `server` folder with the following variables:

```env
PORT=
MONGO_URI=
JWT_SECRET=
```

---

## Running the Application

### Start the Backend

```bash
cd server
npm run dev
```

### Start the Frontend

```bash
cd client
npm run dev
```

The frontend will typically run on:

```
http://localhost:5173
```

The backend will typically run on:

```
http://localhost:5000
```

---

## Demo Login

If you have created a demo account, use the credentials below.

```
Username:admin@shop.com
Password:password123
```

> Leave these blank until you create a demo account.

---

## Future Improvements

- Email Notifications
- Customer Payment Reminders
- Multi-Branch Support
- Dark Mode

---

## Author

**Ibrahim Ahmadzai**

Full Stack Web Developer

GitHub: https://github.com/i-ldev