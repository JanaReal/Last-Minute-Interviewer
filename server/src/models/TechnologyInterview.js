import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 4000,
    },
  },
  { timestamps: true },
);

const technologyInterviewSchema = new mongoose.Schema(
  {
    technology: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  { timestamps: true },
);

export const TechnologyInterview = mongoose.model(
  "TechnologyInterview",
  technologyInterviewSchema,
);
