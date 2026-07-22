import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { SecurityModule } from './modules/security/security.module';
import { StorageModule } from './modules/storage/storage.module';
import { ProductsModule } from './modules/products/products.module';
import { OrgsModule } from './modules/orgs/orgs.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { InfluencersModule } from './modules/influencers/influencers.module';
import { MarketingModule } from './modules/marketing/marketing.module';
import { OrdersModule } from './modules/orders/orders.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { ChatModule } from './modules/chat/chat.module';
import { StatementsModule } from './modules/statements/statements.module';
import { AgentModule } from './modules/agent/agent.module';
import { ModeratorController } from './modules/moderator/moderator.controller';
import { ModeratorComplianceController } from './modules/moderator/moderator-compliance.controller';
import { ModeratorTicketsController } from './modules/moderator/moderator-tickets.controller';

@Module({
  imports: [
    AuthModule,
    SecurityModule,
    StorageModule,
    ProductsModule,
    OrgsModule,
    NotificationsModule,
    RealtimeModule,
    InfluencersModule,
    MarketingModule,
    OrdersModule,
    WalletModule,
    ChatModule,
    StatementsModule,
    AgentModule,
  ],
  controllers: [
    AppController,
    ModeratorController,
    ModeratorComplianceController,
    ModeratorTicketsController,
  ],
  providers: [AppService],
})
export class AppModule {}
