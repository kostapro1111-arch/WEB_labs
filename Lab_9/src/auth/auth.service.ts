import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const SALT_ROUNDS = 10;
const ACCESS_EXPIRES = '15m';
const REFRESH_EXPIRES = '7d';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Користувач з таким email вже існує');
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      role: Role.STUDENT, // базова роль за варіантом 9
    });

    return this.usersService.toSafeUser(user);
  }

  async login(dto: LoginDto): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Невірні облікові дані');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Невірні облікові дані');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    const hashedRefresh = await bcrypt.hash(tokens.refreshToken, SALT_ROUNDS);
    await this.usersService.updateRefreshToken(user.id, hashedRefresh);

    return tokens;
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token відсутній');
    }

    let payload: { sub: string; email: string; role: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'refreshSecretKey',
      });
    } catch {
      throw new UnauthorizedException('Недійсний або прострочений refresh token');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user.hashedRefreshToken) {
      throw new UnauthorizedException('Сесію завершено');
    }

    const isValid = await bcrypt.compare(refreshToken, user.hashedRefreshToken);
    if (!isValid) {
      throw new UnauthorizedException('Недійсний refresh token');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    const hashedRefresh = await bcrypt.hash(tokens.refreshToken, SALT_ROUNDS);
    await this.usersService.updateRefreshToken(user.id, hashedRefresh);

    return tokens;
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.usersService.updateRefreshToken(userId, null);
    return { message: 'Сесію успішно завершено' };
  }

  private async generateTokens(
    userId: string,
    email: string,
    role: Role,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: userId, email, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_ACCESS_SECRET || 'accessSecretKey',
        expiresIn: ACCESS_EXPIRES,
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET || 'refreshSecretKey',
        expiresIn: REFRESH_EXPIRES,
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
