import express from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import { CompleteReceiptInputSchema } from "@receipt-parser/shared";
import { createDraftReceipt, completeReceipt, listReceipts } from "../db/receiptRepository";
import { extractReceiptFromImage } from "../services/openAiReceiptService";

const router = express.Router();

const uploadDir = path.resolve(__dirname, "../../../uploads");
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "image/jpeg" || file.mimetype === "image/png") {
      cb(null, true);
      return;
    }

    cb(new Error("Only JPG and PNG images are supported"));
  },
});

router.post("/extract", upload.single("receipt"), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Receipt image is required" });
      return;
    }

    const extraction = await extractReceiptFromImage(req.file.path, req.file.mimetype);
    if (extraction.status === "error") {
      res.status(422).json({ error: extraction.errorMessage });
      return;
    }

    const receipt = createDraftReceipt({
      extracted: extraction.data,
      imagePath: req.file.filename,
    });

    res.status(201).json({ receipt });
  } catch (error) {
    next(error);
  }
});

router.get("/", (_req, res) => {
  res.json({ receipts: listReceipts() });
});

router.post("/:id/complete", (req, res, next) => {
  try {
    const parsed = CompleteReceiptInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid receipt payload", details: parsed.error.flatten() });
      return;
    }

    const receipt = completeReceipt(req.params.id, parsed.data);
    if (!receipt) {
      res.status(404).json({ error: "Receipt not found" });
      return;
    }

    res.json({ receipt });
  } catch (error) {
    next(error);
  }
});

export { router as receiptRoutes };
