import "dotenv/config";
import express from "express";
import cors from "cors";
const app = express();
const port = Number(process.env.PORT) || 3001;
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "eddie-api" }));
app.listen(port, () => console.log("Eddie API listening on port " + port));
