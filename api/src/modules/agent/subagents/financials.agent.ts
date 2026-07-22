import { GetOrganizationDataTool, UpdateOrganizationDataTool, GetKycStatusTool, ManageMembershipInviteTool, ViewAuditLogsTool, GetFinancialsTool, QuickMathCalculatorTool, CreateTeamInviteTool, ListTeamInvitesTool, RevokeTeamInviteTool, ListNotificationsTool, MarkNotificationReadTool } from '../tools/organization.tools';
import { AgentPermissionGuard } from '../guards/agent-permission.guard';

export class FinancialsSubagent {
  readonly name = 'FinancialsSubagent';
  readonly domain = 'Financial Telemetry, P&L & Organization Administration';
  private readonly tools = new Map<string, any>();

  constructor() {
    this.tools.set('get_financials', new GetFinancialsTool());
    this.tools.set('get_organization_data', new GetOrganizationDataTool());
    this.tools.set('update_organization_data', new UpdateOrganizationDataTool());
    this.tools.set('get_kyc_status', new GetKycStatusTool());
    this.tools.set('manage_membership_invite', new ManageMembershipInviteTool());
    this.tools.set('create_team_invite', new CreateTeamInviteTool());
    this.tools.set('list_team_invites', new ListTeamInvitesTool());
    this.tools.set('revoke_team_invite', new RevokeTeamInviteTool());
    this.tools.set('list_notifications', new ListNotificationsTool());
    this.tools.set('mark_notification_read', new MarkNotificationReadTool());
    this.tools.set('view_audit_logs', new ViewAuditLogsTool());
    this.tools.set('quick_math_calculator', new QuickMathCalculatorTool());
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
      throw new Error(`Tool ${toolName} not found in FinancialsSubagent.`);
    }

    if (tool.requiredRole && !AgentPermissionGuard.hasRoleAccess(userRole, tool.requiredRole)) {
      throw new Error(`Access Denied: Required role (${tool.requiredRole}) for ${toolName}.`);
    }

    return tool.execute(orgId, args, userId);
  }
}
