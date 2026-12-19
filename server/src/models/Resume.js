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

const resumeSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      maxlength: 255,
    },
    text: {
      type: String,
      required: true,
      maxlength: 100000,
    },
    summary: {
      type: String,
      required: true,
      maxlength: 4000,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  { timestamps: true },
);

export const Resume = mongoose.model("Resume", resumeSchema);
