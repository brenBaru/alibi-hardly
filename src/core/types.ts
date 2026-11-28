export type Mode = "A" | "B";
export type Mark = "none" | "innocent" | "suspect" | "liar";

export interface Session {
  roomCode: string;
  caseId: string;
  mode: Mode;
  teamsEnabled: boolean;
  phase: "lobby" | "r1_alibis" | "r2_evidence" | "r3_accusation"
       | "investigation" | "verdict" | "reveal";
  stageIndex: number;
  players: { id: string; nick: string; characterId?: string; teamId?: string; isHost: boolean }[];
  unlockedClueIds: string[];
  roundEndsAt?: number;
}

export interface Notebook {
  marks: Record<string, Mark>;
  notes: { id: string; characterId?: string; text: string; ts: number }[];
  liarStamps: { statementId: string; ts: number }[];
}

export interface Verdict {
  playerOrTeamId: string;
  culpritId: string;
  methodId: string;
  motiveId: string;
  keyClueId: string;
  submittedAt: number;
}