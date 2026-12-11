import { mainApiUrl } from '@/url';
import { header, request } from '@/utilities/request';
import { ActiveSurvey, SurveyResponsePayload } from '../types';

export const fetchActiveSurvey = async (): Promise<ActiveSurvey | null> => {
  const res: any = await request(mainApiUrl.surveyActive, {
    method: 'GET',
    headers: { Authorization: header(), Accept: 'application/json' }
  });
  return res?.data ?? null;
};

// Throws an Error with the server message when the submit is rejected.
export const submitSurvey = async (surveyId: number, responses: SurveyResponsePayload[]) => {
  try {
    await request(`${mainApiUrl.surveys}/${surveyId}/responses`, {
      method: 'POST',
      headers: { Authorization: header(), Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ responses })
    });
  } catch (err: any) {
    const body = await err?.response?.json?.().catch(() => null);
    throw new Error(body?.message || 'Could not submit your review. Please try again.');
  }
};
