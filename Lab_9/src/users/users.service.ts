import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role, UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async create(data: {
    email: string;
    passwordHash: string;
    role?: Role;
  }): Promise<UserEntity> {
    const user = this.userRepo.create({
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role ?? Role.STUDENT,
    });
    return this.userRepo.save(user);
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepo.findOne({ where: { email } });
  }

  async findById(id: string): Promise<UserEntity> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Користувач з ID ${id} не знайдений`);
    }
    return user;
  }

  async updateRefreshToken(
    userId: string,
    hashedRefreshToken: string | null,
  ): Promise<void> {
    await this.userRepo.update(userId, { hashedRefreshToken });
  }

  /** Без passwordHash та hashedRefreshToken */
  toSafeUser(user: UserEntity): Omit<UserEntity, 'passwordHash' | 'hashedRefreshToken'> {
    const { passwordHash: _, hashedRefreshToken: __, ...safe } = user;
    return safe;
  }
}
