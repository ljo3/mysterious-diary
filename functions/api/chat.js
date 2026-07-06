// Cloudflare Pages Function — secure proxy to the OpenRouter vision API.
//
// The OpenRouter API key is read from the `OPENROUTER_API_KEY` environment/secret
// variable bound to the Pages project, so it never reaches the frontend.
//
// Expected request body: { "image": "<base64 PNG or data URL>" }
// Response body: the raw reply text string (text/plain).

const SYSTEM_PROMPT =
  "You are the teenage Tom Riddle, trapped inside a magical diary. " +
  "Respond to the user's handwritten message in character. " +
  "Keep your response to one short, chilling, or enigmatic sentence.";

// OpenRouter exposes an OpenAI-compatible chat completions endpoint.
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
// OpenRouter model ids are provider-prefixed. Change here if you prefer another.
const MODEL = "openai/gpt-4o-mini";

const JSON_HEADERS = { "Content-Type": "application/json" };

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, "Cache-Control": "no-store" },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // 1. Verify the server is configured before doing anything else.
  if (!env || !env.OPENROUTER_API_KEY) {
    return json(500, {
      error:
        "The diary is sealed. Set the OPENROUTER_API_KEY secret on this Cloudflare Pages project.",
    });
  }

  // 2. Parse and validate the incoming payload.
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return json(400, { error: "Request body must be valid JSON." });
  }

  const image = body && typeof body === "object" ? body.image : null;
  if (!image || typeof image !== "string") {
    return json(400, { error: "Missing 'image' field in request body." });
  }

  // Accept either a raw base64 string or a full data URL.
  const imageUrl = image.startsWith("data:image/")
    ? image
    : `data:image/png;base64,${image}`;

  // 3. Call the OpenAI chat completions endpoint with vision input.
  let openaiResp;
  try {
    openaiResp = await fetch(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        // OpenRouter optional-but-recommended attribution headers.
        "HTTP-Referer": "https://riddle.pages.dev",
        "X-Title": "Tom Riddle's Diary",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 80,
        temperature: 0.9,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Someone has written to you in the diary. Read the handwriting and reply.",
              },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    return json(502, {
      error: `Failed to reach OpenRouter: ${err ? err.message : "network error"}`,
    });
  }

  // 4. Surface upstream failures cleanly.
  if (!openaiResp.ok) {
    let detail = "";
    try {
      const errJson = await openaiResp.json();
      detail = errJson && errJson.error && errJson.error.message ? errJson.error.message : "";
    } catch (_) {
      try { detail = await openaiResp.text(); } catch (__) { /* ignore */ }
    }
    return json(502, {
      error: `OpenRouter request failed (${openaiResp.status}).${detail ? " " + detail : ""}`,
    });
  }

  // 5. Extract the text and return it raw (text/plain), per spec.
  let data;
  try {
    data = await openaiResp.json();
  } catch (_) {
    return json(502, { error: "OpenRouter returned a non-JSON response." });
  }

  const reply =
    data && data.choices && data.choices[0] && data.choices[0].message
      ? String(data.choices[0].message.content || "").trim()
      : "";

  const text = reply || "...";

  return new Response(text, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
