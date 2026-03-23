import { requireAuth, jsonOk, handleApiError } from '@/lib/api-utils';
import { MARKETING_SKILLS, MARKETING_CATEGORIES, type MarketingSkillCategory } from '@/lib/agents/marketing-skills';

const CORE_SKILLS = [
  {
    id: 'manager.core.brainstorm',
    category: 'core' as const,
    nameRu: 'Мозговой штурм',
    nameEn: 'Brainstorm',
    descriptionRu: 'Собрать контекст, ключевые вопросы и следующие шаги',
    descriptionEn: 'Gather context, key questions and next steps',
    icon: 'lightbulb',
  },
  {
    id: 'manager.core.plan',
    category: 'core' as const,
    nameRu: 'Планирование',
    nameEn: 'Plan',
    descriptionRu: 'Создать поэтапный план с оценкой рисков',
    descriptionEn: 'Create a phased plan with risk assessment',
    icon: 'list-checks',
  },
  {
    id: 'manager.core.execute',
    category: 'core' as const,
    nameRu: 'Анализ исполнения',
    nameEn: 'Execution Analysis',
    descriptionRu: 'Обзор задач, артефактов и рекомендации',
    descriptionEn: 'Review tasks, artifacts and recommendations',
    icon: 'bar-chart-3',
  },
];

export async function GET() {
  try {
    await requireAuth();

    const categories = {
      core: { nameRu: 'Управление проектами', nameEn: 'Project Management' },
      ...Object.fromEntries(
        Object.entries(MARKETING_CATEGORIES).map(([key, val]) => [key, val]),
      ),
    };

    const skills = [
      ...CORE_SKILLS,
      ...MARKETING_SKILLS.map((s) => ({
        id: s.id,
        category: s.category as string,
        nameRu: s.nameRu,
        nameEn: s.nameEn,
        descriptionRu: s.descriptionRu,
        descriptionEn: s.descriptionEn,
        icon: s.icon,
      })),
    ];

    return jsonOk({
      categories: categories as Record<string, { nameRu: string; nameEn: string }>,
      skills,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
