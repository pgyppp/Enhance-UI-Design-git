import { api } from './api';

interface MomentCreate {
  content: string;
  image?: File;
}

interface MomentOut {
  id: number;
  user_id: number;
  content: string;
  image_url?: string;
  created_at: string;
  username: string;
}

interface MomentLikeOut {
  id: number;
  moment_id: number;
  user_id: number;
  created_at: string;
}

interface MomentCommentCreate {
  content: string;
}

interface MomentCommentOut {
  id: number;
  moment_id: number;
  user_id: number;
  content: string;
  created_at: string;
  username: string;
}

export const momentsAPI = {
  createMoment: async (content: string, image?: File) => {
    const formData = new FormData();
    formData.append('content', content);
    if (image) {
      formData.append('image', image);
    }
    return api.post<MomentOut>('/api/moments/', formData);
  },

  getMoments: async () => {
    return api.get<MomentOut[]>('/api/moments/');
  },

  likeMoment: async (momentId: number) => {
    return api.post<MomentLikeOut>(`/api/moments/${momentId}/like`, {});
  },

  unlikeMoment: async (momentId: number) => {
    await api.delete(`/api/moments/${momentId}/like`);
  },

  commentMoment: async (momentId: number, comment: MomentCommentCreate) => {
    return api.post<MomentCommentOut>(`/api/moments/${momentId}/comment`, comment);
  },

  getMomentComments: async (momentId: number) => {
    return api.get<MomentCommentOut[]>(`/api/moments/${momentId}/comments`);
  },
};