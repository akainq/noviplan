import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const baseURL = 'http://localhost:3000';

async function ensureLoggedIn(page: Page) {
  const email = `ui-test-${Date.now()}@example.com`;
  const password = 'Pass1234!';
  const name = 'UI Test User';

  await page.request.post(`${baseURL}/api/register`, {
    data: { name, email, password },
  });

  await page.goto(`${baseURL}/login`);
  await page.getByPlaceholder(/email@example.com/i).fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.getByRole('button', { name: /Sign in|Войти/i }).click();
  await page.waitForURL(/\/workspaces|\/[^/]+\/board/);

  const wsRes = await page.request.get(`${baseURL}/api/workspaces`);
  const workspaces = (await wsRes.json()) as Array<{ id: string; slug: string; name: string }>;

  if (workspaces.length === 0) {
    const slug = `ui-ws-${Date.now()}`;
    const createRes = await page.request.post(`${baseURL}/api/workspaces`, {
      data: { name: 'UI Workspace', slug },
    });
    if (!createRes.ok()) {
      throw new Error(`Workspace creation failed: ${createRes.status()}`);
    }
  }

  const wsRes2 = await page.request.get(`${baseURL}/api/workspaces`);
  const finalWs = (await wsRes2.json()) as Array<{ id: string; slug: string; name: string }>;
  if (finalWs.length === 0) throw new Error('No workspace available after setup');
  return finalWs[0];
}

async function createIdea(
  request: APIRequestContext,
  workspaceId: string,
) {
  const ideaRes = await request.post(
    `${baseURL}/api/ideas?workspaceId=${encodeURIComponent(workspaceId)}`,
    {
      data: {
        title: `UI Validation Idea ${Date.now()}`,
        description: 'Scenario for validation panel ui tests',
        goalText: 'Test validation panel behavior',
      },
    },
  );
  if (!ideaRes.ok()) throw new Error(`Idea creation failed: ${ideaRes.status()}`);
  return (await ideaRes.json()) as { id: string; title: string };
}

test.describe('ValidationPanel UI flow', () => {
  test('awaiting_human shows review checklist and artifact preview', async ({ page }) => {
    const workspace = await ensureLoggedIn(page);
    const idea = await createIdea(page.request, workspace.id);

    await page.route(`**/api/ideas/${idea.id}/validate`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          run: {
            id: 'run-1',
            ideaId: idea.id,
            status: 'running',
            triggeredBy: 'user-1',
            summaryArtifactId: null,
            goNoGoDecision: null,
            decisionNote: null,
            decidedBy: null,
            decidedAt: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          steps: [
            {
              id: 'step-2',
              runId: 'run-1',
              stepNumber: 2,
              stepTag: 'segment_persona',
              stepType: 'human_agent',
              status: 'awaiting_human',
              dependsOn: [],
              artifactId: 'artifact-2',
              retryCount: 0,
              maxRetries: 2,
              humanReviewDeadline: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          reviews: [],
          stepArtifacts: [
            {
              id: 'artifact-2',
              title: 'Сегменты B2B/B2C',
              content: 'Описание сегментов и болей с источниками.',
              updatedAt: new Date().toISOString(),
            },
          ],
          runHistory: [
            {
              id: 'run-1',
              status: 'running',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              goNoGoDecision: null,
            },
          ],
          stepReports: [
            {
              step: {
                id: 'step-2',
                runId: 'run-1',
                stepNumber: 2,
                stepTag: 'segment_persona',
                stepType: 'human_agent',
                status: 'awaiting_human',
                dependsOn: [],
                artifactId: 'artifact-2',
                retryCount: 0,
                maxRetries: 2,
                humanReviewDeadline: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              latestReview: null,
              artifact: {
                id: 'artifact-2',
                title: 'Сегменты B2B/B2C',
                content: 'Описание сегментов и болей с источниками.',
                updatedAt: new Date().toISOString(),
              },
            },
          ],
        }),
      });
    });

    await page.goto(`${baseURL}/${workspace.slug}/ideas/${idea.id}`);

    await expect(page.getByText(/Что проверить перед подтверждением|What to verify before approval/i)).toBeVisible();
    await expect(page.getByText(/Артефакт для проверки|Artifact to review/i)).toBeVisible();
    await expect(page.getByText('Сегменты B2B/B2C').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Подтвердить|Approve/i })).toBeVisible();
  });

  test('paused/rejected shows reason and rework action block', async ({ page }) => {
    const workspace = await ensureLoggedIn(page);
    const idea = await createIdea(page.request, workspace.id);

    await page.route(`**/api/ideas/${idea.id}/validate`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          run: {
            id: 'run-2',
            ideaId: idea.id,
            status: 'paused',
            triggeredBy: 'user-1',
            summaryArtifactId: null,
            goNoGoDecision: null,
            decisionNote: null,
            decidedBy: null,
            decidedAt: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          steps: [
            {
              id: 'step-2',
              runId: 'run-2',
              stepNumber: 2,
              stepTag: 'segment_persona',
              stepType: 'human_agent',
              status: 'rejected',
              dependsOn: [],
              artifactId: 'artifact-2',
              retryCount: 1,
              maxRetries: 2,
              humanReviewDeadline: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          reviews: [
            {
              id: 'review-1',
              stepId: 'step-2',
              attemptNumber: 2,
              verdict: 'REJECT',
              score: 0.42,
              checklistResult: {
                segment_sizes: false,
              },
              issues: [
                {
                  field: 'segment_sizes',
                  severity: 'major',
                  description: 'Сегмент B2B указан без подтвержденного размера рынка',
                  location: 'artifact.segments[1]',
                },
              ],
              suggestions: ['Добавить источники Statista/Gartner'],
              focusOnly: ['segment_sizes'],
              createdAt: new Date().toISOString(),
            },
          ],
          stepArtifacts: [
            {
              id: 'artifact-2',
              title: 'Сегменты B2B/B2C',
              content: 'Черновик без полной размерности сегмента.',
              updatedAt: new Date().toISOString(),
            },
          ],
          runHistory: [
            {
              id: 'run-2',
              status: 'paused',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              goNoGoDecision: null,
            },
            {
              id: 'run-1',
              status: 'completed',
              createdAt: new Date(Date.now() - 3600_000).toISOString(),
              updatedAt: new Date(Date.now() - 1800_000).toISOString(),
              goNoGoDecision: 'no_go',
            },
          ],
          stepReports: [
            {
              step: {
                id: 'step-2',
                runId: 'run-2',
                stepNumber: 2,
                stepTag: 'segment_persona',
                stepType: 'human_agent',
                status: 'rejected',
                dependsOn: [],
                artifactId: 'artifact-2',
                retryCount: 1,
                maxRetries: 2,
                humanReviewDeadline: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              latestReview: {
                id: 'review-1',
                stepId: 'step-2',
                attemptNumber: 2,
                verdict: 'REJECT',
                score: 0.42,
                checklistResult: {
                  segment_sizes: false,
                },
                issues: [
                  {
                    field: 'segment_sizes',
                    severity: 'major',
                    description: 'Сегмент B2B указан без подтвержденного размера рынка',
                    location: 'artifact.segments[1]',
                  },
                ],
                suggestions: ['Добавить источники Statista/Gartner'],
                focusOnly: ['segment_sizes'],
                createdAt: new Date().toISOString(),
              },
              artifact: {
                id: 'artifact-2',
                title: 'Сегменты B2B/B2C',
                content: 'Черновик без полной размерности сегмента.',
                updatedAt: new Date().toISOString(),
              },
            },
          ],
        }),
      });
    });

    await page.goto(`${baseURL}/${workspace.slug}/ideas/${idea.id}`);

    await expect(page.getByText(/Пайплайн на паузе: требуется ваше действие|Pipeline paused: your action is required/i)).toBeVisible();
    await expect(page.getByText(/Причина отклонения|Rejection reason/i)).toBeVisible();
    await expect(
      page.getByText('Сегмент B2B указан без подтвержденного размера рынка').first(),
    ).toBeVisible();
    await expect(page.getByText(/Комментарий для доработки|Rework feedback/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Отправить на доработку|Send for rework/i })).toBeVisible();
  });

  test('shows restart controls and step reports/history blocks', async ({ page }) => {
    const workspace = await ensureLoggedIn(page);
    const idea = await createIdea(page.request, workspace.id);
    let restartCalled = 0;

    await page.route(`**/api/ideas/${idea.id}/validate`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          run: {
            id: 'run-3',
            ideaId: idea.id,
            status: 'paused',
            triggeredBy: 'user-1',
            summaryArtifactId: null,
            goNoGoDecision: null,
            decisionNote: null,
            decidedBy: null,
            decidedAt: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          steps: [
            {
              id: 'step-3',
              runId: 'run-3',
              stepNumber: 3,
              stepTag: 'competitors',
              stepType: 'pure_agent',
              status: 'accepted',
              dependsOn: [],
              artifactId: 'artifact-3',
              retryCount: 0,
              maxRetries: 2,
              humanReviewDeadline: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          reviews: [],
          stepArtifacts: [
            {
              id: 'artifact-3',
              title: 'Competitive map',
              content: 'Top-5 competitors with feature grid.',
              updatedAt: new Date().toISOString(),
            },
          ],
          runHistory: [
            {
              id: 'run-3',
              status: 'paused',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              goNoGoDecision: null,
            },
            {
              id: 'run-2',
              status: 'completed',
              createdAt: new Date(Date.now() - 3600_000).toISOString(),
              updatedAt: new Date(Date.now() - 1800_000).toISOString(),
              goNoGoDecision: 'go',
            },
          ],
          stepReports: [
            {
              step: {
                id: 'step-3',
                runId: 'run-3',
                stepNumber: 3,
                stepTag: 'competitors',
                stepType: 'pure_agent',
                status: 'accepted',
                dependsOn: [],
                artifactId: 'artifact-3',
                retryCount: 0,
                maxRetries: 2,
                humanReviewDeadline: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              latestReview: {
                id: 'review-3',
                stepId: 'step-3',
                attemptNumber: 1,
                verdict: 'ACCEPT',
                score: 0.88,
                checklistResult: {},
                issues: [],
                suggestions: [],
                focusOnly: [],
                createdAt: new Date().toISOString(),
              },
              artifact: {
                id: 'artifact-3',
                title: 'Competitive map',
                content: 'Top-5 competitors with feature grid.',
                updatedAt: new Date().toISOString(),
              },
            },
          ],
        }),
      });
    });

    await page.route(`**/api/ideas/${idea.id}/validate/restart`, async (route) => {
      restartCalled += 1;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ runId: 'run-4' }),
      });
    });

    await page.goto(`${baseURL}/${workspace.slug}/ideas/${idea.id}`);

    await expect(page.getByText(/Отчёт по шагам|Step reports/i)).toBeVisible();
    await expect(page.getByText(/История запусков|Run history/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Начать сначала|Start over/i })).toBeVisible();

    await page.getByRole('button', { name: /Начать сначала|Start over/i }).click();
    await page
      .getByPlaceholder(/Опишите, что обновилось|Describe what has changed/i)
      .fill('Добавили новый контекст рынка');
    await page.getByRole('button', { name: /Подтвердить перезапуск|Confirm restart/i }).click();

    await expect.poll(() => restartCalled).toBe(1);
  });
});

