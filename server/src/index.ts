import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "path";
import { migrate } from "./db/database";
import { receiptRoutes } from "./routes/receiptRoutes";

const app = express();
const port = Number(process.env.PORT ?? 3001);

migrate();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.resolve(__dirname, "../../uploads")));
app.use("/api/receipts", receiptRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Unexpected server error";
  res.status(500).json({ error: message });
});

app.listen(port, () => {
  console.log(`Receipt parser API listening on http://localhost:${port}`);
});
