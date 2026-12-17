import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { processConversationTurn, ConversationContext } from '../services/aiService.js';

const router = Router();
router.use(requireAuth);

router.post('/', (req: AuthRequest, res) => {
  const { language, title } = req.body as { language?: string; title?: string };
  const db = getDb();
  const id = `conv-${uuidv4().slice(0, 8)}`;

  db.prepare(
    'INSERT INTO conversations (id, merchant_id, language, title, context_json) VALUES (?, ?, ?, ?, ?)'
  ).run(id, req.user!.merchantId, language || 'hi', title || 'BoleGA Assistant', '{}');

  res.status(201).json({ id, language: language || 'hi', title: title || 'BoleGA Assistant' });
});

router.get('/:id', (req: AuthRequest, res) => {
  const db = getDb();
  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND merchant_id = ?')
    .get(String(req.params.id), req.user!.merchantId);

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found' });
    return;
  }

  const messages = db
    .prepare('SELECT * FROM conversation_messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(String(req.params.id));

  res.json({ conversation: conv, messages });
});

router.post('/:id/messages', (req: AuthRequest, res) => {
  const { content, language, isVoice } = req.body as {
    content: string;
    language?: string;
    isVoice?: boolean;
  };

  if (!content || !content.trim()) {
    res.status(400).json({ error: 'Message content is required' });
    return;
  }

  const db = getDb();
  const conv = db
    .prepare('SELECT * FROM conversations WHERE id = ? AND merchant_id = ?')
    .get(String(req.params.id), req.user!.merchantId) as
    | { id: string; language: string; context_json: string }
    | undefined;

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found' });
    return;
  }

  const lang = language || conv.language || 'hi';
  const context: ConversationContext = JSON.parse(conv.context_json || '{}');

  const userMsgId = `msg-${uuidv4().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO conversation_messages (id, conversation_id, sender, content, language, is_voice)
     VALUES (?, ?, 'user', ?, ?, ?)`
  ).run(userMsgId, conv.id, content.trim(), lang, isVoice ? 1 : 0);

  const aiResult = processConversationTurn({
    merchantId: req.user!.merchantId!,
    merchantName: req.user!.name,
    language: lang,
    message: content.trim(),
    context,
  });

  const assistantMsgId = `msg-${uuidv4().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO conversation_messages (id, conversation_id, sender, content, language, intent, entities_json, card_json)
     VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?)`
  ).run(
    assistantMsgId,
    conv.id,
    aiResult.reply,
    lang,
    aiResult.intent,
    JSON.stringify(aiResult.entities),
    aiResult.card ? JSON.stringify(aiResult.card) : null
  );

  db.prepare("UPDATE conversations SET context_json = ?, language = ?, updated_at = datetime('now') WHERE id = ?").run(
    JSON.stringify(aiResult.updatedContext),
    lang,
    conv.id
  );

  res.json({
    userMessageId: userMsgId,
    assistantMessage: {
      id: assistantMsgId,
      sender: 'assistant',
      content: aiResult.reply,
      language: lang,
      intent: aiResult.intent,
      entities: aiResult.entities,
      card: aiResult.card || null,
    },
    context: aiResult.updatedContext,
  });
});

export default router;
