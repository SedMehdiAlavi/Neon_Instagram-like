# Instagram-like REST API

A Django REST Framework backend for an Instagram-like social media application.

The project supports OTP authentication, JWT login, profiles, posts, likes, comments, saved posts, follows, personalized feed, stories, search, direct messages, API documentation, PostgreSQL, Redis, Celery, and Docker.

---

## Features

### Authentication
- OTP-based login with phone number
- JWT access and refresh tokens
- Refresh token blacklist logout
- OTP rate limiting
- Redis cache for OTP storage
- Celery-based asynchronous OTP sending
- Debug mode OTP printing

### Profiles
- Auto-created profile after user creation
- Username validation
- Public/private profiles
- Active/inactive profile visibility
- Profile list, retrieve, and update APIs

### Posts
- Create image/video posts
- Captions
- Automatic hashtag extraction from captions
- Post list, retrieve, update, and soft delete
- List posts by a specific user
- Like/unlike posts
- Save/unsave posts
- List saved posts
- Comments and nested replies

### Follows
- Follow users
- Unfollow users
- List my following users
- List my followers
- List any user's followers
- List any user's following users

### Feed
- Personalized feed
- Includes posts from followed users
- Includes current user's own posts
- Cursor pagination
- Custom ordering: latest, oldest, popular, discussed

### Stories
- Create story with image/video
- Optional story text
- Soft delete story
- Story feed from followed users
- Stories are visible for 24 hours after creation

### Direct Messages
- Two-person conversations
- Create or retrieve existing conversation
- Inbox with latest conversations
- Send text messages
- List messages in chronological order
- Cursor pagination for messages

### Search
- Search users by username
- Search posts by hashtag

### Documentation
- OpenAPI schema with drf-spectacular
- Swagger UI
- Redoc
- Sidecar assets for local Swagger/Redoc static files

### Infrastructure
- Dockerized app
- PostgreSQL database
- Redis cache and broker
- Celery worker
- Django admin panel

---

## Tech Stack

- Python 3.13
- Django
- Django REST Framework
- Simple JWT
- drf-spectacular
- PostgreSQL
- Redis
- Celery
- Docker
- Docker Compose

---

## Project Structure

```text
.
├── account/
│   ├── models/
│   ├── serializers/
│   ├── views/
│   ├── admin.py
│   ├── schema.py
│   ├── signals.py
│   └── urls.py
├── content/
│   ├── models/
│   ├── serializers/
│   ├── views/
│   ├── admin.py
│   ├── pagination.py
│   ├── schema.py
│   └── urls.py
├── core/
│   └── models.py
├── message/
│   ├── models/
│   ├── serializers/
│   ├── views/
│   ├── admin.py
│   ├── pagination.py
│   ├── schema.py
│   └── urls.py
├── instagram/
│   ├── settings.py
│   ├── celery.py
│   ├── urls.py
│   └── wsgi.py
├── utils/
│   ├── otp.py
│   └── sms.py
├── Dockerfile
├── docker-compose.yml
├── entrypoint.sh
├── requirements.txt
├── .env
└── manage.py
```

---

## Environment Variables

Create a `.env` file in the project root, next to `manage.py`.

```env
SECRET_KEY=django-insecure-change-me
DEBUG=True
ALLOWED_HOSTS=127.0.0.1,localhost,0.0.0.0

USE_POSTGRES=True
POSTGRES_DB=instagram_db
POSTGRES_USER=instagram_user
POSTGRES_PASSWORD=instagram_password
POSTGRES_HOST=db
POSTGRES_PORT=5432
POSTGRES_CONN_MAX_AGE=60

REDIS_URL=redis://redis:6379/1
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/2

OTP_TTL_SECONDS=120
OTP_MAX_ATTEMPTS=3
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_DEBUG_RETURN_CODE=False

KAVENEGAR_API_KEY=your-real-api-key
KAVENEGAR_OTP_TEMPLATE=instagramverify
KAVENEGAR_TIMEOUT=20
KAVENEGAR_SENDER=
```

For local development without Docker, use local Redis/PostgreSQL hosts:

```env
POSTGRES_HOST=127.0.0.1
REDIS_URL=redis://127.0.0.1:6379/1
CELERY_BROKER_URL=redis://127.0.0.1:6379/0
CELERY_RESULT_BACKEND=redis://127.0.0.1:6379/2
```

---

## Run with Docker

### 1. Build and start containers

```bash
docker compose up --build
```

This starts:

- Django web app
- PostgreSQL
- Redis
- Celery worker

### 2. Create a superuser

```bash
docker compose exec web python manage.py createsuperuser
```

### 3. Open the project

```text
Admin:   http://127.0.0.1:8000/admin/
Swagger: http://127.0.0.1:8000/api/docs/
Redoc:   http://127.0.0.1:8000/api/redoc/
Schema:  http://127.0.0.1:8000/api/schema/
```

---

## Useful Docker Commands

```bash
docker compose ps
docker compose logs web
docker compose logs celery
docker compose logs db
docker compose logs redis
docker compose exec web python manage.py migrate
docker compose exec web python manage.py shell
docker compose exec web python manage.py spectacular --file schema.yml --validate
docker compose down
docker compose down -v
```

`docker compose down -v` removes PostgreSQL and Redis volumes.

---

## Run Locally Without Docker

### 1. Create virtual environment

```bash
python -m venv .venv
source .venv/bin/activate
```

On Windows:

```bash
.venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Start PostgreSQL and Redis

Make sure PostgreSQL and Redis are running locally.

### 4. Apply migrations

```bash
python manage.py migrate
```

### 5. Create superuser

```bash
python manage.py createsuperuser
```

### 6. Run Django server

```bash
python manage.py runserver
```

### 7. Run Celery worker

Open another terminal:

```bash
celery -A instagram worker -l info
```

---

## Main API Endpoints

### Auth

```http
POST /account/request-otp/
POST /account/verify-otp/
POST /account/logout/
```

### Profiles

```http
GET    /account/profiles/
GET    /account/profiles/{id}/
PUT    /account/profiles/{id}/
PATCH  /account/profiles/{id}/
```

### Follows

```http
GET    /account/follows/
POST   /account/follows/
DELETE /account/follows/{to_user_id}/

GET /account/follows/followers/
GET /account/follows/users/{user_id}/followers/
GET /account/follows/users/{user_id}/following/
```

### Posts

```http
GET    /content/posts/
POST   /content/posts/
GET    /content/posts/{id}/
PUT    /content/posts/{id}/
PATCH  /content/posts/{id}/
DELETE /content/posts/{id}/

GET /content/posts/user/{user_id}/
```

### Likes

```http
POST   /content/likes/
DELETE /content/likes/{post_id}/
```

### Saved Posts

```http
GET    /content/saved-posts/
POST   /content/saved-posts/
GET    /content/saved-posts/{post_id}/
DELETE /content/saved-posts/{post_id}/
```

### Comments

```http
GET  /content/posts/{post_id}/comments/
POST /content/posts/{post_id}/comments/

GET    /content/comments/{id}/
DELETE /content/comments/{id}/
```

### Feed

```http
GET /content/feed/
GET /content/feed/?ordering=latest
GET /content/feed/?ordering=oldest
GET /content/feed/?ordering=popular
GET /content/feed/?ordering=discussed
```

### Search

```http
GET /content/search/users/?q=username
GET /content/search/posts/?q=django
GET /content/search/posts/?q=%23django
```

### Stories

```http
GET    /content/stories/
POST   /content/stories/
GET    /content/stories/{id}/
DELETE /content/stories/{id}/

GET /content/stories/feed/
```

### Direct Messages

```http
GET    /messages/conversations/
POST   /messages/conversations/
GET    /messages/conversations/{id}/
DELETE /messages/conversations/{id}/

GET  /messages/conversations/{conversation_id}/messages/
POST /messages/conversations/{conversation_id}/messages/
GET  /messages/conversations/{conversation_id}/messages/{id}/
```

---

## Authentication Flow

### 1. Request OTP

```http
POST /account/request-otp/
Content-Type: application/json

{
  "phone": "9123456789"
}
```

In `DEBUG=True`, the OTP is printed in the terminal.  
In `DEBUG=False`, the OTP is sent asynchronously using the configured SMS provider.

### 2. Verify OTP

```http
POST /account/verify-otp/
Content-Type: application/json

{
  "phone": "9123456789",
  "otp": "123456"
}
```

Successful response:

```json
{
  "access": "ACCESS_TOKEN",
  "refresh": "REFRESH_TOKEN",
  "user": {
    "id": 1,
    "phone": "9123456789"
  }
}
```

### 3. Use JWT token

```http
Authorization: Bearer ACCESS_TOKEN
```

### 4. Logout

```http
POST /account/logout/
Authorization: Bearer ACCESS_TOKEN
Content-Type: application/json

{
  "refresh": "REFRESH_TOKEN"
}
```

---

## Media Uploads

Posts and stories support image/video uploads using `multipart/form-data`.

Example post creation:

```http
POST /content/posts/
Authorization: Bearer ACCESS_TOKEN
Content-Type: multipart/form-data

media=file
caption=This is my first post with #django and #api
```

Hashtags are automatically extracted from the caption.

---

## Admin Panel

The admin panel includes management for:

- Users
- Profiles
- Follows
- Posts
- Hashtags
- Comments
- Likes
- Saved posts
- Stories
- Conversations
- Direct messages

Admin URL:

```text
http://127.0.0.1:8000/admin/
```

---

## Development Notes

### OTP behavior

- `DEBUG=True`: OTP is printed to the terminal.
- `DEBUG=False`: OTP is sent asynchronously through Celery.

### Celery

Celery uses Redis as the broker.

```bash
celery -A instagram worker -l info
```

### Redis usage

Redis is used for:

- OTP cache
- OTP cooldown
- DRF throttling cache
- Celery broker/result backend

### PostgreSQL

PostgreSQL is enabled when:

```env
USE_POSTGRES=True
```

If disabled, Django falls back to SQLite.

---

## Troubleshooting

### Redis port already in use

If Docker fails with:

```text
address already in use: 6379
```

Do not expose Redis port in `docker-compose.yml`, or stop the local Redis service.

### PostgreSQL port already in use

If port `5432` is already in use, remove the `ports` section for the database service or stop the local PostgreSQL service.

### Rebuild containers from scratch

```bash
docker compose down -v
docker compose up --build
```

### Check database connection

```bash
docker compose exec web python manage.py dbshell
```

Then run:

```sql
SELECT current_database();
```

Expected database:

```text
instagram_db
```

### Check Redis cache

```bash
docker compose exec web python manage.py shell
```

```python
from django.core.cache import cache

cache.set("test", "ok", timeout=60)
print(cache.get("test"))
```

Expected output:

```text
ok
```

### Check Celery worker

```bash
docker compose exec celery celery -A instagram inspect ping
```

Expected output includes:

```text
pong
```

---

## Recommended Final Checks

Before submission:

```bash
python manage.py check
python manage.py makemigrations --check
python manage.py migrate
python manage.py spectacular --file schema.yml --validate
```

With Docker:

```bash
docker compose exec web python manage.py check
docker compose exec web python manage.py spectacular --file schema.yml --validate
```

---

## License

This project is created for educational purposes as a final backend project.
