
export interface CopyToConfig {
  sourceLabel: string;
  targetLabel: string;
  flowKey: string;
}

export interface CopyToSeed {
  flowKey: string;
  sourceId: number | string;
  sourceDocNo: string;
  extra?: Record<string, any>;
}