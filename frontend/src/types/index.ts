export interface User {
  id: string;
  email: string;
  name: string;
}

export interface QA {
  question: string;
  answer: string;
  order: number;
}

export interface Interview {
  _id: string;
  userId: string;
  qa: QA[];
  status: 'in_progress' | 'completed';
  createdAt: string;
}

export interface SkillScore {
  skill: string;
  score: number;
  explanation: string;
}

export interface Feedback {
  _id: string;
  interviewId: Interview;
  scores: SkillScore[];
  overallSummary: string;
  createdAt: string;
}
