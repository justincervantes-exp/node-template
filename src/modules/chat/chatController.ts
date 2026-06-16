import { Request, Response } from "express";
import { z } from "zod";
import { CustomError, ErrorCode } from "../../common/errors.js";

/** Request schema for the chat stream endpoint. */
const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string().min(1),
      }),
    )
    .min(1, "messages must contain at least one entry"),
});

/**
 * Stub token stream. Replaced by a real model stream at the seam below.
 */
async function* stubTokenStream(prompt: string): AsyncGenerator<string> {
  const tokens = ["Hello", " from", " the", " AGX", " chat", " seam.", ` (echo: ${prompt})`];
  for (const token of tokens) {
    yield token;
  }
}

/** Streams a placeholder response over Server-Sent Events. */
export class ChatController {
  public stream = async (req: Request, res: Response): Promise<void> => {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new CustomError(
        "Invalid chat request",
        400,
        ErrorCode.VALIDATION,
        parsed.error.issues,
      );
    }

    // SSE headers.
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    const lastMessage = parsed.data.messages[parsed.data.messages.length - 1];

    // TODO(seam): back this stream with the Vercel AI SDK and/or the LangGraph
    // graph. The stub below will be replaced by one of:
    //
    //   // (a) Vercel AI SDK
    //   import { streamText, convertToModelMessages } from "ai";
    //   const result = streamText({
    //     model: aiProvider.getModel(),
    //     messages: convertToModelMessages(parsed.data.messages),
    //   });
    //   for await (const delta of result.textStream) {
    //     res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    //   }
    //
    //   // (b) LangGraph
    //   import { exampleGraph } from "../../lib/graph/exampleGraph.js";
    //   const stream = await exampleGraph.stream({ input: lastMessage.content });
    //   for await (const step of stream) { res.write(`data: ${JSON.stringify(step)}\n\n`); }
    for await (const token of stubTokenStream(lastMessage.content)) {
      res.write(`data: ${JSON.stringify({ delta: token })}\n\n`);
    }

    res.write("event: done\ndata: {}\n\n");
    res.end();
  };
}
