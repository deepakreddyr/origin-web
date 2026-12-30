import { describe, it, expect, vi, beforeEach } from 'vitest';

const requestMock = vi.fn();
vi.mock('@/utilities/request', () => ({ request: (...args: any[]) => requestMock(...args), header: () => '' }));

import {
  CreatorProgrammeUnavailableError,
  apiErrorMessage,
  saveCreatorProfile
} from '@/features/Creators/services/creatorApi';

const input: any = { full_name: 'Asha', email: 'a@b.c', interests: [], social_accounts: [], submit: true };

beforeEach(() => requestMock.mockReset());

describe('creator API against a backend without the creator programme', () => {
  it('saveCreatorProfile rejects when the profile comes back without a creator part', async () => {
    requestMock.mockResolvedValue({ data: { name: 'Asha', email: 'a@b.c' } });
    const error = await saveCreatorProfile(input).catch((e) => e);
    expect(error).toBeInstanceOf(CreatorProgrammeUnavailableError);
    expect(await apiErrorMessage(error)).toBe("Creator applications aren't open yet. Please try again later.");
  });

  it('saveCreatorProfile resolves with the creator profile when supported', async () => {
    requestMock.mockResolvedValue({ data: { name: 'Asha', email: 'a@b.c', creator: { status: 'pending' } } });
    expect(await saveCreatorProfile(input)).toEqual({ status: 'pending', full_name: 'Asha', email: 'a@b.c' });
  });
});
