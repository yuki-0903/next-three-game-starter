# Next Three Game Template

![Next Three Game Template](public/og-image.png)

Next.js + Three.jsでブラウザゲームを作るための初期テンプレートです。

ゲーム内容は入れず、どのゲームでも使いやすい基盤だけを入れています。

## Included

- Next.js App Router
- TypeScript
- Three.js client renderer
- Full-screen WebGL canvas
- Smartphone landscape-first layout
- PC keyboard input
- Mobile floating virtual joystick
- BGM / SE settings with localStorage
- iPhone-friendly audio unlock flow
- OGP / favicon / Apple icon / manifest
- Optional Socket.IO server foundation
- Basic socket abuse protection
- Docs templates for production workflow

## Start

```bash
npm install
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Socket Server

```bash
npm run dev:server
```

Default:

```txt
http://localhost:3002
```

Use `.env.example` as the starting point for environment variables.

## Controls

- PC: `WASD` / arrow keys
- Mobile: tap the game screen to spawn a floating joystick

## Replace For Your Game

- `app/layout.tsx`: app name, description, OGP metadata
- `public/og-image.png`: social preview image, `1200x630`
- `app/icon.png`: favicon, `512x512`
- `app/apple-icon.png`: Apple icon, `180x180`
- `game/createThreeGame.ts`: scene, camera, gameplay
- `server/index.ts`: multiplayer rules, room payloads

## Deployment

Recommended simple setup:

- Frontend: Vercel
- Socket server: Render Web Service

Environment variables:

```txt
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
NEXT_PUBLIC_SOCKET_SERVER_URL=https://your-socket-server.onrender.com
CLIENT_ORIGIN=https://your-app.vercel.app
PORT=10000
```

## Docs

```txt
docs/mobile-landscape-workflow.md
docs/audio-workflow.md
docs/deployment.md
docs/playtest-checklist.html
```
