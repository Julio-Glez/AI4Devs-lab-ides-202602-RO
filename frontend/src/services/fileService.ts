import axios from 'axios';
import type { FileUploadResponse } from '../types/candidate';
import { getHttpErrorMessage } from './httpErrorMessage';

const baseURL =
  process.env.REACT_APP_API_URL?.replace(/\/$/, '') || 'http://localhost:3010';

export const fileService = {
  uploadResume: async (file: File): Promise<FileUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await axios.post<FileUploadResponse>(
        `${baseURL}/upload`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to upload file:', error);
      throw new Error(getHttpErrorMessage(error));
    }
  },
};
