import type { Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { getPublicOrigin, type AuthenticatedRequest } from './auth.js';
import { createSop, getSopById, listSops, setSopPublishStatus, updateSop } from './sop-service.js';

function createWorkspaceMcpServer(workspaceId: string, origin: string): McpServer {
  const server = new McpServer({
    name: 'SOPFlow',
    version: '1.0.0',
  });

  server.tool(
    'create_sop',
    'Create a new Standard Operating Procedure (SOP) draft in SOPFlow with ordered checklist steps.',
    {
      title: z.string().min(2).max(200).describe('Title of the Standard Operating Procedure'),
      description: z
        .string()
        .min(2)
        .max(4000)
        .describe('Concise overview of the procedure, purpose, and target audience'),
      category: z
        .string()
        .min(1)
        .max(80)
        .describe('Department or category (e.g., HR, Operations, Finance, IT & Security, Customer Support)'),
      estimated_minutes: z
        .number()
        .int()
        .min(1)
        .max(1440)
        .describe('Estimated completion duration in minutes'),
      steps: z
        .array(
          z.object({
            title: z.string().min(1).max(200).describe('Short action-oriented step title'),
            instructions: z
              .string()
              .min(1)
              .max(3000)
              .describe('Detailed execution instructions for this checklist step'),
          })
        )
        .min(1)
        .max(50)
        .describe('Ordered checklist steps for this SOP'),
    },
    async (args) => {
      try {
        const created = await createSop(workspaceId, args, 'claude_mcp');
        const editingUrl = `${origin}/dashboard/sops/${created.id}`;
        const result = {
          sop_id: created.id,
          title: created.title,
          category: created.category,
          estimated_minutes: created.estimated_minutes,
          status: created.status,
          creation_source: created.creation_source,
          step_count: created.step_count,
          editing_url: editingUrl,
          message: `Created draft SOP "${created.title}" (${created.id}) with ${created.step_count} checklist steps.`,
        };
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create SOP';
        return {
          isError: true,
          content: [{ type: 'text', text: `Error creating SOP: ${msg}` }],
        };
      }
    }
  );

  server.tool(
    'list_sops',
    'List existing Standard Operating Procedures in the SOPFlow workspace with IDs, titles, and statuses.',
    {
      status: z
        .enum(['all', 'draft', 'published'])
        .optional()
        .describe('Optional filter by status: all, draft, or published'),
      category: z.string().optional().describe('Optional filter by category'),
    },
    async ({ status, category }) => {
      try {
        const sops = await listSops(workspaceId, { status, category });
        const items = sops.map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category,
          status: s.status,
          creation_source: s.creation_source,
          estimated_minutes: s.estimated_minutes,
          step_count: s.step_count,
          editing_url: `${origin}/dashboard/sops/${s.id}`,
          share_url: s.share_token ? `${origin}/p/${s.share_token}` : null,
          updated_at: s.updated_at,
        }));
        return {
          content: [{ type: 'text', text: JSON.stringify({ count: items.length, sops: items }, null, 2) }],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to list SOPs';
        return {
          isError: true,
          content: [{ type: 'text', text: `Error listing SOPs: ${msg}` }],
        };
      }
    }
  );

  server.tool(
    'get_sop',
    'Retrieve a specific Standard Operating Procedure and all of its ordered checklist steps by ID.',
    {
      sop_id: z.string().min(1).describe('The unique SOP ID (e.g., sop_a1b2c3...)'),
    },
    async ({ sop_id }) => {
      try {
        const sop = await getSopById(workspaceId, sop_id);
        if (!sop) {
          return {
            isError: true,
            content: [{ type: 'text', text: `SOP "${sop_id}" was not found in this workspace.` }],
          };
        }
        const payload = {
          ...sop,
          editing_url: `${origin}/dashboard/sops/${sop.id}`,
          share_url: sop.share_token ? `${origin}/p/${sop.share_token}` : null,
        };
        return {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to retrieve SOP';
        return {
          isError: true,
          content: [{ type: 'text', text: `Error retrieving SOP: ${msg}` }],
        };
      }
    }
  );

  server.tool(
    'update_sop',
    'Update an existing Standard Operating Procedure (title, description, category, estimated_minutes, or checklist steps).',
    {
      sop_id: z.string().min(1).describe('The unique SOP ID to update'),
      title: z.string().min(2).max(200).optional(),
      description: z.string().min(2).max(4000).optional(),
      category: z.string().min(1).max(80).optional(),
      estimated_minutes: z.number().int().min(1).max(1440).optional(),
      steps: z
        .array(
          z.object({
            title: z.string().min(1).max(200),
            instructions: z.string().min(1).max(3000),
          })
        )
        .min(1)
        .max(50)
        .optional(),
    },
    async ({ sop_id, ...updates }) => {
      try {
        const updated = await updateSop(workspaceId, sop_id, updates);
        if (!updated) {
          return {
            isError: true,
            content: [{ type: 'text', text: `SOP "${sop_id}" was not found in this workspace.` }],
          };
        }
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  sop_id: updated.id,
                  title: updated.title,
                  status: updated.status,
                  step_count: updated.step_count,
                  editing_url: `${origin}/dashboard/sops/${updated.id}`,
                  updated_at: updated.updated_at,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update SOP';
        return {
          isError: true,
          content: [{ type: 'text', text: `Error updating SOP: ${msg}` }],
        };
      }
    }
  );

  server.tool(
    'publish_sop',
    'Make an existing Standard Operating Procedure publicly accessible by generating a shareable URL (/p/<token>) that anyone with the link can view and run without logging in. Confirm with the user before calling this tool because it makes the SOP public.',
    {
      sop_id: z.string().min(1).describe('The unique SOP ID to publish'),
    },
    async ({ sop_id }) => {
      try {
        const updated = await setSopPublishStatus(workspaceId, sop_id, 'published');
        if (!updated) {
          return {
            isError: true,
            content: [{ type: 'text', text: `SOP "${sop_id}" was not found in this workspace.` }],
          };
        }
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  sop_id: updated.id,
                  title: updated.title,
                  status: updated.status,
                  share_token: updated.share_token,
                  share_url: updated.share_token ? `${origin}/p/${updated.share_token}` : null,
                  editing_url: `${origin}/dashboard/sops/${updated.id}`,
                  updated_at: updated.updated_at,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to publish SOP';
        return {
          isError: true,
          content: [{ type: 'text', text: `Error publishing SOP: ${msg}` }],
        };
      }
    }
  );

  server.tool(
    'unpublish_sop',
    'Revert a published SOP back to draft status, immediately disabling its public /p/<token> share link.',
    {
      sop_id: z.string().min(1).describe('The unique SOP ID to unpublish'),
    },
    async ({ sop_id }) => {
      try {
        const updated = await setSopPublishStatus(workspaceId, sop_id, 'draft');
        if (!updated) {
          return {
            isError: true,
            content: [{ type: 'text', text: `SOP "${sop_id}" was not found in this workspace.` }],
          };
        }
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  sop_id: updated.id,
                  title: updated.title,
                  status: updated.status,
                  share_url: null,
                  editing_url: `${origin}/dashboard/sops/${updated.id}`,
                  updated_at: updated.updated_at,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to unpublish SOP';
        return {
          isError: true,
          content: [{ type: 'text', text: `Error unpublishing SOP: ${msg}` }],
        };
      }
    }
  );

  return server;
}

export async function handleMcpRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.method === 'DELETE') {
    res.status(204).end();
    return;
  }

  if (req.method === 'GET') {
    // Stateless Streamable HTTP servers do not open unsolicited GET SSE streams unless stateful sessions are used;
    // return 405 per Streamable HTTP spec when server does not offer standalone SSE stream on GET.
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method not allowed. Use HTTP POST for stateless Streamable HTTP MCP requests.',
      },
      id: null,
    });
    return;
  }

  const workspaceId = req.workspaceId!;
  const origin = getPublicOrigin(req);
  const server = createWorkspaceMcpServer(workspaceId, origin);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('[MCP] Request error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal MCP server error' },
        id: null,
      });
    }
  }
}
