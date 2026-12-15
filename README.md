# Pun Puan! (ปั่นป่วน!)

[English](#english) · [ภาษาไทย](#ภาษาไทย)

![Screenshot / หน้าจอเกม](docs/play.png)

## English

A 3D smoothie-shop game in the browser. Customers walk in and order; you put the right fruit and ingredients into the blender and serve before their patience runs out.

### Features

- **15 levels**, 2–3 minutes each, with a coin target and 1–3 stars; one star unlocks the next level.
- **Customers of different ranks**, each with their own patience and pay, several in the shop at once.
- **Shop**: unlock ingredients, upgrade equipment, decorate the shop and change its theme. Every purchase is checked by the server and earns shop points.
- **Leaderboard** ranked by shop points, showing each player's name and the country flag they chose.
- Low-poly 3D scene built from basic shapes in code (no downloaded assets), a low-graphics mode, and support for reduced motion.

### Install and run

Requires Node.js 22.

```bash
npm install
npm run build
npm start          # http://127.0.0.1:8801
```

For development, `npm run dev` runs the server and the web app with live reload. `npm test` runs all tests. The server only listens on 127.0.0.1; set `PORT` to use another port.

### Stack

- Web: Svelte 5 + Threlte (Three.js) + TypeScript + Vite
- Server: Hono + SQLite (better-sqlite3)
- Tests: Vitest
- npm workspaces: `shared`, `server`, `web`

## ภาษาไทย

เกมร้านน้ำปั่น 3 มิติบนเบราว์เซอร์ ลูกค้าเดินเข้ามาสั่ง ผู้เล่นหยิบผลไม้และวัตถุดิบใส่เครื่องปั่นให้ตรงออเดอร์ แล้วเสิร์ฟให้ทันก่อนลูกค้าหมดความอดทน

### สิ่งที่มีในเกม

- **15 ด่าน:** ด่านละ 2–3 นาที แต่ละด่านมีเป้าเหรียญ ได้ 1–3 ดาว ได้อย่างน้อย 1 ดาวจะปลดล็อกด่านถัดไป
- **ลูกค้าหลายระดับ:** ลูกค้าแต่ละระดับอดทนได้ไม่เท่ากันและจ่ายไม่เท่ากัน มีลูกค้าหลายคนในร้านพร้อมกัน
- **ร้านค้า:** ปลดล็อกวัตถุดิบ อัปเกรดอุปกรณ์ ซื้อของแต่งร้าน และเปลี่ยนธีมร้าน server ตรวจทุกการซื้อ และทุกการซื้อได้แต้มร้าน
- **อันดับ:** เรียงตามแต้มร้าน แสดงชื่อและธงประเทศที่ผู้เล่นเลือกเอง
- ฉาก 3 มิติแบบ low-poly สร้างจากรูปทรงพื้นฐานในโค้ด ไม่มีไฟล์ภาพหรือโมเดลจากภายนอก มีโหมดกราฟิกแบบประหยัด และรองรับการลดภาพเคลื่อนไหว

### ติดตั้งและรัน

ต้องมี Node.js 22

```bash
npm install
npm run build
npm start          # เปิดที่ http://127.0.0.1:8801
```

ระหว่างพัฒนาใช้ `npm run dev` จะรัน server และหน้าเว็บพร้อมกัน แก้โค้ดแล้วรีโหลดให้เอง ส่วน `npm test` ใช้รันเทสต์ทั้งหมด server รับการเชื่อมต่อจาก 127.0.0.1 เท่านั้น ถ้าจะใช้พอร์ตอื่นให้ตั้งค่า `PORT`

### Stack

- หน้าเว็บ: Svelte 5 + Threlte (Three.js) + TypeScript + Vite
- server: Hono + SQLite (better-sqlite3)
- เทสต์: Vitest
- npm workspaces: `shared`, `server`, `web`
