<div align="center">

  <a href="https://trendzide.vercel.app/">
    <img src="./frontend/src/assets/mylogo.png" alt="TrendZide Logo" width="220" />
  </a>

  <h1>TRENDZIDE — Fashion E-Commerce Platform</h1>

  <p>
    <strong>Elevate Your Style.</strong> A modern, full-stack MERN fashion e-commerce platform with color-wise galleries, per-size dynamic pricing, real-time inventory control, wishlist, quick-view lightbox, Stripe payments, and a full-featured Admin Dashboard.
  </p>

  <!-- Live Links Badges -->
  <p>
    <a href="https://trendzide.vercel.app/">
      <img src="https://img.shields.io/badge/Storefront-Live_Demo-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Storefront" />
    </a>
    <a href="https://trendzide-admin.vercel.app/">
      <img src="https://img.shields.io/badge/Admin_Panel-Live_Demo-e11d48?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Admin Panel" />
    </a>
    <a href="https://trendzide-backend.vercel.app/">
      <img src="https://img.shields.io/badge/Backend_API-Online-16a34a?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Backend API" />
    </a>
  </p>

  <!-- Tech Stack Badges -->
  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Vite-6%2F7-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Node.js-Express_5-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js & Express" />
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Cloudinary-Media-3448C5?style=flat-square&logo=cloudinary&logoColor=white" alt="Cloudinary" />
    <img src="https://img.shields.io/badge/Stripe-Payments-635BFF?style=flat-square&logo=stripe&logoColor=white" alt="Stripe" />
    <img src="https://img.shields.io/badge/License-MIT-black?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#-live-deployments">Live Links</a> •
    <a href="#-key-features">Features</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-screenshots">Screenshots</a> •
    <a href="#-getting-started">Setup</a> •
    <a href="#-api-endpoints">API</a>
  </p>

</div>

---

## 🌐 Live Deployments

| Application | Description | Live URL | Local Dev Port |
| :--- | :--- | :--- | :--- |
| **Storefront (`frontend/`)** | Customer-facing fashion e-commerce web app | [trendzide.vercel.app](https://trendzide.vercel.app/) | `http://localhost:5173` |
| **Admin Panel (`admin/`)** | Product, inventory, pricing & order management | [trendzide-admin.vercel.app](https://trendzide-admin.vercel.app/) | `http://localhost:5174` |
| **REST API (`backend/`)** | Express 5 serverless backend connected to MongoDB Atlas | [trendzide-backend.vercel.app](https://trendzide-backend.vercel.app/) | `http://localhost:4000` |

---

## ✨ Key Features

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🛍️ Customer Storefront</h3>
      <ul>
        <li><strong>Interactive Product Cards</strong> — Switch color swatches directly on cards, smooth hover crossfade to 2nd image, Quick-View image gallery modal (Eye), and one-click Wishlist (Heart).</li>
        <li><strong>Color-Wise & Size-Only Views</strong> — Dynamic image gallery switching per color, live per-size pricing, and real-time stock badges.</li>
        <li><strong>Smart Cart & Wishlist</strong> — Quantity <code>−</code> / <code>+</code> steppers capped by available stock, persistent wishlist page (<code>/wishlist</code>), and synced user cart.</li>
        <li><strong>Checkout & Payments</strong> — Cash on Delivery (COD) and Stripe (Visa/Master) checkout with payment verification and live order tracking.</li>
        <li><strong>Search, Filter & Sort</strong> — Filter by category, subcategory, live search, and price sorting.</li>
      </ul>
    </td>
    <td width="33%" valign="top">
      <h3>📊 Admin Dashboard</h3>
      <ul>
        <li><strong>Flexible Product Creation</strong> — Choose <em>No Colors (Sizes Only)</em> or <em>Color-wise (Images, Sizes, Prices & Stock per Color)</em>.</li>
        <li><strong>Per-Size Dynamic Pricing</strong> — Assign different prices and stock quantities for each size (<code>S</code>–<code>XXL</code>) and color, with quick <em>Apply to All</em> helpers.</li>
        <li><strong>Full Product Editor</strong> — Edit every field (images, name, description, category, type, bestseller, colors, sizes, prices, stock) without re-uploading untouched photos.</li>
        <li><strong>Inventory Visibility</strong> — Detailed per-size & color-wise stock breakdown in Product List plus safe delete confirmation modal.</li>
        <li><strong>Order Management</strong> — View color/size/price details for all orders and update fulfillment status in real time.</li>
      </ul>
    </td>
    <td width="33%" valign="top">
      <h3>⚙️ Backend & Inventory</h3>
      <ul>
        <li><strong>Atomic Stock Management</strong> — Automatically validates & deducts stock when orders are placed using atomic MongoDB queries.</li>
        <li><strong>Oversell Protection & Rollback</strong> — Prevents ordering more than available stock and automatically restores reserved stock on failed/cancelled Stripe checkouts.</li>
        <li><strong>JWT Authentication</strong> — Secure bcrypt password hashing and role-based JWT middleware for users and admin.</li>
        <li><strong>Cloudinary Media Pipeline</strong> — Multi-file upload support via Multer with collision-safe filenames and CDN delivery.</li>
        <li><strong>Serverless Ready</strong> — Connection pooling and automatic DNS fallback for reliable MongoDB Atlas connectivity on Vercel and Windows.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🏗️ Architecture

```mermaid
flowchart LR
    Customer["🛍️ Storefront\n(React + Vite)"] -->|REST API| API["⚡ Backend API\n(Node.js + Express 5)"]
    Admin["📊 Admin Panel\n(React + Vite)"] -->|Admin JWT + FormData| API
    API -->|Mongoose ODM| DB[("🍃 MongoDB Atlas\n(Products, Users, Orders)")]
    API -->|Image Uploads| Cloud["☁️ Cloudinary CDN"]
    API -->|Checkout Sessions| Stripe["💳 Stripe API"]
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend & Admin** | React 19, Vite, Tailwind CSS, React Router v7, Axios, React Toastify |
| **Backend** | Node.js (ESM), Express 5, Mongoose, Multer, JWT, Bcrypt, Validator |
| **Database & Storage** | MongoDB Atlas, Cloudinary |
| **Payments & Hosting** | Stripe Checkout, Vercel (Serverless + Static Hosting) |

---

## 📁 Folder Structure

```text
E-commerce-Website/
├── admin/                   # Admin Panel (React + Vite — port 5174)
│   ├── public/              # TrendZide favicons & webmanifest
│   └── src/
│       ├── components/      # Login, Navbar, Sidebar
│       └── pages/           # Add, Edit, List, Orders
│
├── backend/                 # Express 5 REST API (port 4000)
│   ├── config/              # MongoDB Atlas & Cloudinary config
│   ├── controllers/         # product, user, cart, order logic
│   ├── middleware/          # auth, adminAuth, multer
│   ├── models/              # Mongoose schemas (variants, stock, orders)
│   ├── routes/              # API routers
│   └── server.js            # App entry point (local + Vercel serverless)
│
└── frontend/                # Customer Storefront (React + Vite — port 5173)
    ├── public/              # TrendZide favicons & webmanifest
    └── src/
        ├── components/      # ProductItem, ProductImageModal, Navbar, Hero, ...
        ├── context/         # ShopContext (cart, wishlist, variants, quick-view)
        └── pages/           # Home, Collection, Product, Cart, Wishlist, PlaceOrder, Orders, Verify, Login
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/widushan/E-commerce-Website.git
cd E-commerce-Website
```

### 2. Configure Environment Variables

Create `.env` files inside each directory (never commit `.env` files — they are ignored in `.gitignore`):

<details>
<summary><strong>📄 <code>backend/.env</code></strong></summary>

```env
PORT=4000
MONGODB_URL="mongodb+srv://<username>:<password>@<cluster>.mongodb.net"
CLOUDINARY_NAME="<your_cloud_name>"
CLOUDINARY_API_KEY="<your_api_key>"
CLOUDINARY_SECRET_KEY="<your_api_secret>"
JWT_SECRET="<your_jwt_secret>"
ADMIN_EMAIL="<admin_email>"
ADMIN_PASSWORD="<admin_password>"
STRIPE_SECRET_KEY="<your_stripe_secret_key>"
```

</details>

<details>
<summary><strong>📄 <code>frontend/.env</code></strong></summary>

```env
VITE_BACKEND_URL=http://localhost:4000
```

</details>

<details>
<summary><strong>📄 <code>admin/.env</code></strong></summary>

```env
VITE_BACKEND_URL=http://localhost:4000
```

</details>

### 3. Install Dependencies & Run Separately

Open **3 separate terminals** from the repository root:

```bash
# Terminal 1 — Backend API (http://localhost:4000)
cd backend
npm install
npm run server
```

```bash
# Terminal 2 — Customer Storefront (http://localhost:5173)
cd frontend
npm install
npm run dev
```

```bash
# Terminal 3 — Admin Panel (http://localhost:5174)
cd admin
npm install
npm run dev
```

---

## 🔗 API Endpoints

<details>
<summary><strong>👤 User & Auth (<code>/api/user</code>)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/user/register` | Public | Register a new customer account |
| `POST` | `/api/user/login` | Public | Customer login (returns JWT) |
| `POST` | `/api/user/admin` | Public | Admin login (returns Admin JWT) |

</details>

<details>
<summary><strong>📦 Products & Inventory (<code>/api/product</code>)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/product/list` | Public | List all products with color/size variants & stock |
| `POST` | `/api/product/single` | Public | Get full details of a single product |
| `POST` | `/api/product/add` | Admin | Create product (size-only or color-wise with images) |
| `POST` | `/api/product/update` | Admin | Full product update (images, details, variants, stock) |
| `POST` | `/api/product/update-variants` | Admin | Update product variants, pricing & stock quantities |
| `POST` | `/api/product/remove` | Admin | Delete a product |

</details>

<details>
<summary><strong>🛒 Cart (<code>/api/cart</code>)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/cart/get` | User | Fetch authenticated user's cart |
| `POST` | `/api/cart/add` | User | Add item variant & quantity (stock-validated) |
| `POST` | `/api/cart/update` | User | Update cart item quantity or remove item |

</details>

<details>
<summary><strong>🧾 Orders & Payments (<code>/api/order</code>)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/order/place` | User | Place Cash on Delivery order (atomically deducts stock) |
| `POST` | `/api/order/visamaster` | User | Create Stripe Checkout session & reserve stock |
| `POST` | `/api/order/verifyVisamaster` | User | Verify Stripe payment (or restore stock on cancellation) |
| `POST` | `/api/order/userorders` | User | Get logged-in user's order history |
| `POST` | `/api/order/list` | Admin | List all customer orders |
| `POST` | `/api/order/status` | Admin | Update order fulfillment status |

</details>

---

## 📸 Screenshots

### 📊 Admin Panel

<p align="center">
  <img src="https://github.com/user-attachments/assets/818445c0-09bd-4436-9b60-1abe5dbda04e" alt="TrendZide Admin Panel" width="100%" />
</p>

### 🛍️ Storefront Showcase

<table>
  <tr>
    <td><img src="https://github.com/user-attachments/assets/0aa3330d-4c83-4fed-abe0-d79a1ba7969e" alt="Storefront Home" /></td>
    <td><img src="https://github.com/user-attachments/assets/d94c8045-b5dc-4a4b-a565-6b02115bb43e" alt="Collections" /></td>
  </tr>
  <tr>
    <td><img src="https://github.com/user-attachments/assets/11a058d7-303a-4236-82dd-272efd1b6ae1" alt="Product View" /></td>
    <td><img src="https://github.com/user-attachments/assets/378f4881-0934-4f5c-85c3-1bfc5343d2fe" alt="Cart & Checkout" /></td>
  </tr>
  <tr>
    <td><img src="https://github.com/user-attachments/assets/263d9bd9-c1a7-4db2-a55f-57ad60585695" alt="Order Flow" /></td>
    <td><img src="https://github.com/user-attachments/assets/19de1cab-abe9-4fcc-8f20-56d11f6a2e87" alt="Orders Page" /></td>
  </tr>
  <tr>
    <td><img src="https://github.com/user-attachments/assets/39b398f0-081f-4e5c-95ff-28704744bf4e" alt="About Page" /></td>
    <td><img src="https://github.com/user-attachments/assets/aa710ea2-6a9d-433b-af08-0a0819cb901" alt="Contact Page" /></td>
  </tr>
</table>

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to open an issue or submit a pull request.

## 📄 License

This project is licensed under the **MIT License**.

---

<div align="center">
  <p><strong>Built with ❤️ by <a href="https://github.com/widushan">widushan</a></strong></p>
  <p>
    <a href="https://github.com/widushan">
      <img src="https://img.shields.io/badge/GitHub-widushan-181717?style=flat-square&logo=github" alt="GitHub" />
    </a>
    <a href="mailto:widushanp@gmail.com">
      <img src="https://img.shields.io/badge/Email-widushanp%40gmail.com-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email" />
    </a>
  </p>
</div>
