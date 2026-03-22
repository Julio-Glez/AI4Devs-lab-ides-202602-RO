export type CreateEducationBody = {
  institution: string;
  title: string;
  startDate: string;
  endDate?: string | null;
};

export type CreateWorkBody = {
  company: string;
  position: string;
  description?: string | null;
  startDate: string;
  endDate?: string | null;
};

export type CreateCandidateBody = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  educations?: CreateEducationBody[];
  workExperiences?: CreateWorkBody[];
  cv?: { filePath?: string; fileType?: string };
};

export type CandidateCreatedDto = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address: string | null;
};
