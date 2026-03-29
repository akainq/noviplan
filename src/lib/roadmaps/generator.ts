import { db } from '@/db';
import { ideaArtifacts, projectRoadmaps, validationReviews, validationRuns, validationSteps } from '@/db/schema';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { StepTag } from '@/lib/validation/step-definitions';
import type { RoadmapContent, RoadmapSignal, RoadmapSignalMap } from './types';

type ReviewIssue = {
  field: string;
  severity: 'minor' | 'major' | 'critical';
  description: string;
  location: string;
};

const ROADMAP_STEP_TAGS: StepTag[] = [
  'segment_persona',
  'tam_sam_som',
  'competitors',
  'unit_economics',
  'demand_signals',
  'barriers_risks',
];

function compactWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function firstSentence(text: string, maxLength = 180): string {
  const normalized = compactWhitespace(text);
  if (!normalized) return '';
  const dotIdx = normalized.search(/[.!?]/);
  const sentence = dotIdx >= 0 ? normalized.slice(0, dotIdx + 1) : normalized;
  return sentence.length > maxLength ? `${sentence.slice(0, maxLength - 1)}...` : sentence;
}

function toLines(content: string): string[] {
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function extractBullets(content: string, fallbackPrefix: string): string[] {
  const bulletCandidates = toLines(content)
    .filter((line) => /^[-*•]/.test(line) || /^\d+[.)]/.test(line))
    .map((line) => line.replace(/^[-*•]\s*/, '').replace(/^\d+[.)]\s*/, ''))
    .map(compactWhitespace)
    .filter((line) => line.length > 0);

  if (bulletCandidates.length >= 2) {
    return bulletCandidates.slice(0, 4);
  }

  const sentence = firstSentence(content);
  if (!sentence) return [];
  return [`${fallbackPrefix}: ${sentence}`];
}

function extractSomTarget(content: string): string | null {
  const somMatch = content.match(/som[^0-9]{0,24}([0-9][0-9\s.,]*)/i);
  if (!somMatch) return null;
  const raw = somMatch[1]?.replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  return `SOM ориентир: ${raw}`;
}

function extractLtvCac(content: string): string | null {
  const ratio = content.match(/ltv\s*\/\s*cac[^0-9]{0,16}([0-9]+(?:[.,][0-9]+)?)/i);
  if (ratio?.[1]) {
    return `LTV/CAC >= ${ratio[1].replace(',', '.')}`;
  }
  return null;
}

function makeFallbackSignals(): RoadmapSignalMap {
  return {
    segment_persona: null,
    tam_sam_som: null,
    competitors: null,
    unit_economics: null,
    demand_signals: null,
    barriers_risks: null,
  };
}

export async function collectRoadmapSignals(ideaId: string): Promise<RoadmapSignalMap> {
  const fallback = makeFallbackSignals();
  const [latestRun] = await db
    .select({ id: validationRuns.id })
    .from(validationRuns)
    .where(eq(validationRuns.ideaId, ideaId))
    .orderBy(desc(validationRuns.createdAt))
    .limit(1);

  if (!latestRun) return fallback;

  const stepRows = await db
    .select({
      stepId: validationSteps.id,
      stepTag: validationSteps.stepTag,
      artifactTitle: ideaArtifacts.title,
      artifactContent: ideaArtifacts.content,
    })
    .from(validationSteps)
    .leftJoin(ideaArtifacts, eq(validationSteps.artifactId, ideaArtifacts.id))
    .where(
      and(
        eq(validationSteps.runId, latestRun.id),
        inArray(validationSteps.stepTag, ROADMAP_STEP_TAGS),
      ),
    );

  if (stepRows.length === 0) return fallback;

  const stepIds = stepRows.map((row) => row.stepId);
  const reviewRows = await db
    .select({
      stepId: validationReviews.stepId,
      verdict: validationReviews.verdict,
      issues: validationReviews.issues,
    })
    .from(validationReviews)
    .where(inArray(validationReviews.stepId, stepIds))
    .orderBy(desc(validationReviews.createdAt));

  const latestReviewByStep = new Map<
    string,
    {
      verdict: 'ACCEPT' | 'REVISE' | 'REJECT';
      issues: ReviewIssue[];
    }
  >();

  for (const review of reviewRows) {
    if (!latestReviewByStep.has(review.stepId)) {
      latestReviewByStep.set(review.stepId, {
        verdict: review.verdict,
        issues: review.issues as ReviewIssue[],
      });
    }
  }

  const signals = { ...fallback };
  for (const step of stepRows) {
    const tag = step.stepTag as StepTag;
    if (!ROADMAP_STEP_TAGS.includes(tag) || signals[tag]) continue;

    const title = step.artifactTitle?.trim() || tag;
    const content = step.artifactContent?.trim() || '';
    const review = latestReviewByStep.get(step.stepId);

    signals[tag] = {
      stepTag: tag,
      title,
      summary: firstSentence(content, 220),
      excerpt: content.slice(0, 1200),
      reviewVerdict: review?.verdict,
      reviewIssues: review?.issues?.slice(0, 3).map((issue) => compactWhitespace(issue.description)),
    };
  }

  return signals;
}

export function buildRoadmapFromSignals(signals: RoadmapSignalMap): RoadmapContent {
  const persona = signals.segment_persona;
  const market = signals.tam_sam_som;
  const competitors = signals.competitors;
  const economics = signals.unit_economics;
  const demand = signals.demand_signals;
  const risks = signals.barriers_risks;

  const phaseMvpItems = [
    ...extractBullets(persona?.excerpt ?? '', 'Фокус сегмента'),
    ...extractBullets(competitors?.excerpt ?? '', 'MVP фича из конкурентной ниши'),
  ].slice(0, 5);

  if (phaseMvpItems.length === 0) {
    phaseMvpItems.push('Сформировать MVP для одного целевого сегмента, а не для всего рынка');
    phaseMvpItems.push('Запустить первый канал дистрибуции, подтвержденный demand-сигналами');
  }

  const phasePmfItems = [
    ...extractBullets(economics?.excerpt ?? '', 'Юнит-экономика'),
    ...extractBullets(demand?.excerpt ?? '', 'Marketing-track'),
  ].slice(0, 5);

  if (phasePmfItems.length === 0) {
    phasePmfItems.push('Подтвердить PMF через повторяемый канал и рост удержания');
    phasePmfItems.push('Зафиксировать milestone по платящим пользователям и CAC');
  }

  const phaseScaleItems = [
    ...(market?.summary ? [market.summary] : []),
    'Масштабировать 2-3 канала после стабильной экономики',
    'Автоматизировать процесс привлечения и операционные циклы',
  ].slice(0, 4);

  const blockers = [
    ...extractBullets(risks?.excerpt ?? '', 'Риск'),
    ...(risks?.reviewIssues ?? []).map((issue) => `Критик: ${issue}`),
  ].slice(0, 6);

  const assumptions = [
    !persona ? 'Не найдена валидная карточка персоны, используется общий шаблон ICP.' : '',
    !market ? 'Нет расчета TAM/SAM/SOM, milestones масштаба заданы консервативно.' : '',
    !economics ? 'Недостаточно данных по юнит-экономике, KPI milestones требуют ручной корректировки.' : '',
    !demand ? 'Не хватает demand signals, канал запуска выбран как гипотеза.' : '',
  ].filter(Boolean);

  const phase1Milestone = extractSomTarget(market?.excerpt ?? '') ?? 'Milestone: первый подтвержденный revenue от сегмента';
  const phase2Milestone = extractLtvCac(economics?.excerpt ?? '') ?? 'Milestone: LTV/CAC > 3';
  const phase3Milestone = extractSomTarget(market?.excerpt ?? '') ?? 'Milestone: выйти на целевой SOM горизонт';

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    signals,
    blockers,
    assumptions,
    phases: [
      {
        id: 'mvp',
        title: 'Фаза 1: MVP',
        objective: persona?.summary || 'MVP для первого целевого сегмента',
        items: phaseMvpItems,
        milestone: phase1Milestone,
      },
      {
        id: 'pmf',
        title: 'Фаза 2: PMF',
        objective: 'Подтвердить повторяемость спроса и экономику роста',
        items: phasePmfItems,
        milestone: phase2Milestone,
      },
      {
        id: 'scale',
        title: 'Фаза 3: Scale',
        objective: 'Масштабировать каналы после стабилизации PMF',
        items: phaseScaleItems,
        milestone: phase3Milestone,
      },
    ],
  };
}

export async function generateRoadmapForProject(params: {
  projectId: string;
  workspaceId: string;
  ideaId: string;
}): Promise<void> {
  const [existing] = await db
    .select({
      status: projectRoadmaps.status,
      contentJson: projectRoadmaps.contentJson,
    })
    .from(projectRoadmaps)
    .where(eq(projectRoadmaps.projectId, params.projectId))
    .limit(1);

  if (existing?.status === 'ready' && existing.contentJson) {
    return;
  }

  await db
    .update(projectRoadmaps)
    .set({
      status: 'generating',
      error: null,
      updatedAt: new Date(),
    })
    .where(eq(projectRoadmaps.projectId, params.projectId));

  try {
    const signals = await collectRoadmapSignals(params.ideaId);
    const roadmap = buildRoadmapFromSignals(signals);

    await db
      .update(projectRoadmaps)
      .set({
        status: 'ready',
        contentJson: roadmap,
        error: null,
        updatedAt: new Date(),
      })
      .where(eq(projectRoadmaps.projectId, params.projectId));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await db
      .update(projectRoadmaps)
      .set({
        status: 'failed',
        error: message.slice(0, 2000),
        updatedAt: new Date(),
      })
      .where(eq(projectRoadmaps.projectId, params.projectId));
  }
}

export function startRoadmapGeneration(params: {
  projectId: string;
  workspaceId: string;
  ideaId: string;
}) {
  void generateRoadmapForProject(params);
}
