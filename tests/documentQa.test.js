import mongoose from 'mongoose';
import { jest } from '@jest/globals';

import DocumentChunk from '../server/models/DocumentChunk.js';
import {
  answerAttachmentQuestion,
  chunkText,
  extractDocumentText
} from '../server/services/documentQa.js';

describe('Attachment document Q&A', () => {
  test('normalizes text documents before indexing', async () => {
    const text = await extractDocumentText({
      mimetype: 'text/plain',
      buffer: Buffer.from('  Project notes \r\n\r\nDelivery date \u0000 ')
    });

    expect(text).toBe('Project notes\n\nDelivery date');
  });

  test('rejects invalid UTF-8 text files', async () => {
    await expect(extractDocumentText({
      mimetype: 'text/plain',
      buffer: Buffer.from([0xff])
    })).rejects.toMatchObject({
      status: 400,
      message: 'The text file must use UTF-8 encoding.'
    });
  });

  test('splits long documents into bounded overlapping chunks', () => {
    const text = 'important project detail '.repeat(120);
    const chunks = chunkText(text);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every(chunk => chunk.length <= 1200)).toBe(true);
    expect(chunks[0].includes(chunks[1].slice(0, 80))).toBe(true);
  });

  test('retrieves only the selected attachment and answers with its excerpts', async () => {
    const originalFetch = globalThis.fetch;
    const originalApiKey = process.env.OPENAI_API_KEY;
    const originalBaseUrl = process.env.OPENAI_BASE_URL;
    const aggregate = jest.spyOn(DocumentChunk, 'aggregate').mockResolvedValue([
      {
        fileName: 'project-notes.txt',
        chunkIndex: 2,
        text: 'The delivery date is September 12.',
        score: 0.91
      }
    ]);

    process.env.OPENAI_API_KEY = 'test-key';
    process.env.OPENAI_BASE_URL = 'https://ai.example.test/v1';

    globalThis.fetch = async input => {
      const path = new URL(String(input)).pathname;
      const payload = path.endsWith('/embeddings')
        ? {
            data: [{
              index: 0,
              embedding: Array(1536).fill(0.1)
            }]
          }
        : {
            choices: [{
              message: {
                content: 'The delivery date is September 12.'
              }
            }]
          };

      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    const taskId = new mongoose.Types.ObjectId();
    const attachmentId = new mongoose.Types.ObjectId();

    try {
      const result = await answerAttachmentQuestion({
        taskId,
        attachmentId,
        question: 'When is delivery?'
      });

      expect(result.answer).toBe('The delivery date is September 12.');
      expect(result.sources).toEqual([{
        fileName: 'project-notes.txt',
        section: 3
      }]);

      const vectorSearch = aggregate.mock.calls[0][0][0].$vectorSearch;
      expect(vectorSearch.filter).toEqual({
        taskId: { $eq: taskId },
        attachmentId: { $eq: attachmentId }
      });
      expect(vectorSearch.index).toBe('document_chunks_vector_index');
    } finally {
      aggregate.mockRestore();
      globalThis.fetch = originalFetch;

      if (originalApiKey === undefined) {
        delete process.env.OPENAI_API_KEY;
      } else {
        process.env.OPENAI_API_KEY = originalApiKey;
      }

      if (originalBaseUrl === undefined) {
        delete process.env.OPENAI_BASE_URL;
      } else {
        process.env.OPENAI_BASE_URL = originalBaseUrl;
      }
    }
  });
});
