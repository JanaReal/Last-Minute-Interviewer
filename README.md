# Resume Interview

A single-page AI interviewer built with MongoDB, Express, React, and Node.js. Upload a PDF, DOCX, or TXT resume for a tailored mock interview, or choose a technology such as React or Python to practice without a resume. The interviewer gives brief feedback and asks one question at a time.

## Requirements

- Node.js 20.19+
- MongoDB (local or hosted)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Setup

1. Install all workspace dependencies:

   ```bash
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and `GEMINI_API_KEY`.

3. Start the API and frontend:

   ```bash
   npm run dev
   ```

4. Open the Vite URL printed in the terminal (usually `http://localhost:5173`).

## Scripts

- `npm run dev` — starts the Express API and Vite frontend.
- `npm run build` — builds the frontend for production.
- `npm start` — starts the API server.

The API listens on port `5000` by default. The Vite development server proxies `/api` requests to it.

## Privacy

Uploaded resume text and interview messages are stored in the configured MongoDB database so the session can be continued after a refresh. Technology-only interviews store the chosen technology and interview messages. Resume text and recent conversation context are sent to Gemini to generate a summary and conduct resume-based interviews; technology-only interviews send the chosen technology and conversation. Use the in-app **Remove resume** or **End interview** action to delete saved data. Uploads are limited to PDF, DOCX, and TXT files up to 10 MB.
