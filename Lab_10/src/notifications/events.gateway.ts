import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Варіант 9 — онлайн-курси.
 * Кімната: homework_<userId>
 * Подія: gradePublished
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(EventsGateway.name);

  handleConnection(client: Socket): void {
    this.logger.log(`Клієнт підключився: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Клієнт відключився: ${client.id}`);
  }

  /** Ping-pong для перевірки зв'язку */
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    const payload = { timestamp: new Date().toISOString(), socketId: client.id };
    client.emit('pong', payload);
    return payload;
  }

  /** Широкомовлення всім підключеним клієнтам */
  @SubscribeMessage('broadcastNotification')
  handleBroadcast(@MessageBody() data: { message: string }) {
    this.server.emit('globalAlert', {
      message: data?.message ?? '',
      at: new Date().toISOString(),
    });
  }

  /**
   * Приєднання до кімнати (варіант 9: homework_<userId>).
   */
  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @MessageBody() body: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = body?.roomId;
    if (!roomId) {
      client.emit('error', { message: 'roomId обовʼязковий' });
      return;
    }
    client.join(roomId);
    this.logger.log(`Клієнт ${client.id} приєднався до кімнати: ${roomId}`);
    client.emit('joined', { status: 'success', roomId });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() body: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = body?.roomId;
    if (!roomId) return;
    client.leave(roomId);
    this.logger.log(`Клієнт ${client.id} вийшов з кімнати: ${roomId}`);
    client.emit('left', { status: 'success', roomId });
  }

  /** Адресна відправка в кімнату */
  emitToRoom(roomId: string, event: string, data: unknown): void {
    this.server.to(roomId).emit(event, data);
    this.logger.log(
      `Сповіщення надіслано в кімнату ${roomId}: event=${event}`,
    );
  }
}
