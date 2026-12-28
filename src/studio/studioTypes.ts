import { BlockType } from '../core/types';

export interface QuizDraftOption {
  text: string;
  explanation: string;
  isCorrect: boolean;
}

export interface VisualDraftBlock {
  id: string;
  type: BlockType;
  title: string;
  content: string;
  widgetName?: string;
  sourceRef?: string;
  language?: string;
  mediaUrl?: string;
  quizQuestion?: string;
  quizOptions?: QuizDraftOption[];
}
