import { CreatePromoCodeTool, CreateStandaloneDiscountCodeTool, EditPromoCodeTool, ListPromoCodesTool, GetPromoCodeStatsTool, ManagePromoCodeStatusTool } from '../tools/catalog.tools';
import { SearchInfluencersTool, InviteInfluencerTool } from '../tools/operations.tools';
import { AgentPermissionGuard } from '../guards/agent-permission.guard';

export class MarketingSubagent {
  readonly name = 'MarketingSubagent';
  readonly domain = 'Promotions, Discounts & Influencer Marketing';
  private readonly tools = new Map<string, any>();

  constructor() {
    this.tools.set('create_promo_code', new CreatePromoCodeTool());
    this.tools.set('create_discount_code', new CreateStandaloneDiscountCodeTool());
    this.tools.set('edit_promo_code', new EditPromoCodeTool());
    this.tools.set('list_promo_codes', new ListPromoCodesTool());
    this.tools.set('get_promo_code_stats', new GetPromoCodeStatsTool());
    this.tools.set('manage_promo_code_status', new ManagePromoCodeStatusTool());
    this.tools.set('search_influencers', new SearchInfluencersTool());
    this.tools.set('invite_influencer', new InviteInfluencerTool());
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
      throw new Error(`Tool ${toolName} not found in MarketingSubagent.`);
    }

    if (tool.requiredRole && !AgentPermissionGuard.hasRoleAccess(userRole, tool.requiredRole)) {
      throw new Error(`Access Denied: Required role (${tool.requiredRole}) for ${toolName}.`);
    }

    return tool.execute(orgId, args, userId);
  }
}
