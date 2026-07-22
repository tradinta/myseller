import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { SYSTEM_PROMPT } from './prompts/system.prompt';
import { AgentPermissionGuard } from './guards/agent-permission.guard';
import { NotificationsService } from '../notifications/notifications.service';
import { prisma } from '../../auth';

// Import Tools
import { ListProductsTool, CreateProductTool, EditProductTool, ArchiveProductTool, CreatePromoCodeTool, CreateStandaloneDiscountCodeTool, EditPromoCodeTool, ListPromoCodesTool, GetPromoCodeStatsTool, ManagePromoCodeStatusTool, ListCategoriesTool } from './tools/catalog.tools';
import { ListOrdersTool, GetOrderDetailsTool, UpdateOrderStatusTool, RefundOrderTool, ReplyToMessageTool, ReplyToReviewTool, SearchInfluencersTool, InviteInfluencerTool, ListConversationsTool, GetCustomerHistoryTool, ReplyToCustomerTool, MarkConversationResolvedTool, ListProductReviewsTool, GetReviewerDetailsTool, StartChatWithReviewerTool } from './tools/operations.tools';
import { GetOrganizationDataTool, UpdateOrganizationDataTool, GetKycStatusTool, ManageMembershipInviteTool, ViewAuditLogsTool, GetFinancialsTool, QuickMathCalculatorTool, CreateTeamInviteTool, ListTeamInvitesTool, RevokeTeamInviteTool, ListNotificationsTool, MarkNotificationReadTool } from './tools/organization.tools';

// Import Subagents
import { InventorySubagent } from './subagents/inventory.agent';
import { MarketingSubagent } from './subagents/marketing.agent';
import { OperationsSubagent } from './subagents/operations.agent';
import { FinancialsSubagent } from './subagents/financials.agent';

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);
  private openai: OpenAI | null = null;
  private readonly toolsRegistry = new Map<string, any>();

  // Domain Subagents
  private readonly inventorySubagent = new InventorySubagent();
  private readonly marketingSubagent = new MarketingSubagent();
  private readonly operationsSubagent = new OperationsSubagent();
  private readonly financialsSubagent = new FinancialsSubagent();

  constructor(private readonly notificationsService: NotificationsService) {
    this.registerTools();
    this.initializeOpenAI();
  }

  private resolveSubagent(toolName: string): { name: string; subagent: any } {
    if (this.inventorySubagent.hasTool(toolName)) {
      return { name: 'Inventory Subagent', subagent: this.inventorySubagent };
    }
    if (this.marketingSubagent.hasTool(toolName)) {
      return { name: 'Marketing Subagent', subagent: this.marketingSubagent };
    }
    if (this.operationsSubagent.hasTool(toolName)) {
      return { name: 'Operations Subagent', subagent: this.operationsSubagent };
    }
    if (this.financialsSubagent.hasTool(toolName)) {
      return { name: 'Financials Subagent', subagent: this.financialsSubagent };
    }
    return { name: 'Operations Subagent', subagent: this.operationsSubagent };
  }

  private registerTools() {
    // Catalog
    this.toolsRegistry.set('list_products', new ListProductsTool());
    this.toolsRegistry.set('create_product', new CreateProductTool());
    this.toolsRegistry.set('edit_product', new EditProductTool());
    this.toolsRegistry.set('create_promo_code', new CreatePromoCodeTool());
    this.toolsRegistry.set('create_discount_code', new CreateStandaloneDiscountCodeTool());
    this.toolsRegistry.set('edit_promo_code', new EditPromoCodeTool());
    this.toolsRegistry.set('list_promo_codes', new ListPromoCodesTool());
    this.toolsRegistry.set('get_promo_code_stats', new GetPromoCodeStatsTool());
    this.toolsRegistry.set('manage_promo_code_status', new ManagePromoCodeStatusTool());
    this.toolsRegistry.set('archive_product', new ArchiveProductTool());
    this.toolsRegistry.set('list_categories', new ListCategoriesTool());

    // Operations
    this.toolsRegistry.set('list_orders', new ListOrdersTool());
    this.toolsRegistry.set('get_order_details', new GetOrderDetailsTool());
    this.toolsRegistry.set('update_order_status', new UpdateOrderStatusTool());
    this.toolsRegistry.set('refund_order', new RefundOrderTool());
    this.toolsRegistry.set('reply_to_message', new ReplyToMessageTool());
    this.toolsRegistry.set('reply_to_review', new ReplyToReviewTool());
    this.toolsRegistry.set('search_influencers', new SearchInfluencersTool());
    this.toolsRegistry.set('invite_influencer', new InviteInfluencerTool());
    this.toolsRegistry.set('list_conversations', new ListConversationsTool());
    this.toolsRegistry.set('get_customer_history', new GetCustomerHistoryTool());
    this.toolsRegistry.set('reply_to_customer', new ReplyToCustomerTool());
    this.toolsRegistry.set('mark_conversation_resolved', new MarkConversationResolvedTool());
    this.toolsRegistry.set('list_product_reviews', new ListProductReviewsTool());
    this.toolsRegistry.set('get_reviewer_details', new GetReviewerDetailsTool());
    this.toolsRegistry.set('start_chat_with_reviewer', new StartChatWithReviewerTool());

    // Organization
    this.toolsRegistry.set('get_organization_data', new GetOrganizationDataTool());
    this.toolsRegistry.set('update_organization_data', new UpdateOrganizationDataTool());
    this.toolsRegistry.set('get_kyc_status', new GetKycStatusTool());
    this.toolsRegistry.set('manage_membership_invite', new ManageMembershipInviteTool());
    this.toolsRegistry.set('create_team_invite', new CreateTeamInviteTool());
    this.toolsRegistry.set('list_team_invites', new ListTeamInvitesTool());
    this.toolsRegistry.set('revoke_team_invite', new RevokeTeamInviteTool());
    this.toolsRegistry.set('list_notifications', new ListNotificationsTool());
    this.toolsRegistry.set('mark_notification_read', new MarkNotificationReadTool());
    this.toolsRegistry.set('view_audit_logs', new ViewAuditLogsTool());
    this.toolsRegistry.set('get_financials', new GetFinancialsTool());
    this.toolsRegistry.set('quick_math_calculator', new QuickMathCalculatorTool());
  }

  private initializeOpenAI() {
    const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
    const baseURL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';

    if (apiKey) {
      this.openai = new OpenAI({
        apiKey,
        baseURL
      });
      this.logger.log(`Agent service successfully initialized with URL: ${baseURL}`);
    } else {
      this.logger.warn('No DEEPSEEK_API_KEY or OPENAI_API_KEY found in env. Falling back to Mock Agent Engine.');
    }
  }

  private getModelName(): string {
    if (process.env.DEEPSEEK_MODEL) {
      return process.env.DEEPSEEK_MODEL;
    }
    const url = process.env.DEEPSEEK_BASE_URL || '';
    if (url.includes('deepseek.com')) {
      return 'deepseek-v4-pro';
    }
    return 'gpt-4o';
  }

  // Check if organization metadata designates a paid plan (non-free)
  async isPaidOrganization(orgId: string): Promise<boolean> {
    if (!orgId) return false;
    const org = await prisma.organization.findUnique({
      where: { id: orgId }
    });
    if (!org || !org.metadata) return false;
    try {
      const meta = JSON.parse(org.metadata);
      const plan = (meta.plan || '').toLowerCase();
      return plan !== 'free' && plan !== '';
    } catch {
      return false;
    }
  }

  // SSE Generator for Streaming Response with paid tier history persistence
  async *chatStream(body: {
    orgId: string;
    userId: string;
    sessionId?: string;
    userRole?: string;
    message: string;
    history?: any[];
  }) {
    const { orgId, userId, sessionId = 'default', message } = body;
    const isPaid = await this.isPaidOrganization(orgId);

    // Save user message to database if paid organization
    if (isPaid && userId && orgId && message) {
      try {
        await (prisma.agentMessage as any).create({
          data: {
            sessionId,
            userId,
            organizationId: orgId,
            sender: 'user',
            text: message
          }
        });
      } catch (err: any) {
        try {
          await prisma.agentMessage.create({
            data: {
              userId,
              organizationId: orgId,
              sender: 'user',
              text: message
            }
          });
        } catch { /* ignore */ }
      }
    }

    let sophiaText = '';
    let sophiaWidget: any = null;

    const streamSource = this.executeChatStream(body as any);

    for await (const chunk of streamSource) {
      const c = chunk as any;
      if (c.type === 'content') {
        sophiaText += c.content;
      } else if (c.type === 'widget') {
        sophiaWidget = c.widget;
      }
      yield chunk;
    }

    // Save Sophia's reply to database if paid organization
    if (isPaid && userId && orgId && (sophiaText || sophiaWidget)) {
      try {
        await (prisma.agentMessage as any).create({
          data: {
            sessionId,
            userId,
            organizationId: orgId,
            sender: 'sophia',
            text: sophiaText,
            widget: sophiaWidget ? JSON.stringify(sophiaWidget) : null
          }
        });
      } catch {
        try {
          await prisma.agentMessage.create({
            data: {
              userId,
              organizationId: orgId,
              sender: 'sophia',
              text: sophiaText,
              widget: sophiaWidget ? JSON.stringify(sophiaWidget) : null
            }
          });
        } catch { /* ignore */ }
      }
    }
  }

  // Core execution generator for Chat Stream
  async *executeChatStream(body: {
    orgId: string;
    userId: string;
    userRole: string;
    message: string;
    history: any[];
  }) {
    const { orgId, userId, userRole, message, history } = body;

    // 1. If OpenAI is not configured, fall back to mock stream simulator immediately
    if (!this.openai) {
      yield* this.simulateMockStream(body);
      return;
    }

    try {
      const messages: any[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history.map(msg => ({
          role: msg.sender === 'user' ? 'user' : 'assistant',
          content: msg.text
        })),
        { role: 'user', content: message }
      ];

      // Format tools for OpenAI client
      const formattedTools = Array.from(this.toolsRegistry.values()).map(t => ({
        type: 'function',
        function: t.definition
      }));

      let loopCount = 0;
      const MAX_LOOPS = 5;

      while (loopCount < MAX_LOOPS) {
        loopCount++;

        // Start inference with tools available on every loop turn
        const responseStream = await this.openai.chat.completions.create({
          model: this.getModelName(),
          messages,
          tools: formattedTools as any,
          stream: true
        });

        let accumulatedToolCalls: any[] = [];
        let fullContentBuffer = '';

        for await (const chunk of responseStream) {
          const delta = chunk.choices[0]?.delta;
          
          // Handle direct text content stream with DSML tag filtering
          if (delta?.content) {
            fullContentBuffer += delta.content;
            // Suppress text if it contains DSML, skill, or invoke tags
            const hasDsml = /skill|DSML|invoke\s+name=|tool_calls|parameter/i.test(fullContentBuffer);
            if (!hasDsml) {
              const cleanChunk = delta.content
                .replace(/<\s*\/?\s*\|\s*\|\s*DSML[\s\S]*?(?:<\s*\/\s*\|\s*\|\s*DSML[\s\S]*?>|$)/gi, '')
                .replace(/<\s*skill[^>]*>[\s\S]*?<\/skill>/gi, '')
                .replace(/<\s*\/?[^>]*skill[^>]*>/gi, '')
                .replace(/<\s*\/?\s*\|\s*\|\s*DSML[^>]*>/gi, '')
                .replace(/<\s*\/?[^>]*DSML[^>]*>/gi, '')
                .replace(/<\s*\/?[^>]*invoke[^>]*>/gi, '')
                .replace(/<\s*\/?[^>]*parameter[^>]*>/gi, '')
                .replace(/<\s*\/?[^>]*tool_calls[^>]*>/gi, '');
              if (cleanChunk) {
                yield { type: 'content', content: cleanChunk };
              }
            }
          }

          // Accumulate tool calls stream
          if (delta?.tool_calls) {
            for (const tc of delta.tool_calls) {
              const index = tc.index;
              if (!accumulatedToolCalls[index]) {
                accumulatedToolCalls[index] = {
                  id: tc.id,
                  name: tc.function?.name || '',
                  arguments: tc.function?.arguments || ''
                };
              } else {
                if (tc.id) accumulatedToolCalls[index].id = tc.id;
                if (tc.function?.name) accumulatedToolCalls[index].name += tc.function.name;
                if (tc.function?.arguments) accumulatedToolCalls[index].arguments += tc.function.arguments;
              }
            }
          }
        }

        // If no native tool call was parsed but fullContentBuffer contains DSML invocation, parse all DSML blocks
        if (accumulatedToolCalls.length === 0 && (fullContentBuffer.includes('DSML') || fullContentBuffer.includes('invoke name='))) {
          const parsedDsmlCalls = this.parseAllDsmlInvocations(fullContentBuffer);
          if (parsedDsmlCalls.length > 0) {
            accumulatedToolCalls = parsedDsmlCalls;
          }
        }

        const validCalls = accumulatedToolCalls.filter(tc => tc && tc.name);
        
        // If model made no tool calls in this turn, conversation execution is complete!
        if (validCalls.length === 0) {
          break;
        }

        // Split text bubble if content was already streamed before tools
        if (fullContentBuffer.trim()) {
          yield { type: 'split' };
        }

        // Push a SINGLE assistant message containing ALL tool calls for this turn
        messages.push({
          role: 'assistant',
          content: fullContentBuffer || null,
          tool_calls: validCalls.map(tc => ({
            id: tc.id,
            type: 'function',
            function: {
              name: tc.name,
              arguments: tc.arguments
            }
          }))
        });

        // Execute each tool step via Subagent
        for (const toolCall of validCalls) {
          const { name: subagentName, subagent } = this.resolveSubagent(toolCall.name);

          // Parse arguments
          let parsedArgs: any = {};
          try {
            parsedArgs = JSON.parse(toolCall.arguments);
          } catch {
            parsedArgs = {};
          }

          // ─── Tool execution via Subagent with retry (max 2 retries) ───
          const MAX_RETRIES = 2;
          let lastError: any = null;
          let result: any = null;

          for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
            try {
              yield { type: 'status', status: attempt === 1 ? `[${subagentName}] Executing ${toolCall.name}...` : `[${subagentName}] Retrying ${toolCall.name} (attempt ${attempt})...` };
              result = await subagent.executeStep(toolCall.name, orgId, userId, userRole, parsedArgs);
              lastError = null;
              break;
            } catch (err: any) {
              lastError = err;
              this.logger.warn(`Subagent [${subagentName}] tool ${toolCall.name} attempt ${attempt}/${MAX_RETRIES + 1} failed: ${err.message}`);
              if (attempt <= MAX_RETRIES) {
                await new Promise(r => setTimeout(r, 500 * attempt));
              }
            }
          }

          if (lastError) {
            this.logger.error(`Tool ${toolCall.name} failed after ${MAX_RETRIES + 1} attempts: ${lastError.message}`);
            yield {
              type: 'widget',
              widget: {
                type: 'tool_error',
                data: {
                  toolName: toolCall.name,
                  message: lastError.message,
                  attempts: MAX_RETRIES + 1
                }
              }
            };
            yield { type: 'content', content: `\n\nThe operation **${toolCall.name}** could not be completed after ${MAX_RETRIES + 1} attempts. Error: ${lastError.message}` };
            return;
          }

          try {
            // Dispatch realtime rich notification to WS & DB
            await this.dispatchToolNotification(toolCall.name, result, userId, orgId);

            // Return custom widget details to client if applicable
            const widgetPayload = this.resolveWidgetPayload(toolCall.name, result);
            if (widgetPayload) {
              yield { type: 'widget', widget: widgetPayload };
            }

            // Push tool output to history
            messages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              content: typeof result === 'string' ? result : JSON.stringify(result)
            });
          } catch (err: any) {
            this.logger.error(`Post-tool processing error for ${toolCall.name}: ${err.message}`);
          }
        }
      }

    } catch (error: any) {
      this.logger.error(`Error in agent chat completion stream: ${error.message}`);
      yield { type: 'content', content: `Sorry, I encountered an issue: ${error.message}. Let me check the connection and try again.` };
    }
  }

  // Returns a custom widget details payload mapping to frontend visual rendering
  private resolveWidgetPayload(toolName: string, result: any): any {
    if (toolName === 'create_product' || toolName === 'edit_product' || toolName === 'archive_product') {
      return { type: 'product', data: result };
    }
    if (toolName === 'create_team_invite' || (toolName === 'manage_membership_invite' && result?.inviteLink)) {
      return { type: 'team_invite', data: result };
    }
    if (toolName === 'list_team_invites') {
      return { type: 'team_invites_list', data: result };
    }
    if (toolName === 'revoke_team_invite') {
      return { type: 'team_invite_revoked', data: result };
    }
    if (toolName === 'get_order_details') {
      return { type: 'single_order', data: result };
    }
    if (toolName === 'refund_order') {
      return { type: 'single_order', data: result };
    }
    if (toolName === 'list_orders') {
      return { type: 'orders_list', data: result };
    }
    if (toolName === 'list_products') {
      return { type: 'products_list', data: result };
    }
    if (toolName === 'get_organization_data') {
      return { type: 'org_data', data: result };
    }
    if (toolName === 'list_notifications') {
      return { type: 'notifications_list', data: result };
    }
    if (toolName === 'view_audit_logs') {
      return { type: 'audit_logs', data: result };
    }
    if (toolName === 'get_financials') {
      return { type: 'financials', data: result };
    }
    if (toolName === 'quick_math_calculator') {
      return { type: 'calculator', data: result };
    }
    if (toolName === 'list_categories') {
      return { type: 'categories_list', data: result };
    }
    if (toolName === 'create_promo_code' || toolName === 'edit_promo_code' || toolName === 'manage_promo_code_status' || toolName === 'create_discount_code') {
      return { type: 'promo_code', data: result };
    }
    if (toolName === 'list_promo_codes') {
      return { type: 'promo_list', data: result };
    }
    if (toolName === 'get_promo_code_stats') {
      return { type: 'promo_stats', data: result };
    }
    if (toolName === 'list_product_reviews') {
      return { type: 'reviews_list', data: result };
    }
    if (toolName === 'get_reviewer_details') {
      return { type: 'reviewer_details', data: result };
    }
    if (toolName === 'start_chat_with_reviewer') {
      return { type: 'reviewer_chat_started', data: result };
    }
    return null;
  }

  // High fidelity local offline fallback simulation stream
  private async *simulateMockStream(body: { message: string; orgId: string }) {
    const text = body.message.toLowerCase();
    
    yield { type: 'status', status: 'Connecting Local Sophia AI Engine...' };
    await new Promise(r => setTimeout(r, 600));

    // Catalog creation simulation
    if (text.includes('create product') || text.includes('list product') || text.includes('add item')) {
      yield { type: 'content', content: 'Creating product item in catalog... ' };
      await new Promise(r => setTimeout(r, 400));
      
      const mockProduct = {
        id: `prod_${Date.now()}`,
        title: 'Vibrant Kente Fleece Jacket',
        sku: 'KNT-FLC-09',
        price: 8500,
        quantity: 35,
        description: 'Authentic modern outerwear handcrafted by local tailors.'
      };

      yield { type: 'widget', widget: { type: 'product', data: mockProduct } };
      yield { type: 'content', content: 'Successfully created **Vibrant Kente Fleece Jacket** with SKU **KNT-FLC-09**!' };
      return;
    }

    // Orders lookup/refund simulation
    if (text.includes('refund') || text.includes('order') || text.includes('cancel')) {
      yield { type: 'content', content: 'Retrieving order logs... ' };
      await new Promise(r => setTimeout(r, 450));

      const mockRefund = {
        id: 'ord_12948',
        totalAmount: 12400,
        paymentStatus: 'refunded',
        status: 'refunded',
        reason: 'Customer cancelled order before shipping'
      };

      yield { type: 'widget', widget: { type: 'refund', data: mockRefund } };
      yield { type: 'content', content: 'Order **#12948** has been successfully refunded. The customer has been updated.' };
      return;
    }

    // Financial audit simulation
    if (text.includes('financial') || text.includes('revenue') || text.includes('sales')) {
      yield { type: 'content', content: 'Calculating wallet ledger lines... ' };
      await new Promise(r => setTimeout(r, 500));

      yield {
        type: 'widget',
        widget: {
          type: 'financials',
          data: { grossSales: 284500, totalOrders: 142, statements: [] }
        }
      };
      yield { type: 'content', content: 'Here is your active ledger summary. Total gross sales: **KES 284,500** across **142 orders**.' };
      return;
    }

    // Default chat fallback
    const replies = [
      "I am Sophia, your AI assistant. How can I help you manage your MySeller storefront?",
      "You can ask me to list products, create promo codes, search influencers, verify audit logs, or issue refunds.",
      "Certainly! I can inspect the organization KYC status or invite new staff members to your dashboard."
    ];
    const reply = replies[Math.floor(Math.random() * replies.length)];

    for (const word of reply.split(' ')) {
      yield { type: 'content', content: word + ' ' };
      await new Promise(r => setTimeout(r, 60));
    }
  }

  private async dispatchToolNotification(
    toolName: string,
    result: any,
    userId: string,
    orgId: string
  ) {
    try {
      let title = '';
      let body = '';
      let type = 'system';
      let actionUrl = '';

      if (toolName === 'create_product') {
        title = 'Product Listed by Sophia AI';
        body = `"${result?.title || 'New Product'}" (SKU: ${result?.sku || 'N/A'}) was successfully created.`;
        actionUrl = result?.id ? `/inventory/${result.id}` : '/inventory';
      } else if (toolName === 'edit_product') {
        title = 'Product Updated by Sophia AI';
        body = `"${result?.title || 'Product'}" was updated by the AI agent.`;
        actionUrl = result?.id ? `/inventory/${result.id}` : '/inventory';
      } else if (toolName === 'refund_order') {
        const shortCode = result?.id ? result.id.slice(-6).toUpperCase() : (result?.orderId ? result.orderId.slice(-6).toUpperCase() : 'N/A');
        title = 'Refund Processed by Sophia AI';
        body = `Order #${shortCode} has been refunded (Total: Kes ${Number(result?.totalAmount || result?.orderTotal || 0).toLocaleString()}).`;
        actionUrl = result?.id ? `/orders/${result.id}` : (result?.orderId ? `/orders/${result.orderId}` : '/orders');
      } else if (toolName === 'update_order_status') {
        const shortCode = result?.id ? result.id.slice(-6).toUpperCase() : (result?.orderId ? result.orderId.slice(-6).toUpperCase() : 'N/A');
        title = 'Order Status Updated by Sophia AI';
        body = `Order #${shortCode} status changed to ${result?.orderStatus || 'updated'}.`;
        actionUrl = result?.id ? `/orders/${result.id}` : (result?.orderId ? `/orders/${result.orderId}` : '/orders');
      } else if (toolName === 'manage_membership_invite') {
        title = 'Membership Invite Modified';
        body = `Staff member invitation was updated.`;
        actionUrl = '/store/members';
      }

      if (title && body) {
        await this.notificationsService.createNotification({
          userId,
          organizationId: orgId,
          title,
          body,
          type,
          actionUrl,
          actionLabel: 'Inspect Details'
        });
      }
    } catch (e: any) {
      this.logger.error(`Failed to dispatch tool notification: ${e.message}`);
    }
  }

  async getChatHistory(orgId: string, userId: string, sessionId?: string): Promise<{ isPaid: boolean; history: any[] }> {
    const isPaid = await this.isPaidOrganization(orgId);
    if (!isPaid) {
      return { isPaid: false, history: [] };
    }

    const where: any = { userId, organizationId: orgId };
    if (sessionId) {
      where.sessionId = sessionId;
    }

    const messages = await prisma.agentMessage.findMany({
      where,
      orderBy: {
        createdAt: 'asc'
      }
    });

    const formattedHistory = messages.map((msg: any) => ({
      id: msg.id,
      sessionId: msg.sessionId,
      sender: msg.sender,
      text: msg.text,
      widget: msg.widget ? JSON.parse(msg.widget) : null,
      createdAt: msg.createdAt
    }));

    return { isPaid: true, history: formattedHistory };
  }

  private parseAllDsmlInvocations(text: string): { id: string; name: string; arguments: string }[] {
    const toolCalls: { id: string; name: string; arguments: string }[] = [];
    const invokeBlockRegex = /invoke\s+name=["']([^"']+)["']>([\s\S]*?)(?:<\/invoke>|<\/\|\s*\|\s*DSML\s*\|\s*\|\s*invoke>|$)/gi;
    let invokeMatch;
    let idx = 0;

    while ((invokeMatch = invokeBlockRegex.exec(text)) !== null) {
      const toolName = invokeMatch[1];
      const blockContent = invokeMatch[2];
      const args: Record<string, any> = {};

      const paramRegex = /parameter\s+name=["']([^"']+)["'][^>]*>([\s\S]*?)(?:<\/parameter>|<\/\s*(?:\|\s*\|\s*)?DSML\s*\|\s*\|\s*parameter>|$)/gi;
      let paramMatch;
      while ((paramMatch = paramRegex.exec(blockContent)) !== null) {
        let key = paramMatch[1];
        let valStr = paramMatch[2].trim();

        // Normalize parameter aliases
        if (key === 'promoCode') key = 'code';
        if (key === 'discountPercentage') { key = 'discountValue'; args['discountType'] = 'PERCENTAGE'; }
        if (key === 'discountAmount') { key = 'discountValue'; args['discountType'] = 'FLAT'; }

        let parsedVal: any = valStr;
        if (valStr.startsWith('[') && valStr.endsWith(']')) {
          try {
            parsedVal = JSON.parse(valStr);
          } catch {
            parsedVal = valStr.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
          }
        } else if (valStr.toLowerCase() === 'true') {
          parsedVal = true;
        } else if (valStr.toLowerCase() === 'false') {
          parsedVal = false;
        } else if (!isNaN(Number(valStr)) && valStr !== '') {
          parsedVal = Number(valStr);
        }

        args[key] = parsedVal;
      }

      toolCalls.push({
        id: `dsml_call_${Date.now()}_${idx++}`,
        name: toolName,
        arguments: JSON.stringify(args)
      });
    }

    return toolCalls;
  }
}
