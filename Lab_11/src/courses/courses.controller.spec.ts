import { Test, TestingModule } from '@nestjs/testing';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { DifficultyLevel } from './entities/course.entity';

describe('CoursesController (Unit)', () => {
  let controller: CoursesController;
  let service: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const sampleDto: CreateCourseDto = {
    title: 'NestJS Advanced',
    price: 4200,
    durationHours: 60,
    difficultyLevel: DifficultyLevel.Advanced,
  };

  const sampleCourse = {
    id: 'uuid-ctrl-1',
    ...sampleDto,
    instructorName: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const validAuth = 'Bearer test-token-12345';

  beforeEach(async () => {
    service = {
      create: jest.fn().mockResolvedValue(sampleCourse),
      findAll: jest.fn().mockResolvedValue([sampleCourse]),
      findOne: jest.fn().mockResolvedValue(sampleCourse),
      update: jest.fn().mockResolvedValue({ ...sampleCourse, price: 3999 }),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: service }],
    }).compile();

    controller = module.get<CoursesController>(CoursesController);
  });

  it('повинен бути визначений', () => {
    expect(controller).toBeDefined();
  });

  it('findAll викликає service.findAll', async () => {
    const result = await controller.findAll();
    expect(service.findAll).toHaveBeenCalledTimes(1);
    expect(result).toHaveLength(1);
  });

  it('findOne викликає service.findOne з id', async () => {
    const result = await controller.findOne('uuid-ctrl-1');
    expect(service.findOne).toHaveBeenCalledWith('uuid-ctrl-1');
    expect(result.id).toBe('uuid-ctrl-1');
  });

  it('create викликає service.create при валідному токені', async () => {
    const result = await controller.create(sampleDto, validAuth);
    expect(service.create).toHaveBeenCalledWith(sampleDto);
    expect(result.title).toBe(sampleDto.title);
  });

  it('create кидає UnauthorizedException без токена', async () => {
    await expect(controller.create(sampleDto, undefined)).rejects.toThrow(
      /токен/,
    );
    expect(service.create).not.toHaveBeenCalled();
  });

  it('update викликає service.update', async () => {
    await controller.update('uuid-ctrl-1', { price: 3999 }, validAuth);
    expect(service.update).toHaveBeenCalledWith('uuid-ctrl-1', {
      price: 3999,
    });
  });

  it('remove викликає service.remove', async () => {
    await controller.remove('uuid-ctrl-1', validAuth);
    expect(service.remove).toHaveBeenCalledWith('uuid-ctrl-1');
  });
});
