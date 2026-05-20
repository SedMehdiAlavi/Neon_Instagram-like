# Instagram Clone API & Frontend

A Django REST Framework Instagram-like project with OTP authentication, JWT auth, profiles, posts, hashtags, likes, comments, saved posts, follows, stories, direct messages, search, feed/explore, Swagger documentation, Docker, PostgreSQL, Redis, and Celery.

The project includes a simple Django-rendered frontend for testing and demonstrating the main flows.

---

## Main Features

### Authentication
- OTP login with phone number
- JWT access and refresh tokens
- Refresh token blacklist on logout
- Debug OTP provider for development
- Kavenegar SMS provider for production
- Async OTP sending with Celery

### Profiles
- Auto-created profile for each user
- Username, full name, biography, image
- Public/private profile support
- Active/inactive profile filtering
- Profile update
- Public profile page
- Followers and following counts
- Follow/unfollow users from search and public profile

### Posts
- Create image/video posts
- Caption support
- Automatic hashtag extraction from caption
- Post list, retrieve, update, soft delete
- User posts endpoint
- Like/unlike posts
- Save/unsave posts
- Saved posts list
- Comment and nested replies
- Soft delete comments
- Like and comment counts

### Feed and Explore
- Feed includes:
  - Current user's posts
  - Followed users' posts
  - Public users' posts
- Default feed ordering by most liked posts
- Other ordering options:
  - latest
  - oldest
  - popular
  - discussed
- Cursor pagination for feed
- Explore page with search tabs:
  - Users
  - Posts by hashtag

### Stories
- Create story with image/video
- Optional story text
- Story feed from followed users
- Stories are visible for 24 hours
- Soft delete stories

### Direct Messages
- Two-person conversations
- Inbox / latest chats
- Text messages
- Messages listed in chronological order
- Soft delete conversations
- Soft delete direct messages
- Simple frontend messages page

### API Documentation
- Swagger UI with drf-spectacular
- ReDoc
- API schema validation

### Admin Panel
- Admin configuration for main models
- Search, filters, autocomplete fields
- Soft delete / restore admin actions for supported models

### Frontend Pages
The frontend is implemented using Django templates, static CSS, and vanilla JavaScript.

Available pages:

- `/` - Login page
- `/home/` - Home feed
- `/explore/` - Explore and search
- `/profile/` - Current user's profile
- `/users/<user_id>/` - Public profile page
- `/direct/` - Direct messages

---

## Tech Stack

- Python
- Django
- Django REST Framework
- Simple JWT
- drf-spectacular
- PostgreSQL
- Redis
- Celery
- Docker / Docker Compose
- Vanilla JavaScript
- HTML / CSS

---

## Project Structure

```text
.
├── account/
│   ├── models/
│   ├── serializers/
│   ├── views/
│   ├── utils/
│   ├── admin.py
│   ├── schema.py
│   └── urls.py
│
├── content/
│   ├── models/
│   ├── serializers/
│   ├── views/
│   ├── utils/
│   ├── admin.py
│   ├── pagination.py
│   ├── permissions.py
│   ├── schema.py
│   └── urls.py
│
├── message/
│   ├── models/
│   ├── serializers/
│   ├── views/
│   ├── admin.py
│   ├── pagination.py
│   ├── permissions.py
│   ├── schema.py
│   └── urls.py
│
├── core/
│   └── views.py
│
├── instagram/
│   ├── settings.py
│   ├── urls.py
│   ├── celery.py
│   └── wsgi.py
│
├── templates/
│   └── frontend/
│       ├── base.html
│       ├── includes/
│       │   └── sidebar.html
│       ├── login.html
│       ├── home.html
│       ├── explore.html
│       ├── profile.html
│       ├── public_profile.html
│       └── messages.html
│
├── static/
│   └── frontend/
│       ├── css/
│       │   ├── base.css
│       │   ├── login.css
│       │   ├── home.css
│       │   ├── explore.css
│       │   ├── profile.css
│       │   ├── public_profile.css
│       │   └── messages.css
│       ├── js/
│       │   ├── api.js
│       │   ├── base.js
│       │   ├── login.js
│       │   ├── home.js
│       │   ├── explore.js
│       │   ├── profile.js
│       │   ├── public_profile.js
│       │   └── messages.js
│       └── assets/
│           └── images/
│
├── media/
├── Dockerfile
├── docker-compose.yml
├── entrypoint.sh
├── requirements.txt
├── manage.py
└── .env
```

---

## Environment Variables

Create a `.env` file in the project root.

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

For local development without Docker, change:

```env
POSTGRES_HOST=127.0.0.1
REDIS_URL=redis://127.0.0.1:6379/1
CELERY_BROKER_URL=redis://127.0.0.1:6379/0
CELERY_RESULT_BACKEND=redis://127.0.0.1:6379/2
```

---

## Running with Docker

Build and start the project:

```bash
docker compose up --build
```

Run migrations manually if needed:

```bash
docker compose exec web python manage.py migrate
```

Create superuser:

```bash
docker compose exec web python manage.py createsuperuser
```

Open the app:

```text
http://127.0.0.1:8000/
```

Open admin:

```text
http://127.0.0.1:8000/admin/
```

Open Swagger docs:

```text
http://127.0.0.1:8000/api/docs/
```

Open ReDoc:

```text
http://127.0.0.1:8000/api/redoc/
```

Stop containers:

```bash
docker compose down
```

Stop and remove volumes:

```bash
docker compose down -v
```

Warning: `docker compose down -v` deletes PostgreSQL and Redis volumes.

---

## Running Locally Without Docker

Install dependencies:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Run Redis locally:

```bash
redis-server
```

Run migrations:

```bash
python manage.py migrate
```

Create superuser:

```bash
python manage.py createsuperuser
```

Start Django:

```bash
python manage.py runserver
```

Start Celery worker in another terminal:

```bash
celery -A instagram worker -l info
```

---

## Useful Commands

Check project:

```bash
python manage.py check
```

Create migrations:

```bash
python manage.py makemigrations
```

Apply migrations:

```bash
python manage.py migrate
```

Validate OpenAPI schema:

```bash
python manage.py spectacular --file schema.yml --validate
```

Run Django shell:

```bash
python manage.py shell
```

---

## Main Frontend Routes

```text
GET /
Login page

GET /home/
Home feed page

GET /explore/
Explore and search page

GET /profile/
Current user's profile page

GET /users/<user_id>/
Public profile page

GET /direct/
Direct messages page
```

---

## Main API Routes

### Auth

```http
POST /account/request-otp/
POST /account/verify-otp/
POST /account/logout/
```

### Profiles

```http
GET    /account/profiles/
GET    /account/profiles/me/
PATCH  /account/profiles/me/
GET    /account/profiles/user/<user_id>/
GET    /account/profiles/<id>/
PATCH  /account/profiles/<id>/
```

### Follows

```http
GET    /account/follows/
POST   /account/follows/
DELETE /account/follows/<to_user_id>/

GET /account/follows/followers/
GET /account/follows/users/<user_id>/followers/
GET /account/follows/users/<user_id>/following/
```

### Posts

```http
GET    /content/posts/
POST   /content/posts/
GET    /content/posts/<id>/
PATCH  /content/posts/<id>/
DELETE /content/posts/<id>/

GET /content/posts/user/<user_id>/
```

### Feed

```http
GET /content/feed/?ordering=popular
GET /content/feed/?ordering=latest
GET /content/feed/?ordering=oldest
GET /content/feed/?ordering=discussed
```

### Likes

```http
POST   /content/likes/
DELETE /content/likes/<post_id>/
```

### Saved Posts

```http
GET    /content/saved-posts/
POST   /content/saved-posts/
GET    /content/saved-posts/<post_id>/
DELETE /content/saved-posts/<post_id>/
```

### Comments

```http
GET    /content/posts/<post_id>/comments/
POST   /content/posts/<post_id>/comments/
GET    /content/comments/<id>/
DELETE /content/comments/<id>/
```

### Stories

```http
GET    /content/stories/
POST   /content/stories/
GET    /content/stories/<id>/
DELETE /content/stories/<id>/
GET    /content/stories/feed/
```

### Search

```http
GET /content/search/users/?q=<username>
GET /content/search/posts/?q=<hashtag>
```

### Direct Messages

```http
GET    /messages/conversations/
POST   /messages/conversations/
GET    /messages/conversations/<id>/
DELETE /messages/conversations/<id>/

GET    /messages/conversations/<conversation_id>/messages/
POST   /messages/conversations/<conversation_id>/messages/
GET    /messages/conversations/<conversation_id>/messages/<id>/
DELETE /messages/conversations/<conversation_id>/messages/<id>/
```

---

## Authentication Flow

1. User enters phone number.
2. Frontend calls:

```http
POST /account/request-otp/
```

3. User enters OTP code.
4. Frontend calls:

```http
POST /account/verify-otp/
```

5. Backend returns:

```json
{
  "access": "jwt-access-token",
  "refresh": "jwt-refresh-token",
  "user": {
    "id": 1,
    "phone": "9123456789"
  }
}
```

6. Frontend stores tokens in `localStorage`.
7. Authenticated API calls use:

```http
Authorization: Bearer <access-token>
```

8. Logout sends refresh token to:

```http
POST /account/logout/
```

Then frontend clears `localStorage`.

---

## Frontend Notes

The frontend is intentionally simple and uses:

- Django templates
- Vanilla JavaScript
- Static CSS
- JWT tokens stored in `localStorage`

Shared JavaScript files:

```text
api.js
Shared API client, token helpers, URLs, logout helper.

base.js
Shared logout button handler.

login.js
OTP request and verify.

home.js
Feed, stories, create post, create story, like, save, comments.

explore.js
Search page with Users and Posts tabs.

profile.js
Current user's profile edit page.

public_profile.js
Public profile page, posts, follow/unfollow.

messages.js
Inbox, conversations, and direct messages.
```

---

## Soft Delete Status

Soft delete is implemented for:

- Post
- Story
- Comment
- Conversation
- DirectMessage

Hard delete is used for:

- Like
- SavedPost
- Follow

---

## Privacy Rules

Simple privacy rules are implemented:

- Public profiles are visible to authenticated users.
- Private profiles are visible to:
  - The owner
  - Users who follow that profile
- Private users' posts are hidden from users who do not follow them.
- Feed and search respect simple visibility rules.
- Story visibility is limited to active followed users.

Note: Follow requests are not implemented. Following a private user is currently immediate.

---

## API Documentation

Swagger UI:

```text
http://127.0.0.1:8000/api/docs/
```

ReDoc:

```text
http://127.0.0.1:8000/api/redoc/
```

Schema endpoint:

```text
http://127.0.0.1:8000/api/schema/
```

Validate schema:

```bash
python manage.py spectacular --file schema.yml --validate
```

---

## Testing Checklist

Use Swagger or Postman to test:

### Auth
- Request OTP
- Verify OTP
- Logout
- Invalid OTP
- Expired OTP
- OTP max attempts

### Profile
- View own profile
- Update username
- Update image
- Set private/public
- View public profile
- View private profile with/without follow

### Follow
- Follow user
- Unfollow user
- List following
- List followers
- Prevent self-follow
- Prevent duplicate follow

### Posts
- Create image post
- Create video post
- Extract hashtags from caption
- Update post
- Soft delete post
- List user posts

### Likes
- Like post
- Unlike post
- Prevent duplicate like

### Comments
- Add comment
- Add nested reply
- Delete comment by owner
- Delete comment by post owner
- Ensure soft-deleted comments are hidden

### Saved Posts
- Save post
- Unsave post
- List saved posts
- Prevent duplicate save

### Feed / Explore
- Popular ordering
- Latest ordering
- Discussed ordering
- Cursor pagination
- Search users
- Search posts by hashtag
- Users/Posts tabs

### Stories
- Create story
- Story feed
- 24-hour expiration
- Soft delete story

### Direct Messages
- Create conversation
- Send text message
- List messages
- Inbox ordering
- Soft delete message
- Soft delete conversation
- Unauthorized conversation access

### Docker
- Web container starts
- PostgreSQL is healthy
- Redis is healthy
- Celery worker is running
- Migrations run successfully

---

## Known Limitations

- No refresh-token auto-renew flow in frontend yet.
- No real-time chat with WebSocket yet.
- No group chat.
- No follow request flow for private accounts.
- No block user feature.
- No story replies.
- No multiple-media post carousel.
- Frontend is simple and intended for project demonstration.

---

## Optional Improvements

- Add Django Channels for real-time messaging.
- Add refresh token rotation handling in frontend.
- Add follow request system for private accounts.
- Add block user feature.
- Add story viewers and story replies.
- Add multiple media files per post.
- Add ERD image to README.
- Add automated tests with pytest.
- Add production deployment with Gunicorn and Nginx.

---

## License

This project is for educational purposes.