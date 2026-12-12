import mongoose from 'mongoose';

const documentChunkSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    attachmentId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    fileName: {
      type: String,
      required: true
    },
    chunkIndex: {
      type: Number,
      required: true
    },
    text: {
      type: String,
      required: true
    },
    embedding: {
      type: [Number],
      required: true,
      validate: {
        validator: value => value.length === 1536,
        message: 'Document embeddings must contain 1536 dimensions.'
      }
    }
  },
  {
    timestamps: true,
    collection: 'document_chunks'
  }
);

documentChunkSchema.index({ taskId: 1, attachmentId: 1 });

const DocumentChunk = mongoose.model('DocumentChunk', documentChunkSchema);

export default DocumentChunk;
