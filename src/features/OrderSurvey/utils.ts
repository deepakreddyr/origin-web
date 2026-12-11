import { SurveyAnswers, SurveyQuestion, SurveyQuestionKind, SurveyResponsePayload } from './types';

export const MAX_TEXT_LENGTH = 2000;

export const getQuestionKind = (q: SurveyQuestion): SurveyQuestionKind | null => {
  if (q.option_type === 'text' || q.selection_option === 'text') return 'text';
  if (q.option_type === 'selection') {
    return q.selection_option === 'multiple' ? 'multiple' : 'single';
  }
  return null;
};

// Drops unknown types and choice questions that have no options to pick from.
export const getRenderableQuestions = (questions: SurveyQuestion[] = []) =>
  questions.filter((q) => {
    const kind = getQuestionKind(q);
    if (!kind) return false;
    return kind === 'text' || (q.options?.length ?? 0) > 0;
  });

export const isAnswered = (q: SurveyQuestion, answers: SurveyAnswers) => {
  const a = answers[q.id];
  if (!a) return false;
  return getQuestionKind(q) === 'text' ? a.text.trim().length > 0 : a.selected.length > 0;
};

export const buildPayload = (questions: SurveyQuestion[], answers: SurveyAnswers): SurveyResponsePayload[] =>
  questions
    .filter((q) => isAnswered(q, answers))
    .map((q) => {
      const a = answers[q.id];
      return getQuestionKind(q) === 'text'
        ? { question_id: q.id, answer: a.text.trim().slice(0, MAX_TEXT_LENGTH) }
        : { question_id: q.id, selected_option_ids: a.selected };
    });
