import { Module } from '@nestjs/common';
import { GameGateway } from './game.gateway';
import { GameService } from './game.service';
import { PvEWaveService } from './pve-wave.service';
import { AiBotService } from './ai-bot.service';

@Module({
  providers: [GameGateway, GameService, PvEWaveService, AiBotService],
  exports: [GameService, PvEWaveService, AiBotService],
})
export class GameModule {}
