import { ListProductsTool, CreateProductTool, EditProductTool, ArchiveProductTool, ListCategoriesTool } from '../tools/catalog.tools';
import { AgentPermissionGuard } from '../guards/agent-permission.guard';

export class InventorySubagent {
  readonly name = 'InventorySubagent';
  readonly domain = 'Inventory & Catalog Management';
  private readonly tools = new Map<string, any>();

  constructor() {
    this.tools.set('list_products', new ListProductsTool());
    this.tools.set('create_product', new CreateProductTool());
    this.tools.set('edit_product', new EditProductTool());
    this.tools.set('archive_product', new ArchiveProductTool());
    this.tools.set('list_categories', new ListCategoriesTool());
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
      throw new Error(`Tool ${toolName} not found in InventorySubagent.`);
    }

    if (tool.requiredRole && !AgentPermissionGuard.hasRoleAccess(userRole, tool.requiredRole)) {
      throw new Error(`Access Denied: Required role (${tool.requiredRole}) for ${toolName}.`);
    }

    return tool.execute(orgId, args, userId);
  }
}
