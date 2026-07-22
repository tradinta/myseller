import { 
  ListOrdersTool, GetOrderDetailsTool, UpdateOrderStatusTool, RefundOrderTool, ReplyToMessageTool, ReplyToReviewTool,
  ListConversationsTool, GetCustomerHistoryTool, ReplyToCustomerTool, MarkConversationResolvedTool,
  ListProductReviewsTool, GetReviewerDetailsTool, StartChatWithReviewerTool
} from '../tools/operations.tools';
import { AgentPermissionGuard } from '../guards/agent-permission.guard';

export class OperationsSubagent {
  readonly name = 'OperationsSubagent';
  readonly domain = 'Store Operations, Orders & Customer Support';
  private readonly tools = new Map<string, any>();

  constructor() {
    this.tools.set('list_orders', new ListOrdersTool());
    this.tools.set('get_order_details', new GetOrderDetailsTool());
    this.tools.set('update_order_status', new UpdateOrderStatusTool());
    this.tools.set('refund_order', new RefundOrderTool());
    this.tools.set('reply_to_message', new ReplyToMessageTool());
    this.tools.set('reply_to_review', new ReplyToReviewTool());
    this.tools.set('list_conversations', new ListConversationsTool());
    this.tools.set('get_customer_history', new GetCustomerHistoryTool());
    this.tools.set('reply_to_customer', new ReplyToCustomerTool());
    this.tools.set('mark_conversation_resolved', new MarkConversationResolvedTool());
    this.tools.set('list_product_reviews', new ListProductReviewsTool());
    this.tools.set('get_reviewer_details', new GetReviewerDetailsTool());
    this.tools.set('start_chat_with_reviewer', new StartChatWithReviewerTool());
  }

  hasTool(toolName: string): boolean {
    return this.tools.has(toolName);
  }

  getToolDefinitions() {
    return Array.from(this.tools.values()).map(t => t.definition);
  }

  async executeStep(toolName: string, orgId: string, userId: string, userRole: string, args: any) {
    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool ${toolName} not found in OperationsSubagent.`);
    }

    if (tool.requiredRole && !AgentPermissionGuard.hasRoleAccess(userRole, tool.requiredRole)) {
      throw new Error(`Access Denied: Required role (${tool.requiredRole}) for ${toolName}.`);
    }

    return tool.execute(orgId, args, userId);
  }
}
