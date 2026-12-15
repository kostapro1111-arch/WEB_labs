import { CourseRepository } from "./repositories";
import {
  ApiResponse,
  CourseEntity,
  CreateDto,
  DifficultyLevel,
  EntityStatus,
  UpdateDto,
  createApiResponse,
} from "./types";

console.log("=== ІНІЦІАЛІЗАЦІЯ GENERIC SERVICE LAYER ===\n");

const repository = new CourseRepository();

// --- 1. Створення сутностей через CreateDto<CourseEntity> ---
const newCourses: CreateDto<CourseEntity>[] = [
  {
    title: "TypeScript з нуля до NestJS",
    price: 1999,
    durationHours: 40,
    difficultyLevel: DifficultyLevel.Beginner,
    status: EntityStatus.Active,
  },
  {
    title: "Node.js: просунуті патерни",
    price: 2999,
    durationHours: 32,
    difficultyLevel: DifficultyLevel.Advanced,
    status: EntityStatus.Active,
  },
  {
    title: "Основи Git та GitHub",
    price: 499,
    durationHours: 8,
    difficultyLevel: DifficultyLevel.Beginner,
    status: EntityStatus.Archived,
  },
];

const created: CourseEntity[] = [];
for (const dto of newCourses) {
  const course = repository.createFromDto(dto);
  created.push(course);
  console.log(
    `- Створено сутність ID: ${course.id} | Статус: ${course.status} | Назва: ${course.title}\n`
  );
}

// --- 2. Часткове оновлення через UpdateDto<CourseEntity> ---
const target = created[0];
const patch: UpdateDto<CourseEntity> = { price: 1499 };
const updated = repository.update(target.id, patch);
if (updated) {
  console.log(
    `- Оновлено сутність ID: ${updated.id} | Актуалізовано ціну (${target.price} -> ${updated.price}) та updatedAt.\n`
  );
}

// Перевірка надійності: id не можна змінити навіть примусово (обхід типів)
const hacked = repository.update(target.id, {
  id: "hacked-id",
  price: 1499,
} as unknown as UpdateDto<CourseEntity>);
console.log(
  `- Спроба підміни id через update: id ${hacked?.id === target.id ? "залишився незмінним" : "ЗМІНЕНО (помилка!)"}\n`
);

// Оновлення неіснуючої сутності повертає null
console.log(`- Оновлення неіснуючого id повертає: ${repository.update("no-such-id", { price: 1 })}\n`);

// --- 3. Отримання всіх сутностей ---
const all = repository.findAll();
console.log(`Отримано сутностей у репозиторії: ${all.length}\n`);

// --- 4. Статистика статусів (Record<EntityStatus, number>) ---
console.log("=== СТАТИСТИКА СТАТУСІВ (RECORD) ===");
console.log(JSON.stringify(repository.countByStatus(), null, 2));

// --- 5. Легковажні витяги (Pick<T, 'id' | 'title' | 'price'>) ---
console.log("\n=== КОРОТКІ ВИТЯГИ (PICK: id, title, price) ===");
console.log(JSON.stringify(repository.findAllSummaries(), null, 2));

// --- 6. Захист від модифікації (@FrozenEntity) ---
console.log("\n=== ЗАХИСТ КЛАСУ (@FrozenEntity) ===");
try {
  (CourseEntity.prototype as unknown as Record<string, unknown>).hack = () => "hacked";
  console.log("ПОМИЛКА: прототип вдалося змінити!");
} catch (error) {
  console.log(`Спробу додати метод у прототип заблоковано: ${(error as Error).constructor.name}`);
}
console.log(`Object.isFrozen(CourseEntity): ${Object.isFrozen(CourseEntity)}`);
console.log(`Object.isFrozen(CourseEntity.prototype): ${Object.isFrozen(CourseEntity.prototype)}`);

// --- 7. Стандартизована відповідь API (ApiResponse<CourseEntity>) ---
const finalCourse = repository.findById(target.id);
const response: ApiResponse<CourseEntity | null> = createApiResponse(finalCourse, {
  totalCount: all.length,
  version: "1.0.0",
});

console.log("\n=== СТАНДАРТИЗОВАНА ВІДПОВІДЬ API (GENERIC API RESPONSE) ===");
console.log(JSON.stringify(response, null, 2));
