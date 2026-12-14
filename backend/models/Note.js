import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Untitled Study Note",
      maxlength: 200,
    },
    content: {
      type: String,
      default: "",
    },
    folder: {
      type: String,
      trim: true,
      default: "Lecture Notes",
      maxlength: 60,
    },
  },
  {
    timestamps: true,
  }
);

const Note = mongoose.model("Note", noteSchema);

export default Note;
