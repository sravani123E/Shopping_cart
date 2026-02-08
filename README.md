# Fullstack Shopping Cart

A fullstack e-commerce shopping cart application built with **Go (Gin + GORM)** backend and **React** frontend, as per the project specification.

## Features

- **User management**: Sign up and login with JWT authentication (single token per user)
- **Items catalog**: Browse all available products
- **Shopping cart**: Add items to cart, view cart contents
- **Checkout**: Convert cart to order
- **Order history**: View placed orders

## Tech Stack

### Backend
- [Gin](https://github.com/gin-gonic/gin) - Web framework
- [GORM](https://github.com/go-gorm/gorm) - ORM (SQLite)
- [golang-jwt/jwt](https://github.com/golang-jwt/jwt) - JWT authentication
- [bcrypt](https://golang.org/x/crypto/bcrypt) - Password hashing

### Frontend
- React 19 + Vite
- React Router
- Fetch API for backend communication

## Prerequisites

- **Node.js 18+** (required for both frontend and Node.js backend)
- **Go 1.21+** (optional, for Go backend)

## Quick Start

### Option A: Node.js Backend (recommended if Go is not installed)

```bash
cd backend-node
npm install
npm start
```

### Option B: Go Backend

```bash
cd backend
go mod download
go run main.go
```

Backend runs on `http://localhost:8080`

### 2. Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` (Vite default)

### 3. Run Tests (Optional)

```bash
cd backend
go test ./...
```

### 3. Use the App

1. **Sign up** - Create a new account (click "Don't have an account? Sign Up")
2. **Login** - Enter username and password
3. **Shop** - Click items to add them to your cart
4. **Cart** - Click "Cart" button to see cart items
5. **Order History** - Click "Order History" to see your orders
6. **Checkout** - Click "Checkout" to place an order

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /users | Create user |
| GET | /users | List users |
| POST | /users/login | Login (returns token) |
| POST | /items | Create item |
| GET | /items | List items |
| POST | /carts | Add item to cart (auth required) |
| GET | /carts | List user's carts (auth required) |
| POST | /orders | Create order from cart (auth required) |
| GET | /orders | List user's orders (auth required) |

## Project Structure

```
Shopping_cart/
├── backend/          # Go backend (Gin + GORM)
├── backend-node/     # Node.js backend (Express, use when Go not installed)
├── frontend/
│   └── src/
│       ├── api.js    # API client
│       ├── pages/    # Login, Items
│       └── App.jsx
└── README.md
```

## Seed Data

The backend seeds 5 sample items (Laptop, Mouse, Keyboard, Monitor, Headphones) on first run.
