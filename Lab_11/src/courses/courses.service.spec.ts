import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CourseEntity, DifficultyLevel } from './entities/course.entity';

describe('CoursesService (Unit)', () => {
  let service: CoursesService;
  let mockRepo: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOneBy: jest.Mock;
    remove: jest.Mock;
  };

  const sampleDto: CreateCourseDto = {
    title: 'TypeScript для бекенду',
    price: 2500,
    durationHours: 40,
    difficultyLevel: DifficultyLevel.Middle,
    instructorName: 'Олена Коваль',
  };

  const sampleEntity: CourseEntity = {
    id: 'uuid-1',
    ...sampleDto,
    instructorName: sampleDto.instructorName ?? null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };

  beforeEach(async () => {
    mockRepo = {
      create: jest.fn().mockImplementation((dto) => ({ ...dto })),
      save: jest
        .fn()
        .mockImplementation((item) =>
          Promise.resolve({ id: 'uuid-1', ...item }),
        ),
      find: jest.fn().mockResolvedValue([sampleEntity]),
      findOneBy: jest.fn(),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(CourseEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
  });

  it('повинен бути визначений', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('повинен успішно створити новий курс', async () => {
      const result = await service.create(sampleDto);

      expect(mockRepo.create).toHaveBeenCalledWith(sampleDto);
      expect(mockRepo.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expect.objectContaining({ id: 'uuid-1', title: sampleDto.title }));
    });
  });

  describe('findAll', () => {
    it('повинен повернути список курсів', async () => {
      const result = await service.findAll();

      expect(mockRepo.find).toHaveBeenCalledWith({
        order: { createdAt: 'DESC' },
      });
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe(sampleDto.title);
    });
  });

  describe('findOne', () => {
    it('повинен повернути курс за ID', async () => {
      mockRepo.findOneBy.mockResolvedValue(sampleEntity);

      const result = await service.findOne('uuid-1');

      expect(mockRepo.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
      expect(result.id).toBe('uuid-1');
    });

    it('повинен кинути NotFoundException, якщо курс відсутній', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);

      await expect(service.findOne('missing-id')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('missing-id')).rejects.toThrow(
        /не знайдений/,
      );
    });
  });

  describe('update', () => {
    it('повинен оновити існуючий курс', async () => {
      mockRepo.findOneBy.mockResolvedValue({ ...sampleEntity });
      mockRepo.save.mockImplementation((item) => Promise.resolve(item));

      const result = await service.update('uuid-1', { price: 2999 });

      expect(result.price).toBe(2999);
      expect(mockRepo.save).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('повинен видалити курс', async () => {
      mockRepo.findOneBy.mockResolvedValue(sampleEntity);

      await service.remove('uuid-1');

      expect(mockRepo.remove).toHaveBeenCalledWith(sampleEntity);
    });

    it('повинен кинути NotFoundException при видаленні неіснуючого', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);

      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
    });
  });
});
