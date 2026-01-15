/**
 * 消息校验（使用 zod）
 */

import { z } from 'zod';

// Move schemas
const ReadyMoveSchema = z.object({
  type: z.literal('READY'),
});

const CallTrumpMoveSchema = z.object({
  type: z.literal('CALL_TRUMP'),
  suit: z.enum(['S', 'H', 'D', 'C']).optional(),
  levelCardIds: z.array(z.string()),
});

const SetBottomMoveSchema = z.object({
  type: z.literal('SET_BOTTOM'),
  cardIds: z.array(z.string()),
});

const PlayMoveSchema = z.object({
  type: z.literal('PLAY'),
  cardIds: z.array(z.string()),
});

const ChatMoveSchema = z.object({
  type: z.literal('CHAT'),
  text: z.string().max(200),
});

export const MoveSchema = z.discriminatedUnion('type', [
  ReadyMoveSchema,
  CallTrumpMoveSchema,
  SetBottomMoveSchema,
  PlayMoveSchema,
  ChatMoveSchema,
]);

// Client message schemas
const PingMessageSchema = z.object({
  type: z.literal('PING'),
  timestamp: z.number(),
});

const JoinRoomMessageSchema = z.object({
  type: z.literal('JOIN_ROOM'),
  roomId: z.string(),
  playerName: z.string().min(1).max(20),
});

const LeaveRoomMessageSchema = z.object({
  type: z.literal('LEAVE_ROOM'),
  roomId: z.string(),
});

const MoveMessageSchema = z.object({
  type: z.literal('MOVE'),
  roomId: z.string(),
  move: MoveSchema,
  clientVersion: z.number(),
});

const GetSnapshotMessageSchema = z.object({
  type: z.literal('GET_SNAPSHOT'),
  roomId: z.string(),
});

export const ClientMessageSchema = z.discriminatedUnion('type', [
  PingMessageSchema,
  JoinRoomMessageSchema,
  LeaveRoomMessageSchema,
  MoveMessageSchema,
  GetSnapshotMessageSchema,
]);

// 验证函数
export function validateClientMessage(data: unknown): {
  success: boolean;
  data?: z.infer<typeof ClientMessageSchema>;
  error?: z.ZodError;
} {
  const result = ClientMessageSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, error: result.error };
  }
}

export function validateMove(data: unknown): {
  success: boolean;
  data?: z.infer<typeof MoveSchema>;
  error?: z.ZodError;
} {
  const result = MoveSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, error: result.error };
  }
}
