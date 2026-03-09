// src/modules/lessons/lesson.model.js
import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
  {
    title: String,
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

const Lesson = mongoose.model("Lesson", lessonSchema);
export default Lesson;
