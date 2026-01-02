
export interface Suggestion {
  id: string;
  text: string;
  type: 'continuation' | 'refinement' | 'insight';
  confidence: number;
}

export enum CopilotMode {
  PASSIVE = 'Passive',
  ASSISTIVE = 'Assistive',
  COLLABORATIVE = 'Collaborative'
}

export interface ControlMetrics {
  humanWords: number;
  aiWordsAccepted: number;
  steeringBalance: number; // 0 (AI) to 100 (Human)
}
