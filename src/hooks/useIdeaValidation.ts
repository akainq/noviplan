'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface ValidationRunData {
  id: string;
  ideaId: string;
  status: 'pending' | 'running' | 'paused' | 'completed' | 'failed';
  triggeredBy: string;
  summaryArtifactId?: string | null;
  goNoGoDecision?: 'go' | 'no_go' | null;
  decisionNote?: string | null;
  decidedBy?: string | null;
  decidedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ValidationStepData {
  id: string;
  runId: string;
  stepNumber: number;
  stepTag: string;
  stepType: 'human_agent' | 'pure_agent';
  status: string;
  dependsOn: number[];
  artifactId?: string | null;
  failureReason?: 'technical_error' | 'quality_reject' | 'awaiting_human' | 'needs_human_decision' | null;
  failureMessage?: string | null;
  retryCount: number;
  maxRetries: number;
  humanReviewDeadline?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ValidationReviewData {
  id: string;
  stepId: string;
  attemptNumber: number;
  verdict: 'ACCEPT' | 'REVISE' | 'REJECT';
  score: number;
  checklistResult: Record<string, boolean>;
  issues: Array<{
    field: string;
    severity: 'minor' | 'major' | 'critical';
    description: string;
    location: string;
  }>;
  suggestions: string[];
  focusOnly: string[];
  createdAt: string;
}

export interface ValidationStepArtifactData {
  id: string;
  title: string;
  content: string;
  updatedAt?: string;
}

export interface ValidationRunHistoryItem {
  id: string;
  status: 'pending' | 'running' | 'paused' | 'completed' | 'failed';
  createdAt: string;
  updatedAt: string;
  goNoGoDecision?: 'go' | 'no_go' | null;
}

export interface ValidationStepReport {
  step: ValidationStepData;
  latestReview: ValidationReviewData | null;
  artifact: ValidationStepArtifactData | null;
}

interface UseIdeaValidationOptions {
  ideaId: string;
}

const POLL_INTERVAL_MS = 5000;

export function useIdeaValidation({ ideaId }: UseIdeaValidationOptions) {
  const [run, setRun] = useState<ValidationRunData | null>(null);
  const [steps, setSteps] = useState<ValidationStepData[]>([]);
  const [reviews, setReviews] = useState<ValidationReviewData[]>([]);
  const [stepArtifacts, setStepArtifacts] = useState<ValidationStepArtifactData[]>([]);
  const [runHistory, setRunHistory] = useState<ValidationRunHistoryItem[]>([]);
  const [stepReports, setStepReports] = useState<ValidationStepReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchValidation = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/validate`);
      if (res.ok) {
        const data = await res.json();
        setRun(data.run);
        setSteps(data.steps ?? []);
        setReviews(data.reviews ?? []);
        setStepArtifacts(data.stepArtifacts ?? []);
        setRunHistory(data.runHistory ?? []);
        setStepReports(data.stepReports ?? []);
      }
    } catch (err) {
      console.error('Failed to fetch validation status:', err);
    } finally {
      setLoading(false);
    }
  }, [ideaId]);

  useEffect(() => {
    fetchValidation();
  }, [fetchValidation]);

  useEffect(() => {
    const isActive =
      run?.status === 'running' ||
      steps.some(
        (s) =>
          s.status === 'running' ||
          s.status === 'reviewing' ||
          s.status === 'needs_human_decision' ||
          s.status === 'awaiting_human',
      );

    if (isActive) {
      pollRef.current = setInterval(fetchValidation, POLL_INTERVAL_MS);
    }

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [run?.status, steps, fetchValidation]);

  const startValidation = useCallback(async () => {
    setStarting(true);
    try {
      const res = await fetch(`/api/ideas/${ideaId}/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        await fetchValidation();
      }
    } catch (err) {
      console.error('Failed to start validation:', err);
    } finally {
      setStarting(false);
    }
  }, [ideaId, fetchValidation]);

  const approveStep = useCallback(
    async (stepId: string) => {
      await fetch(`/api/ideas/${ideaId}/validate/steps/${stepId}/approve`, {
        method: 'POST',
      });
      await fetchValidation();
    },
    [ideaId, fetchValidation],
  );

  const skipStep = useCallback(
    async (stepId: string) => {
      await fetch(`/api/ideas/${ideaId}/validate/steps/${stepId}/skip`, {
        method: 'POST',
      });
      await fetchValidation();
    },
    [ideaId, fetchValidation],
  );

  const retryStep = useCallback(
    async (
      stepId: string,
      userFeedback?: string,
      retryBlocks?: Array<{ criterion: string; fact: string; source: string }>,
    ) => {
      await fetch(`/api/ideas/${ideaId}/validate/steps/${stepId}/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userFeedback, retryBlocks }),
      });
      await fetchValidation();
    },
    [ideaId, fetchValidation],
  );

  const regenerateStep = useCallback(
    async (stepId: string, userFeedback?: string) => {
      await fetch(`/api/ideas/${ideaId}/validate/steps/${stepId}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userFeedback }),
      });
      await fetchValidation();
    },
    [ideaId, fetchValidation],
  );

  const makeDecision = useCallback(
    async (decision: 'go' | 'no_go', decisionNote?: string) => {
      const res = await fetch(`/api/ideas/${ideaId}/validate/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, decisionNote }),
      });
      if (res.ok) {
        await fetchValidation();
      }
    },
    [ideaId, fetchValidation],
  );

  const restartValidation = useCallback(
    async (comment?: string) => {
      setRestarting(true);
      try {
        const res = await fetch(`/api/ideas/${ideaId}/validate/restart`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ comment }),
        });
        if (res.ok) {
          await fetchValidation();
        }
      } catch (err) {
        console.error('Failed to restart validation:', err);
      } finally {
        setRestarting(false);
      }
    },
    [ideaId, fetchValidation],
  );

  return {
    run,
    steps,
    reviews,
    stepArtifacts,
    runHistory,
    stepReports,
    loading,
    starting,
    restarting,
    fetchValidation,
    startValidation,
    restartValidation,
    approveStep,
    skipStep,
    retryStep,
    regenerateStep,
    makeDecision,
  };
}
