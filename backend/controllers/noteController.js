import mongoose from "mongoose";
import { z } from "zod";
import Note from "../models/Note.js";

const notePayloadSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().optional(),
  folder: z.string().trim().min(1).max(60).optional(),
  documentId: z.string().trim().nullable().optional(),
});

const formatNote = (note) => ({
  id: note._id,
  title: note.title,
  content: note.content,
  folder: note.folder,
  documentId: note.document,
  createdAt: note.createdAt,
  updatedAt: note.updatedAt,
});

export const getNotes = async (req, res, next) => {
  try {
    const notes = await Note.find({ user: req.user._id }).sort({
      updatedAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: notes.length,
      notes: notes.map(formatNote),
    });
  } catch (error) {
    return next(error);
  }
};

export const createNote = async (req, res, next) => {
  try {
    const parsed = notePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid note data",
      });
    }

    const { title, content, folder, documentId } = parsed.data;
    const validDocId =
      documentId && mongoose.Types.ObjectId.isValid(documentId)
        ? documentId
        : null;

    const note = await Note.create({
      user: req.user._id,
      title: title || "Untitled Study Note",
      content: content || "<p></p>",
      folder: folder || "Lecture Notes",
      document: validDocId,
    });

    return res.status(201).json({
      success: true,
      note: formatNote(note),
    });
  } catch (error) {
    return next(error);
  }
};

export const updateNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID",
      });
    }

    const parsed = notePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid note update",
      });
    }

    const updates = {};
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.content !== undefined) updates.content = parsed.data.content;
    if (parsed.data.folder !== undefined) updates.folder = parsed.data.folder;
    if (parsed.data.documentId !== undefined) {
      updates.document =
        parsed.data.documentId &&
        mongoose.Types.ObjectId.isValid(parsed.data.documentId)
          ? parsed.data.documentId
          : null;
    }

    const note = await Note.findOneAndUpdate(
      { _id: id, user: req.user._id },
      updates,
      { new: true }
    );

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found",
      });
    }

    return res.status(200).json({
      success: true,
      note: formatNote(note),
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID",
      });
    }

    const note = await Note.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Note deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};
