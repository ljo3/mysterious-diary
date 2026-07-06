Act as an expert frontend developer and security-conscious cloud engineer. I want to build an interactive, full-screen "Tom Riddle's Diary" web app for my iPad, deployed via Cloudflare Pages. 

To keep my OpenAI API key completely secure, do not put it in the frontend code. Instead, leverage Cloudflare Pages Functions. Provide me with two files:
1. `index.html` (The frontend canvas drawing interface)
2. `functions/api/chat.js` (The secure serverless function that proxies requests to OpenAI)

### File 1: `index.html` (Frontend)
- **Aesthetic:** A full-screen, immersive parchment/notebook background. No scrollbars, buttons, or traditional chat UI.
- **Ink Surface:** A high-DPI HTML5 Canvas that tracks pointer events (`pointerdown`, `pointermove`, `pointerup`). Vary line thickness using `event.pressure` for Apple Pencil support.
- **Behavior:** 
  1. User writes.
  2. 2.5 seconds of idle triggers "ink drinking." Fade out the strokes over 2 seconds.
  3. Before clearing, convert the canvas to a base64 PNG.
  4. Send a POST request to `/api/chat` containing `{ image: "base64_string_here" }`.
  5. Receive the text response and animate it onto the canvas letter-by-letter in an elegant Google Font cursive handwriting font (like 'Dancing Script').
  6. Let the reply sit for 4 seconds, then fade it away to clear the page.

### File 2: `functions/api/chat.js` (Cloudflare Pages Function)
- Write a standard Cloudflare Pages Function handler (`onRequestPost`) that receives the JSON payload containing the base64 image.
- Extract the OpenAI API key securely using `context.env.OPENAI_API_KEY`.
- Make an outbound `fetch` request to the official OpenAI `gpt-4o-mini` vision API endpoint.
- Use a system prompt that tells the model: "You are the teenage Tom Riddle, trapped inside a magical diary. Respond to the user's handwritten message in character. Keep your response to one short, chilling, or enigmatic sentence."
- Return just the raw text response string back to the frontend.
- Include basic error handling (e.g., if the environment variable is missing, return a helpful message).

Provide both files completely coded and ready to drop into a directory structure for deployment.