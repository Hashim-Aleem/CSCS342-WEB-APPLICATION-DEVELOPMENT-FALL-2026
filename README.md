# ANDAAZ - Online Clothing Store Management System

A full-stack online clothing store made for the Web Application Development course.

**Group member:** Hashim Aleem (individual project)

## Credits

The page designs, CSS, images and product data are adapted from my group's Final Year Project (Andaaz). The Django backend, SQLite database and API connection were made for this course. Product names and pictures belong to their brands and are used for study only.

## Technologies

| Part | Technology |
|---|---|
| Frontend | React, React Router, Fetch API, CSS3 |
| Backend | Django, Django REST Framework |
| Database | SQLite |
| Version control | Git and GitHub |

## Features

**Customers** can register, log in, edit their profile, search and filter products, manage a cart and wishlist, place cash-on-delivery orders and see their order history.

**Admins** can view a dashboard, add/edit/delete products and categories, upload product pictures, view customers and update order status.

**Smart features**

- **AI recommendations:** "Recommended for you" and "You may also like" use TF-IDF and cosine similarity (see `backend/recommendations/engine.py`).
- **Live notifications:** customers are told when their order status changes, and admins when a new order arrives.
- **Reviews:** customers can rate and review products after their order is completed.
- **Order tracking:** customers can follow an order's progress and cancel it while it is pending.
- **Charts and file upload:** sales charts on the dashboard and product picture uploads.

## First-time setup (Windows, Command Prompt)

From the project folder:

    cd backend
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py import_products
    python manage.py createsuperuser

    cd ..\frontend
    npm install

`import_products` adds the products and downloads their pictures (needs internet once). `createsuperuser` makes your admin account; enter an email, because the website logs in by email.

## Run the project (two Command Prompt windows)

Window 1, from the project folder:

    cd backend
    venv\Scripts\activate
    python manage.py runserver

Window 2, from the project folder:

    cd frontend
    npm run dev

Then open http://localhost:5173

## Run the tests

    cd backend
    venv\Scripts\activate
    python manage.py test

## Main API addresses

| Address | Methods | Who |
|---|---|---|
| `/api/auth/register/`, `/api/auth/login/` | POST | Everyone |
| `/api/auth/logout/` | POST | Logged in |
| `/api/auth/profile/` | GET, PATCH | Logged in |
| `/api/products/`, `/api/categories/` | GET | Everyone |
| `/api/products/`, `/api/categories/` | POST | Admin |
| `/api/products/<id>/`, `/api/categories/<id>/` | PATCH, DELETE | Admin |
| `/api/cart/` | GET, POST | Logged in |
| `/api/cart/<id>/` | PATCH, DELETE | Logged in |
| `/api/wishlist/` | GET, POST | Logged in |
| `/api/wishlist/<id>/` | DELETE | Logged in |
| `/api/orders/` | GET, POST | Logged in |
| `/api/auth/change-password/` | POST | Logged in |
| `/api/orders/<id>/cancel/` | POST | The customer who ordered |
| `/api/products/<id>/reviews/` | GET | Everyone |
| `/api/products/<id>/reviews/` | POST | Customers who received it |
| `/api/reviews/<id>/` | PATCH, DELETE | The writer (admins can delete) |
| `/api/recommendations/`, `/api/products/<id>/similar/` | GET | Everyone |
| `/api/notifications/` | GET | Logged in |
| `/api/customers/`, `/api/admin/dashboard/`, `/api/admin/orders/` | GET | Admin |
| `/api/admin/orders/<id>/` | PATCH | Admin |
