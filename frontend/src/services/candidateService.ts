import type { CreateCandidateRequest, CreateCandidateResponse } from '../types/candidate';
import { apiClient } from './apiClient';
import { getHttpErrorMessage } from './httpErrorMessage';

export const candidateService = {
  createCandidate: async (
    payload: CreateCandidateRequest
  ): Promise<CreateCandidateResponse> => {
    try {
      const response = await apiClient.post<CreateCandidateResponse>(
        '/candidates',
        payload
      );
      return response.data;
    } catch (error) {
      console.error('Failed to create candidate:', error);
      throw new Error(getHttpErrorMessage(error));
    }
  },
};
