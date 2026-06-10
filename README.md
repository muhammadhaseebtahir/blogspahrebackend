# BlogSphere AI Backend

Complete Express/MongoDB backend for BlogSphere AI.

## Run

```bash
npm install
copy .env.example .env
npm run dev
```

Create the first admin:

```bash
npm run seed:admin
```

## API Groups

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `/api/blogs`
- `/api/comments`
- `/api/user`
- `/api/poster`
- `/api/admin`

The Python files in `ml/` support fallback behavior until real `.pkl` models are added.
