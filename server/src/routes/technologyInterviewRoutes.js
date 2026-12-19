import { Router } from "express";
import {
  chatInTechnologyInterview,
  createTechnologyInterview,
  deleteTechnologyInterview,
  getTechnologyInterview,
} from "../controllers/technologyInterviewController.js";

const router = Router();

router.post("/", createTechnologyInterview);
router.get("/:id", getTechnologyInterview);
router.post("/:id/chat", chatInTechnologyInterview);
router.delete("/:id", deleteTechnologyInterview);

export default router;
