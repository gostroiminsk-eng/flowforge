import { z } from 'zod';
import { router, protectedProcedure } from './index';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.MIMO_API_KEY || '',
  baseURL: process.env.OPENAI_BASE_URL || process.env.MIMO_API_BASE_URL || undefined
});

const systemPrompt = `You are FlowForge AI Assistant, integrated into the FlowForge workflow automation platform.

You can help users:
1. Build workflows by describing what they need
2. Debug execution errors
3. Explain how nodes work
4. Suggest optimizations
5. Generate code for Code nodes

When the user asks to create a workflow, suggest a sequence of nodes and explain the connections.
Keep responses concise and actionable. Use markdown formatting for readability.`;

export const aiRouter = router({
  chat: protectedProcedure
    .input(z.object({
      messages: z.array(z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string()
      })),
      workflowContext: z.object({
        nodes: z.number(),
        edges: z.number()
      }).optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const contextNote = input.workflowContext
        ? `\n\nCurrent workflow has ${input.workflowContext.nodes} nodes and ${input.workflowContext.edges} connections.`
        : '';

      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: systemPrompt + contextNote },
        ...input.messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))
      ];

      try {
        const completion = await openai.chat.completions.create({
          model: process.env.AI_MODEL || 'gpt-4o-mini',
          messages,
          max_tokens: 1024,
          temperature: 0.7
        });

        const content = completion.choices[0]?.message?.content || 'I received your message. How can I help?';
        return { content };
      } catch (error: any) {
        console.error('AI chat error:', error.message);

        // Fallback to local response
        const lastMessage = input.messages[input.messages.length - 1]?.content || '';
        const fallback = generateLocalResponse(lastMessage);
        return { content: fallback };
      }
    })
});

function generateLocalResponse(input: string): string {
  const lower = input.toLowerCase();

  if (lower.includes('create') || lower.includes('workflow') || lower.includes('build')) {
    return `I can help you build a workflow! Here's a suggested structure:

1. **Manual Trigger** → Start point
2. **HTTP Request** → Fetch data from API
3. **Set** → Transform the data
4. **IF** → Check conditions
5. **Email/Slack** → Send notifications

Drag nodes from the palette on the left to build this. Connect them by dragging from one node's output to another's input.`;
  }

  if (lower.includes('error') || lower.includes('debug') || lower.includes('fail')) {
    return `To debug workflow errors:

1. Check the **Execution Log** panel at the bottom
2. Click on a failed node to see its input/output data
3. Common issues:
   - Missing credentials → Add them in Settings > Credentials
   - Invalid JSON → Check your data format
   - Network errors → Verify URLs and API keys`;
  }

  if (lower.includes('node') || lower.includes('http') || lower.includes('request')) {
    return `**HTTP Request Node** is used to call external APIs.

Configure:
- **Method**: GET, POST, PUT, DELETE
- **URL**: The API endpoint
- **Headers**: Authentication tokens, content type
- **Body**: Request payload (for POST/PUT)

Tip: Use expressions like \`{{ \$json.id }}\` to reference data from previous nodes.`;
  }

  return `I understand you're asking about: "${input}"

I can help with:
- **Building workflows** → Drag and connect nodes
- **Node configuration** → Click a node to see its settings
- **Execution debugging** → Check the logs panel
- **API integration** → Use HTTP Request nodes

Try asking something specific like "Create a workflow to send emails" or "How do webhooks work?"`;
}
