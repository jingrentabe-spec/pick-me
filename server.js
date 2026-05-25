const fs = require("fs");
const http = require("http");
const path = require("path");

loadEnvironment();

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const FRONTEND_DIR = path.join(__dirname, "frontend");
const FRONTEND_DIR_WITH_SLASH = FRONTEND_DIR.endsWith(path.sep) ? FRONTEND_DIR : FRONTEND_DIR + path.sep;
const NAVER_CLIENT_ID = process.env.NAVER_CLIENT_ID;
const NAVER_CLIENT_SECRET = process.env.NAVER_CLIENT_SECRET;
const SHOPPING_API_URL = "https://openapi.naver.com/v1/search/shop.json";
const allowedOrigins = new Set([
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  ...parseOriginList(process.env.ALLOWED_ORIGINS)
]);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

let express = null;
let cors = null;
let axios = null;

try {
  express = require("express");
  cors = require("cors");
  axios = require("axios");
} catch {
  express = null;
  cors = null;
  axios = null;
}

if (express && cors && axios) {
  startExpressServer();
} else {
  startNativeServer();
}

function startExpressServer() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        callback(null, !origin || allowedOrigins.has(origin));
      },
      methods: ["GET"],
      allowedHeaders: ["Content-Type"]
    })
  );

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, service: "pick-me-fullstack", mode: "express" });
  });

  app.get(["/api/shopping", "/api/recommend"], async (req, res) => {
    const result = await searchShopping(req.query);
    res.status(result.status).json(result.body);
  });

  app.use("/api", (req, res) => {
    res.status(404).json({ message: "찾을 수 없는 API 경로입니다." });
  });

  app.use(express.static(FRONTEND_DIR));

  app.use((req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, "index.html"));
  });

  app.listen(PORT, HOST, () => {
    console.log(`Server running on ${PORT}`);
  });
}

function startNativeServer() {
  const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url, `http://${req.headers.host || `127.0.0.1:${PORT}`}`);
    setCorsHeaders(req, res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method !== "GET") {
      sendJson(res, 405, { message: "GET 요청만 지원합니다." });
      return;
    }

    if (requestUrl.pathname === "/api/health") {
      sendJson(res, 200, { ok: true, service: "pick-me-fullstack", mode: "native" });
      return;
    }

    if (requestUrl.pathname === "/api/shopping" || requestUrl.pathname === "/api/recommend") {
      const params = Object.fromEntries(requestUrl.searchParams.entries());
      const result = await searchShopping(params);
      sendJson(res, result.status, result.body);
      return;
    }

    if (requestUrl.pathname.startsWith("/api/")) {
      sendJson(res, 404, { message: "찾을 수 없는 API 경로입니다." });
      return;
    }

    serveStatic(requestUrl, res);
  });

  server.listen(PORT, HOST, () => {
    console.log(`Server running on ${PORT}`);
  });
}

async function searchShopping(params) {
  const query = String(params.query || "").trim();

  if (!query) {
    return { status: 400, body: { message: "query 파라미터가 필요합니다." } };
  }

  if (!NAVER_CLIENT_ID || !NAVER_CLIENT_SECRET) {
    return { status: 500, body: { message: "NAVER_CLIENT_ID와 NAVER_CLIENT_SECRET 환경변수가 필요합니다." } };
  }

  const requestParams = {
    query,
    display: clampNumber(params.display, 1, 50, 10),
    start: clampNumber(params.start, 1, 1000, 1),
    sort: ["sim", "date", "asc", "dsc"].includes(params.sort) ? params.sort : "sim"
  };

  try {
    const data = axios
      ? await requestShoppingWithAxios(requestParams)
      : await requestShoppingWithFetch(requestParams);

    return {
      status: 200,
      body: {
        query,
        total: data.total,
        start: data.start,
        display: data.display,
        items: Array.isArray(data.items) ? data.items.map(normalizeShoppingItem) : []
      }
    };
  } catch (error) {
    const status = error.status || error.response?.status || 500;
    const data = error.data || error.response?.data || {};
    return {
      status,
      body: {
        message: data.errorMessage || data.message || "네이버 쇼핑 검색 API 호출에 실패했습니다.",
        code: data.errorCode,
        detail: status === 500 ? error.message : undefined
      }
    };
  }
}

async function requestShoppingWithAxios(params) {
  const response = await axios.get(SHOPPING_API_URL, {
    params,
    headers: getNaverHeaders()
  });
  return response.data;
}

async function requestShoppingWithFetch(params) {
  const apiUrl = new URL(SHOPPING_API_URL);
  Object.entries(params).forEach(([key, value]) => {
    apiUrl.searchParams.set(key, String(value));
  });

  const response = await fetch(apiUrl, { headers: getNaverHeaders() });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.errorMessage || "네이버 쇼핑 검색 API 호출에 실패했습니다.");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function getNaverHeaders() {
  return {
    "X-Naver-Client-Id": NAVER_CLIENT_ID,
    "X-Naver-Client-Secret": NAVER_CLIENT_SECRET
  };
}

function serveStatic(requestUrl, res) {
  let urlPath = decodeURIComponent(requestUrl.pathname);
  if (urlPath === "/") {
    urlPath = "/index.html";
  }

  const candidate = path.join(FRONTEND_DIR, urlPath.replace(/^\/+/, ""));
  const resolved = path.resolve(candidate);
  const isInsideFrontend = resolved === FRONTEND_DIR || resolved.startsWith(FRONTEND_DIR_WITH_SLASH);

  if (!isInsideFrontend || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    sendFile(res, path.join(FRONTEND_DIR, "index.html"));
    return;
  }

  sendFile(res, resolved);
}

function sendFile(res, filePath) {
  if (!fs.existsSync(filePath)) {
    sendText(res, 404, "Not found");
    return;
  }

  const extension = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": contentTypes[extension] || "application/octet-stream",
    "Cache-Control": "no-store"
  });
  fs.createReadStream(filePath).pipe(res);
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (!origin || allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
  }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(json)
  });
  res.end(json);
}

function sendText(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function loadEnvironment() {
  try {
    const dotenv = require("dotenv");
    dotenv.config();
    dotenv.config({ path: path.join(__dirname, "backend", ".env"), override: false });
  } catch {
    loadEnvFile(path.join(__dirname, ".env"));
    loadEnvFile(path.join(__dirname, "backend", ".env"));
  }
}

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;

    const separator = trimmed.indexOf("=");
    if (separator === -1) return;

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  });
}

function parseOriginList(value) {
  return String(value || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(number)));
}

function normalizeShoppingItem(item) {
  return {
    title: stripHtml(item.title),
    link: item.link,
    image: item.image,
    lprice: item.lprice,
    hprice: item.hprice,
    mallName: item.mallName,
    productId: item.productId,
    productType: item.productType,
    brand: item.brand,
    maker: item.maker,
    category1: item.category1,
    category2: item.category2,
    category3: item.category3,
    category4: item.category4
  };
}

function stripHtml(value) {
  return String(value || "").replace(/<[^>]*>/g, "");
}
