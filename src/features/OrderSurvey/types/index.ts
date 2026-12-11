export interface SurveyOption {
  id: number;
  option: string;
}

export interface SurveyQuestion {
  id: number;
  question: string;
  option_type: 'selection' | 'text' | string;
  // '1' = single choice, 'multiple' = multiple choice, 'text' = free text
  selection_option: '1' | 'multiple' | 'text' | string;
  required: boolean;
  options: SurveyOption[] | null;
  placeholder?: string;
}

export interface ActiveSurvey {
  id: number;
  show_count: number;
  survey: SurveyQuestion[];
}

export type SurveyQuestionKind = 'single' | 'multiple' | 'text';

export interface SurveyAnswerState {
  selected: number[];
  text: string;
}

export type SurveyAnswers = Record<number, SurveyAnswerState>;

export interface SurveyResponsePayload {
  question_id: number;
  selected_option_ids?: number[];
  answer?: string;
}
