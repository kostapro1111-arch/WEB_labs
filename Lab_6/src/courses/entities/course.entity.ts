/** Рівень складності курсу (допустимі значення за варіантом 9). */
export enum DifficultyLevel {
  Beginner = 'BEGINNER',
  Middle = 'MIDDLE',
  Advanced = 'ADVANCED',
}

/** Сутність варіанта 9: онлайн-курс. */
export class CourseEntity {
  id: string;
  /** Автоматично генерується SlugService із title. */
  slug: string;
  title: string;
  price: number;
  durationHours: number;
  difficultyLevel: DifficultyLevel;
  instructor: string;
}
