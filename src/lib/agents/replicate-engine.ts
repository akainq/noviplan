const DEFAULT_MODEL = 'meta/meta-llama-3-8b-instruct';
const PREDICTION_TIMEOUT_MS = 5 * 60 * 1000;
const POLL_INTERVAL_MS = 1500;

interface ReplicatePrediction {
  id: string;
  status: string;
  output?: unknown;
  error?: string | null;
  logs?: string | null;
  urls?: {
    get?: string;
  };
}

export interface ReplicateAgentOptions {
  systemPrompt: string;
  userMessage: string;
  model?: string;
  maxTokens?: number;
  useGoogleSearch?: boolean;
  internalFunctions?: string[];
}

function getReplicateApiToken(): string {
  const token = process.env.REPLICATE_API_TOKEN ?? process.env.REPLICATE_API_KEY;
  if (!token) {
    throw new Error('REPLICATE_API_TOKEN is not set');
  }
  return token;
}

function parseModelRef(modelRef: string): { owner: string; name: string; version: string | null } {
  const [modelPath, versionPart] = modelRef.split(':');
  const [owner, name] = modelPath.split('/');
  if (!owner || !name) {
    throw new Error(
      `Invalid replicate model "${modelRef}". Expected "owner/model" or "owner/model:version".`,
    );
  }
  return { owner, name, version: versionPart ?? null };
}

function extractOutputText(output: unknown): string {
  if (typeof output === 'string') return output;
  if (Array.isArray(output)) {
    return output
      .map((item) => (typeof item === 'string' ? item : JSON.stringify(item)))
      .join('');
  }
  if (output && typeof output === 'object') {
    return JSON.stringify(output, null, 2);
  }
  return '(no output)';
}

async function requestPrediction(
  token: string,
  modelRef: string,
  input: Record<string, unknown>,
): Promise<ReplicatePrediction> {
  const { owner, name, version } = parseModelRef(modelRef);
  const endpoint = version
    ? 'https://api.replicate.com/v1/predictions'
    : `https://api.replicate.com/v1/models/${owner}/${name}/predictions`;

  const payload = version ? { version, input } : { input };
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Replicate prediction start failed: ${response.status} ${body}`);
  }

  return (await response.json()) as ReplicatePrediction;
}

async function pollPrediction(
  token: string,
  initial: ReplicatePrediction,
): Promise<ReplicatePrediction> {
  let prediction = initial;
  const startedAt = Date.now();

  while (prediction.status === 'starting' || prediction.status === 'processing') {
    if (Date.now() - startedAt > PREDICTION_TIMEOUT_MS) {
      throw new Error('Replicate prediction timed out');
    }
    if (!prediction.urls?.get) {
      throw new Error('Replicate response does not contain polling URL');
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    const response = await fetch(prediction.urls.get, {
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Replicate polling failed: ${response.status} ${body}`);
    }
    prediction = (await response.json()) as ReplicatePrediction;
  }

  return prediction;
}

export async function runReplicateAgent(opts: ReplicateAgentOptions): Promise<string> {
  const {
    systemPrompt,
    userMessage,
    model = DEFAULT_MODEL,
    maxTokens = 4096,
    useGoogleSearch = false,
    internalFunctions = [],
  } = opts;

  if (useGoogleSearch || internalFunctions.length > 0) {
    console.warn(
      '[replicate-engine] Provider does not support gateway tools yet; running in plain completion mode',
    );
  }

  const token = getReplicateApiToken();
  const prompt = `${systemPrompt}\n\n---\n\n${userMessage}`;

  const started = await requestPrediction(token, model, {
    prompt,
    max_tokens: maxTokens,
  });

  const done = await pollPrediction(token, started);
  if (done.status !== 'succeeded') {
    const reason = done.error ?? done.logs ?? 'unknown error';
    throw new Error(`Replicate prediction failed with status "${done.status}": ${reason}`);
  }

  return extractOutputText(done.output);
}
