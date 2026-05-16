# Deployment

## Recommended Setup

- Vercel: Next.js frontend
- Render Web Service: Socket.IO server

## Vercel Environment

```txt
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
NEXT_PUBLIC_SOCKET_SERVER_URL=https://your-socket-server.onrender.com
```

## Render Environment

```txt
CLIENT_ORIGIN=https://your-app.vercel.app
PORT=10000
MAX_ROOMS=300
```

## Render Commands

```txt
Build Command: npm install
Start Command: npm run start:server
```

## Release Checklist

- OGP image is `1200x630`.
- `og:image:width` is `1200`.
- `og:image:height` is `630`.
- Socket server `/health` returns `ok: true`.
- CORS allows only the production frontend origin.
- Room create/join/input rate limits are enabled.
