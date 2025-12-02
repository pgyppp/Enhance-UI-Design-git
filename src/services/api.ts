const defaultBase = 'http://localhost:8000';
const envBase = (import.meta as any).env?.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = (() => {
  const base = envBase || defaultBase;
  try {
    const isLocal = base.includes('localhost') || base.includes('127.0.0.1');
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    const proto = typeof window !== 'undefined' ? window.location.protocol : 'http:';
    if (isLocal && host && host !== 'localhost' && host !== '127.0.0.1') {
      const port = (() => { try { return new URL(base).port || '8000'; } catch { return '8000'; } })();
      return `${proto}//${host}:${port}`;
    }
  } catch {}
  return base;
})();

// 存储token
let authToken: string | null = localStorage.getItem('auth_token');

export const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    localStorage.setItem('auth_token', token);
  } else {
    localStorage.removeItem('auth_token');
  }
};

export const getAuthToken = () => authToken;

// 通用请求函数
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const isFormData = options.body instanceof FormData;
  const headers: HeadersInit = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// 文件上传请求
async function uploadFile(
  endpoint: string,
  file: File,
  options: RequestInit = {}
): Promise<{ url: string; filename: string }> {
  const url = `${API_BASE_URL}${endpoint}`;
  const formData = new FormData();
  formData.append('file', file);

  const headers: HeadersInit = {};
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: formData,
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// 用户相关API
export interface User {
  id: number;
  username: string;
  email?: string;
  avatar_url?: string;
  status?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email?: string;
  avatar_url?: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface UserUpdateRequest {
  username?: string;
  email?: string;
  avatar_url?: string;
}

export const authAPI = {
  register: async (data: RegisterRequest): Promise<User> => {
    return request<User>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const formData = new URLSearchParams();
    formData.append('username', data.username);
    formData.append('password', data.password);

    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(error.detail || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log("Received access token from backend: ", result.access_token); // Add debug log for token check
    setAuthToken(result.access_token);
    return result;
  },

  getCurrentUser: async (): Promise<User> => {
    return request<User>('/api/auth/me');
  },

  updateProfile: async (data: UserUpdateRequest): Promise<User> => {
    return request<User>('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// 聊天室相关API
export interface Room {
  id: number;
  name: string;
  description?: string;
  is_group: boolean;
  created_by: number;
  created_at?: string;
  display_name?: string;
  display_avatar_url?: string;
}

export interface RoomCreate {
  name: string;
  description?: string;
  is_group?: boolean;
  member_ids?: number[];
}

export const roomsAPI = {
  getRooms: async (): Promise<Room[]> => {
    return request<Room[]>('/api/rooms');
  },

  createRoom: async (data: RoomCreate): Promise<Room> => {
    return request<Room>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  joinRoom: async (roomId: number): Promise<{ joined: boolean }> => {
    return request<{ joined: boolean }>(`/api/rooms/${roomId}/join`, {
      method: 'POST',
    });
  },
};

export const api = {
  get: <T>(endpoint: string, options?: RequestInit) => request<T>(endpoint, { method: 'GET', ...options }),
  post: <T>(endpoint: string, body: any, options?: RequestInit) => request<T>(endpoint, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body), ...options }),
  put: <T>(endpoint: string, body: any, options?: RequestInit) => request<T>(endpoint, { method: 'PUT', body: JSON.stringify(body), ...options }),
  delete: <T>(endpoint: string, options?: RequestInit) => request<T>(endpoint, { method: 'DELETE', ...options }),
  uploadFile: uploadFile,
};
export interface Message {
  id: number;
  room_id: number;
  sender_id: number;
  content: string;
  message_type: string;
  file_url?: string;
  created_at?: string;
  sender_username?: string;
  sender_avatar_url?: string;
}

export interface MessageCreate {
  room_id: number;
  content: string;
  message_type?: string;
  file_url?: string;
}

export interface MessageUpdateRequest {
  content: string;
}

export const messagesAPI = {
  getMessages: async (roomId: number, page: number = 1, size: number = 50): Promise<Message[]> => {
    return request<Message[]>(`/api/messages/rooms/${roomId}?page=${page}&size=${size}`);
  },

  sendMessage: async (data: MessageCreate): Promise<Message> => {
    return request<Message>('/api/messages', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateMessage: async (messageId: number, data: MessageUpdateRequest): Promise<Message> => {
    return request<Message>(`/api/messages/${messageId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  recallMessage: async (messageId: number): Promise<{ message: string }> => {
    return request<{ message: string }>(`/api/messages/${messageId}`, {
      method: 'DELETE',
    });
  },

  markRoomRead: async (roomId: number): Promise<{ room_id: number; last_read_message_id: number }> => {
    return request<{ room_id: number; last_read_message_id: number }>(`/api/messages/rooms/${roomId}/read`, {
      method: 'POST',
    });
  },

  getUnreadCounts: async (): Promise<Array<{ room_id: number; unread: number }>> => {
    return request<Array<{ room_id: number; unread: number }>>('/api/messages/unread_counts');
  },
};

// AI聊天相关API
export interface AIChatRequest {
  message: string;
  model?: string;
}

export interface AIChatResponse {
  response: string;
  model: string;
}

export const aiAPI = {
  chat: async (data: AIChatRequest): Promise<AIChatResponse> => {
    return request<AIChatResponse>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// 文件上传API
export const uploadAPI = {
  uploadImage: async (file: File): Promise<{ url: string; filename: string }> => {
    return uploadFile('/api/upload/image', file);
  },
  uploadDocument: async (file: File): Promise<{ url: string; filename: string }> => {
    return uploadFile('/api/upload/file', file);
  },
};

// 好友相关API
export interface Friend {
  id: number;
  username: string;
  email?: string;
  avatar_url?: string;
  status?: string;
  friendship_status?: string;
  created_at?: string;
}

export interface UserSearchResult {
  id: number;
  username: string;
  email?: string;
  avatar_url?: string;
  status?: string;
  is_friend: boolean;
  friendship_status?: string;
}

export const friendsAPI = {
  getFriends: async (): Promise<Friend[]> => {
    return request<Friend[]>('/api/friends/');
  },

  searchUsers: async (query: string): Promise<UserSearchResult[]> => {
    return request<UserSearchResult[]>(`/api/friends/search?q=${encodeURIComponent(query)}`);
  },

  addFriend: async (friendId: number): Promise<{ message: string; friend_id: number }> => {
    return request<{ message: string; friend_id: number }>('/api/friends/request', {
      method: 'POST',
      body: JSON.stringify({ friend_id: friendId }),
    });
  },

  removeFriend: async (friendId: number): Promise<{ message: string }> => {
    return request<{ message: string }>(`/api/friends/${friendId}`, {
      method: 'DELETE',
    });
  },

  createPrivateChat: async (friendId: number): Promise<{ room_id: number; exists: boolean }> => {
    return request<{ room_id: number; exists: boolean }>(`/api/friends/${friendId}/chat`, {
      method: 'POST',
    });
  },
};

// WebSocket连接
export const createWebSocket = (userId: number): WebSocket => {
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsHost = API_BASE_URL.replace(/^https?:/, '');
  const wsUrl = `${wsProtocol}${wsHost}/ws/${userId}`;
  console.log("Attempting WebSocket connection to:", wsUrl);
  const ws = new WebSocket(wsUrl);
  return ws;
};

