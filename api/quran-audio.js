const API_VERSION = "/content/api/v4";
const TOKEN_TTL_SAFETY_MS = 60_000;
let cachedToken = null;
let cachedTokenExpiresAt = 0;

function json(res, status, body) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json(body);
}

async function getAccessToken(clientId, clientSecret, authBase) {
  if (cachedToken && Date.now() < cachedTokenExpiresAt - TOKEN_TTL_SAFETY_MS) {
    return cachedToken;
  }

  const credentials = Buffer.from(clientId + ":" + clientSecret).toString("base64");
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    scope: "content.audio.read",
  });

  const response = await fetch(authBase + "/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + credentials,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    throw new Error("Quran Foundation authentication failed (" + response.status + ")");
  }

  const data = await response.json();
  if (!data.access_token || !Number.isFinite(data.expires_in)) {
    throw new Error("Quran Foundation returned an invalid access token response");
  }

  cachedToken = data.access_token;
  cachedTokenExpiresAt = Date.now() + data.expires_in * 1000;
  return cachedToken;
}

async function qfGet(url, clientId, token) {
  return fetch(url, {
    headers: {
      Accept: "application/json",
      "x-auth-token": token,
      "x-client-id": clientId,
    },
  });
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return json(res, 405, { error: "Method not allowed" });
  }

  const chapter = Number(req.query?.chapter);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 114) {
    return json(res, 400, { error: "Invalid chapter number" });
  }

  const clientId = process.env.QF_CLIENT_ID;
  const clientSecret = process.env.QF_CLIENT_SECRET;
  const environment = process.env.QF_ENV === "prelive" ? "prelive" : "production";

  if (!clientId || !clientSecret) {
    return json(res, 503, {
      error: "Audio timing service is not configured",
      code: "QF_CREDENTIALS_MISSING",
    });
  }

  const authBase = environment === "prelive"
    ? "https://prelive-oauth2.quran.foundation"
    : "https://oauth2.quran.foundation";
  const apiBase = environment === "prelive"
    ? "https://apis-prelive.quran.foundation"
    : "https://apis.quran.foundation";

  try {
    const token = await getAccessToken(clientId, clientSecret, authBase);
    const recitersResponse = await qfGet(
      apiBase + API_VERSION + "/resources/chapter_reciters?language=en",
      clientId,
      token,
    );

    if (!recitersResponse.ok) {
      return json(res, recitersResponse.status, {
        error: "Unable to load chapter reciters",
        code: "QF_RECITERS_REQUEST_FAILED",
      });
    }

    const recitersData = await recitersResponse.json();
    const reciters = Array.isArray(recitersData.reciters) ? recitersData.reciters : [];
    const alafasyMatches = reciters.filter((item) => {
      const name = String(item.name || "").toLowerCase();
      return name.includes("mishary") && name.includes("alafasy");
    });
    const reciter = alafasyMatches.find((item) =>
      String(item.style?.name || "").toLowerCase().includes("murattal"),
    ) || alafasyMatches[0];

    if (!reciter || !Number.isInteger(reciter.id)) {
      return json(res, 404, {
        error: "Mishary Alafasy Murattal is not available in the chapter-reciter catalogue",
        code: "QF_RECITER_NOT_FOUND",
      });
    }

    const audioResponse = await qfGet(
      apiBase + API_VERSION + "/chapter_recitations/" + reciter.id + "/" + chapter + "?segments=true",
      clientId,
      token,
    );

    if (!audioResponse.ok) {
      return json(res, audioResponse.status, {
        error: "Unable to load recitation audio and timing",
        code: "QF_AUDIO_REQUEST_FAILED",
      });
    }

    const audioData = await audioResponse.json();
    const audioFile = audioData.audio_file;
    const timestamps = Array.isArray(audioFile?.timestamps) ? audioFile.timestamps : [];
    const hasWordTimings = timestamps.some((verse) =>
      Array.isArray(verse.segments) && verse.segments.length > 0,
    );

    if (!audioFile?.audio_url || !hasWordTimings) {
      return json(res, 422, {
        error: "Word-level timing is not available for this recitation",
        code: "QF_WORD_TIMINGS_UNAVAILABLE",
      });
    }

    return json(res, 200, {
      chapter,
      reciter: {
        id: reciter.id,
        name: reciter.name,
        style: reciter.style?.name || null,
      },
      audioUrl: audioFile.audio_url,
      duration: audioFile.duration ?? null,
      timestamps,
    });
  } catch (error) {
    // Never log credentials or access tokens.
    console.error("Quran audio timing proxy failed:", error instanceof Error ? error.message : "Unknown error");
    return json(res, 502, {
      error: "Audio timing service is temporarily unavailable",
      code: "QF_AUDIO_PROXY_FAILED",
    });
  }
}
