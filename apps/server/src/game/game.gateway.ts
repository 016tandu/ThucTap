import { randomUUID } from 'node:crypto';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import {
  BotDifficulty,
  WS_EVENTS,
  type PlayerInputPayload,
  type GameMode,
} from '@bombarena/shared';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly gameService: GameService) {}

  handleConnection(client: Socket) {
    console.log(`[Socket Connected] ID: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[Socket Disconnected] ID: ${client.id}`);
    const { roomId } = this.gameService.removePlayer(client.id);
    if (roomId) {
      this.server.to(roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, this.gameService.getRoomInfo(roomId));
    }
    this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
  }

  @SubscribeMessage(WS_EVENTS.ROOM.LEAVE)
  async handleLeaveRoom(@ConnectedSocket() client: Socket, @MessageBody() payload: { roomId: string }) {
    if (!client.rooms.has(payload.roomId)) return;

    await client.leave(payload.roomId);
    const { roomId } = this.gameService.removePlayer(client.id, payload.roomId);
    if (roomId) {
      this.server.to(roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, this.gameService.getRoomInfo(roomId));
    }
    this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
  }

  @SubscribeMessage(WS_EVENTS.ROOM.LIST_REQUEST)
  handleRoomListRequest(@ConnectedSocket() client: Socket) {
    const list = this.gameService.getRoomList();
    client.emit(WS_EVENTS.ROOM.LIST_RESPONSE, list);
  }

  @SubscribeMessage(WS_EVENTS.ROOM.CREATE)
  handleCreateRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomName: string; playerName: string; gameMode?: GameMode },
  ) {
    if (!payload || client.rooms.size > 1) {
      client.emit(WS_EVENTS.ROOM.JOIN, { success: false, message: 'Rời phòng hiện tại trước khi tạo phòng mới.' });
      return;
    }
    const roomId = `room_${randomUUID().slice(0, 12)}`;
    const roomInfo = this.gameService.createRoom(
      roomId,
      (typeof payload.roomName === 'string' && payload.roomName.trim().slice(0, 25)) || 'Vòng Đấu Bom',
      client.id,
      (typeof payload.playerName === 'string' && payload.playerName.trim().slice(0, 15)) || 'Người chơi',
      payload.gameMode === 'PVE' ? 'PVE' : 'PVP',
    );

    client.join(roomId);
    client.emit(WS_EVENTS.ROOM.JOIN, { success: true, room: roomInfo });
    this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
  }

  @SubscribeMessage(WS_EVENTS.ROOM.JOIN)
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; playerName: string },
  ) {
    if (!payload || typeof payload.roomId !== 'string') return;
    if (client.rooms.has(payload.roomId)) {
      const room = this.gameService.getRoomInfo(payload.roomId);
      if (room) client.emit(WS_EVENTS.ROOM.JOIN, { success: true, room });
      return;
    }
    if (client.rooms.size > 1) {
      client.emit(WS_EVENTS.ROOM.JOIN, { success: false, message: 'Rời phòng hiện tại trước khi tham gia phòng khác.' });
      return;
    }
    const name = typeof payload.playerName === 'string' ? payload.playerName.trim().slice(0, 15) : '';
    const success = this.gameService.addPlayerToRoom(payload.roomId, client.id, name);
    if (success) {
      client.join(payload.roomId);
      const roomInfo = this.gameService.getRoomInfo(payload.roomId);
      client.emit(WS_EVENTS.ROOM.JOIN, { success: true, room: roomInfo });
      this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, roomInfo);
      this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
    } else {
      client.emit(WS_EVENTS.ROOM.JOIN, { success: false, message: 'Không thể vào phòng' });
    }
  }

  @SubscribeMessage(WS_EVENTS.ROOM.SET_READY)
  handleSetReady(@ConnectedSocket() client: Socket, @MessageBody() payload: { roomId: string }) {
    if (!payload || !client.rooms.has(payload.roomId)) return;
    this.gameService.toggleReady(payload.roomId, client.id);
    const roomInfo = this.gameService.getRoomInfo(payload.roomId);
    this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, roomInfo);
  }

  @SubscribeMessage(WS_EVENTS.ROOM.ADD_BOT)
  handleAddBot(@ConnectedSocket() client: Socket, @MessageBody() payload: { roomId: string }) {
    const room = this.gameService.getRoom(payload.roomId);
    if (!room || room.hostId !== client.id) return;

    const added = this.gameService.addBot(payload.roomId);
    if (added) {
      const roomInfo = this.gameService.getRoomInfo(payload.roomId);
      this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, roomInfo);
      this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
    }
  }

  @SubscribeMessage(WS_EVENTS.ROOM.SET_DIFFICULTY)
  handleSetBotDifficulty(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; difficulty: BotDifficulty },
  ) {
    const room = this.gameService.getRoom(payload.roomId);
    if (!room || room.hostId !== client.id) return;
    if (!Object.values(BotDifficulty).includes(payload.difficulty)) return;

    const updated = this.gameService.setBotDifficulty(payload.roomId, payload.difficulty);
    if (updated) {
      this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, this.gameService.getRoomInfo(payload.roomId));
    }
  }

  @SubscribeMessage(WS_EVENTS.ROOM.SET_MODE)
  handleSetRoomMode(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; mode: GameMode },
  ) {
    const room = this.gameService.getRoom(payload.roomId);
    if (!room || room.hostId !== client.id) return;

    if (payload.mode !== 'PVP' && payload.mode !== 'PVE') return;
    const updated = this.gameService.setRoomMode(payload.roomId, payload.mode);
    if (updated) {
      this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, this.gameService.getRoomInfo(payload.roomId));
      this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
    }
  }

  @SubscribeMessage(WS_EVENTS.GAME.START)
  handleStartGame(@ConnectedSocket() client: Socket, @MessageBody() payload: { roomId: string }) {
    const room = this.gameService.getRoom(payload.roomId);
    if (!room?.players.has(client.id)) return;

    if (!this.gameService.canStartGame(payload.roomId)) return;

    const started = this.gameService.startGame(payload.roomId, (snapshot) => {
      this.server.to(payload.roomId).emit(WS_EVENTS.GAME.STATE_SNAPSHOT, snapshot);
    });

    if (started) {
      console.log(`[Game Started] Room: ${payload.roomId} by client: ${client.id}`);
      this.server.to(payload.roomId).emit(WS_EVENTS.GAME.START, { success: true });
      this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
    }
  }

  @SubscribeMessage(WS_EVENTS.GAME.RETURN_TO_ROOM)
  handleReturnToRoom(@ConnectedSocket() client: Socket, @MessageBody() payload: { roomId: string }) {
    if (!this.gameService.returnToWaiting(payload.roomId, client.id)) return;

    this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.STATE_UPDATE, this.gameService.getRoomInfo(payload.roomId));
    this.server.emit(WS_EVENTS.ROOM.LIST_RESPONSE, this.gameService.getRoomList());
  }

  @SubscribeMessage(WS_EVENTS.GAME.PLAYER_INPUT)
  handlePlayerInput(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; input: PlayerInputPayload },
  ) {
    this.gameService.handlePlayerInput(payload.roomId, client.id, payload.input);
  }

  @SubscribeMessage(WS_EVENTS.PVE.SHOP_BUY)
  handleShopBuy(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; itemId: string },
  ) {
    const result = this.gameService.buyShopItem(payload.roomId, client.id, payload.itemId);
    client.emit(WS_EVENTS.PVE.SHOP_UPDATE, result);
  }

  @SubscribeMessage(WS_EVENTS.ROOM.CHAT_MESSAGE)
  handleChatMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; text: string; senderName: string },
  ) {
    if (!payload || typeof payload.text !== 'string') return;
    const player = this.gameService.getRoom(payload.roomId)?.players.get(client.id);
    const text = payload.text.trim().slice(0, 100);
    if (!player || !text) return;

    this.server.to(payload.roomId).emit(WS_EVENTS.ROOM.CHAT_MESSAGE, {
      id: randomUUID(),
      senderId: client.id,
      senderName: player.name,
      text,
      timestamp: Date.now(),
    });
  }
}
