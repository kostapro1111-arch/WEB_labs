/** Рівень складності курсу. */
export enum DifficultyLevel {
  Beginner = 'beginner',
  Intermediate = 'intermediate',
  Advanced = 'advanced',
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
