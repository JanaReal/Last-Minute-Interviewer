import cors from "cors";
import express from "express";
import { config } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import technologyInterviewRoutes from "./routes/technologyInterviewRoutes.js";

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: "16kb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/resumes", resumeRoutes);
app.use("/api/interviews", technologyInterviewRoutes);
app.use(errorHandler);

export default app;
