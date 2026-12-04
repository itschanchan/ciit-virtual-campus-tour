import dotenv from "dotenv";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import connectDB, { isDatabaseReady } from "./config/db.js";
import AnalyticsEvent from "./models/AnalyticsEvents.js";
import AdminRoutes from "./routes/AdminRoutes.js";
import AdminLocationsRoutes from "./src/routes/adminLocations.js";
import PublicLocationsRoutes from "./src/routes/publicLocations.js";
import PublicTranscriptsRoutes from "./src/routes/publicTranscripts.js";
import AnalyticsRoutes from "./routes/AnalyticsRoutes.js";
import AuthRoutes from "./routes/AuthRoutes.js";
import GalleryRoutes from "./routes/GalleryRoutes.js";
import { errorHandler, notFoundHandler } from "./utils/errors.js";

// Middlewares
import verifyToken from "./middleware/verifyToken.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cache-Control headers for immutable static assets (panorama tiles).
// Tiles are content-addressed and never change, so they can be cached for a year.
// express.static applies the `immutable` flag; setHeaders adds the debug marker.
function setImmutableCacheHeaders(res) {
  res.set("X-Cache-Policy", "immutable-hashed");
}

function immutableStaticOptions() {
  return {
    maxAge: "1y",
    immutable: true,
    etag: false,
    lastModified: false,
    setHeaders: setImmutableCacheHeaders,
  };
}

// JWT secret is always required; MongoDB vars and token secrets are required outside test mode
if (!process.env.JWT_SECRET) {
  console.error("Missing required environment variable: JWT_SECRET");
  process.exit(1);
}
if (process.env.NODE_ENV !== "test") {
  for (const key of [
    "MONGODB_URI",
    "MONGODB_NAME",
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
  ]) {
    if (!process.env[key]) {
      console.error(`${key} is required.`);
      process.exit(1);
    }
  }
}

const PORT = process.env.PORT || 3000;

// Explicit CORS allowlist: local development plus the deployed frontend.
// Extra origins (for example Vercel preview URLs) can be added through a
// comma-separated CORS_ORIGINS environment variable.
const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://ciit-virtual-campus-tour.vercel.app",
  "https://ciit-virtual-campus-tour.vercel.app/admin",
  "https://ciit-virtual-campus-tour.vercel.app/admin/login",
];
const configuredOrigins = (process.env.CORS_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = [...DEFAULT_ALLOWED_ORIGINS, ...configuredOrigins];

// const cors = require("cors"); // creates an instance of the cors package.
const app = express();

app.use(express.json({ limit: "15mb" }));

// DEBUG: Log all requests to /api/admin/login
app.use((req, res, next) => {
  if (req.path === "/api/admin/login" && req.method === "POST") {
    console.log("=== LOGIN REQUEST DEBUG ===");
    console.log("Content-Type:", req.get("Content-Type"));
    console.log("Body:", req.body);
    console.log("Headers:", JSON.stringify(req.headers, null, 2));
  }
  next();
});

app.use(cookieParser());

app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  }),
);

// Serve panorama tiles with immutable cache headers.
// Tiles live in the frontend public directory, so the path resolves from
// apps/backend to apps/frontend/public.
const frontendPublicPath = path.join(__dirname, "../frontend/public");
app.use(
  "/tiles",
  express.static(
    path.join(frontendPublicPath, "tiles"),
    immutableStaticOptions(),
  ),
);
app.use(
  "/panoramas",
  express.static(
    path.join(frontendPublicPath, "panoramas"),
    immutableStaticOptions(),
  ),
);

app.use("/api/admins", AdminRoutes);
app.use("/api/admin", AuthRoutes);
app.use("/api/admin", AdminLocationsRoutes);
app.use("/api/locations", PublicLocationsRoutes);
app.use("/api/public", PublicTranscriptsRoutes);
app.use("/api/analytics", AnalyticsRoutes);
app.use("/api/gallery", GalleryRoutes);

app.get("/api/admins", verifyToken, (req, res) => {
  res.json({ message: "Success" });
});

// Lightweight health probe used by the admin overview status card.
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    mongodb: isDatabaseReady() ? "connected" : "disconnected",
  });
});

app.get("/welcome", (req, res) => {
  res.json({
    message: "Welcome to the CIIT Virtual Campus Tour API.",
    mongodb: isDatabaseReady() ? "connected" : "disconnected",
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

// function registerShutdownHandlers(server) {
//   function shutdown(signal) {
//     console.log(`${signal} received. Shutting down.`)
//     server.close(() => {
//       process.exit(0)
//     })
//   }

//   process.on('SIGINT', () => shutdown('SIGINT'))
//   process.on('SIGTERM', () => shutdown('SIGTERM'))
// }

// Only start the server when this file is run directly (not during tests)
if (process.env.NODE_ENV !== "test") {
  try {
    await connectDB({
      uri: process.env.MONGODB_URI,
      dbName: process.env.MONGODB_NAME,
    });
    console.log("MongoDB connection established.");

    // Analytics duplicates are prevented by the unique eventId index, so the
    // server must not accept traffic until that index exists. A failure here
    // stops startup instead of silently allowing duplicate events.
    await AnalyticsEvent.init();
    console.log("Analytics indexes ensured.");
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`CIIT campus tour API listening on port ${PORT}.`);
  });

  // registerShutdownHandlers(server)
}

export default app;
