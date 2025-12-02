import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageCircle,
  Send,
  User,
  Settings,
  LogOut,
  Users,
  Search,
  MoreVertical,
  Phone,
  Video,
  Paperclip,
  Smile,
  ChevronLeft,
  Image as ImageIcon,
  Sparkles,
  UserPlus,
  FileText,
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { Moments } from './Moments';
import { ProfileCenter } from './ProfileCenter';
import { AIChat } from './AIChat';
import { FriendsList } from './FriendsList';
import { CreateGroup } from './CreateGroup';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './ui/dropdown-menu';
import { roomsAPI, messagesAPI, createWebSocket, Room, Message as APIMessage, setAuthToken, Friend, friendsAPI, uploadAPI } from '../services/api';

interface UserInfo {
  username: string;
  userId: string;
  id: number;
  avatarUrl?: string;
}

interface MainWindowProps {
  userInfo: UserInfo;
  onLogout: () => void;
  onUserInfoUpdate: (userInfo: UserInfo) => void;
}

interface Contact {
  id: number;
  name: string;
  lastMessage: string;
  time: string;
  unread?: number;
  online?: boolean;
  avatar?: string;
  isGroup?: boolean;
}

interface Message {
  id: number;
  content: string;
  sender: 'me' | 'other';
  time: string;
  sender_id?: number;
  sender_name?: string;
  sender_avatar?: string;
  rawTimestamp?: string;
  message_type?: string;
  file_url?: string;
  room_id?: number;
}

type TabType = 'chat' | 'moments' | 'profile' | 'ai' | 'friends';

export function MainWindow({ userInfo, onLogout, onUserInfoUpdate }: MainWindowProps) {
  const [activeTab, setActiveTab] = useState<TabType>('chat');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [attachmentUploading, setAttachmentUploading] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

  const getUnreadStorageKey = useCallback(
    (roomId: number) => `chat_unread_${userInfo.id}_${roomId}`,
    [userInfo.id]
  );

  const readUnreadFromStorage = useCallback(
    (roomId: number): number => {
      if (typeof window === 'undefined') return 0;
      const storedValue = window.localStorage.getItem(getUnreadStorageKey(roomId));
      const parsed = storedValue ? parseInt(storedValue, 10) : 0;
      return Number.isNaN(parsed) ? 0 : parsed;
    },
    [getUnreadStorageKey]
  );

  const persistUnreadCount = useCallback(
    (roomId: number, count: number) => {
      if (typeof window === 'undefined') return;
      const key = getUnreadStorageKey(roomId);
      if (count <= 0) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, count.toString());
      }
    },
    [getUnreadStorageKey]
  );

  const formatApiMessage = (msg: APIMessage): Message => ({
    id: msg.id,
    content: msg.content,
    sender: msg.sender_id === userInfo.id ? 'me' : 'other',
    time: formatTime(msg.created_at),
    sender_id: msg.sender_id,
    sender_name: msg.sender_username,
    sender_avatar: msg.sender_avatar_url,
    rawTimestamp: msg.created_at,
    message_type: msg.message_type,
    file_url: msg.file_url,
    room_id: msg.room_id,
  });

  const buildLastMessagePreview = (messageType?: string, content?: string) => {
    if (messageType === 'image') return '[图片]';
    if (messageType === 'file') return `[文件] ${content || ''}`;
    return content || '';
  };

  const emojiOptions = ['😀', '😁', '😂', '😊', '😍', '🤔', '👍', '🎉', '❤️', '🔥'];

  const syncUnreadCountsFromServer = useCallback(async () => {
    try {
      const counts = await messagesAPI.getUnreadCounts();
      const countMap = new Map(counts.map((item) => [item.room_id, item.unread]));
      setContacts((previousContacts) => {
        if (!previousContacts.length) {
          return previousContacts;
        }
        return previousContacts.map((contact) => {
          const unread = countMap.has(contact.id)
            ? countMap.get(contact.id) ?? 0
            : contact.unread ?? 0;
          persistUnreadCount(contact.id, unread);
          return {
            ...contact,
            unread,
          };
        });
      });
    } catch (error) {
      console.warn('Failed to sync unread counts from server:', error);
    }
  }, [persistUnreadCount]);

  // 格式化时间
  const formatTime = useCallback((dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return '昨天';
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
    }
  }, []);

  // 加载聊天室列表
  useEffect(() => {
    const loadRooms = async () => {
      try {
        setLoadingRooms(true);
        const roomList = await roomsAPI.getRooms();
        setRooms(roomList);

        let serverCounts: Array<{ room_id: number; unread: number }> = [];
        try {
          serverCounts = await messagesAPI.getUnreadCounts();
        } catch (error) {
          console.warn('Failed to sync unread counts from server:', error);
        }

        const countMap = new Map(serverCounts.map((item) => [item.room_id, item.unread]));
        const contactList: Contact[] = roomList.map((room) => {
          const unread = countMap.has(room.id)
            ? countMap.get(room.id) ?? 0
            : readUnreadFromStorage(room.id);
          persistUnreadCount(room.id, unread);
          return {
            id: room.id,
            name: room.display_name || room.name,
            lastMessage: '',
            time: formatTime(room.created_at),
            online: false,
            isGroup: room.is_group,
            unread: unread > 0 ? unread : undefined,
            avatar: room.display_avatar_url || undefined,
          };
        });

        setContacts(contactList);
        setSelectedContact((previousContact) => previousContact ?? contactList[0] ?? null);
      } catch (error) {
        console.error('Failed to load rooms:', error);
      } finally {
        setLoadingRooms(false);
      }
    };

    loadRooms();
  }, [formatTime, persistUnreadCount, readUnreadFromStorage]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const handleFocus = () => {
      syncUnreadCountsFromServer();
    };

    const handleOnline = () => {
      syncUnreadCountsFromServer();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        syncUnreadCountsFromServer();
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncUnreadCountsFromServer]);

  // 加载消息
  useEffect(() => {
    if (!selectedContact) return;
    const roomId = selectedContact.id;
    
    const loadMessages = async () => {
      try {
        setLoadingMessages(true);
        const messageList = await messagesAPI.getMessages(roomId);
        
        const formattedMessages: Message[] = messageList.map(formatApiMessage);
        
        setMessages(formattedMessages);
        const latestMessage = formattedMessages[formattedMessages.length - 1];
        setContacts(prev =>
          prev.map(contact =>
            contact.id === roomId
              ? {
                  ...contact,
                  unread: undefined,
                  lastMessage: latestMessage
                    ? buildLastMessagePreview(latestMessage.message_type, latestMessage.content)
                    : contact.lastMessage,
                  time: latestMessage?.time || contact.time,
                }
              : contact
          )
        );
        persistUnreadCount(roomId, 0);
        messagesAPI.markRoomRead(roomId).catch(err => console.warn('markRoomRead failed:', err));
      } catch (error) {
        console.error('Failed to load messages:', error);
      } finally {
        setLoadingMessages(false);
      }
    };
    
    loadMessages();
  }, [selectedContact, userInfo.id, persistUnreadCount]);

  // WebSocket连接
  useEffect(() => {
    if (!userInfo.id) return;
    
    const ws = createWebSocket(userInfo.id);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connected');
      syncUnreadCountsFromServer();
    };
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'new_message' && data.message) {
          const msg = data.message;
          const normalizedMessage = formatApiMessage(msg);
          if (msg.room_id === selectedContact?.id) {
            setMessages(prev => [...prev, normalizedMessage]);
          }

          const shouldIncrementUnread = msg.room_id !== selectedContact?.id;

          setContacts(prev =>
            prev.map(contact => {
              if (contact.id !== msg.room_id) return contact;
              const nextUnread = shouldIncrementUnread ? (contact.unread ?? 0) + 1 : 0;
              persistUnreadCount(contact.id, nextUnread);
              return {
                ...contact,
                lastMessage: buildLastMessagePreview(msg.message_type, msg.content),
                time: formatTime(msg.created_at),
                unread: nextUnread > 0 ? nextUnread : undefined,
              };
            })
          );
        } else if (data.type === 'message_updated' && data.message) {
          const updated = formatApiMessage(data.message);
          setMessages(prev => prev.map(msg => (msg.id === updated.id ? updated : msg)));
          setContacts(prev =>
            prev.map(contact =>
              contact.id === updated.room_id
                ? {
                    ...contact,
                    lastMessage: buildLastMessagePreview(updated.message_type, updated.content),
                  }
                : contact
            )
          );
        } else if (data.type === 'message_recalled') {
          const { message_id, room_id } = data;
          if (editingMessage && editingMessage.id === message_id) {
            cancelEditing();
          }
          setMessages(prev => prev.filter(msg => msg.id !== message_id));
          setContacts(prev =>
            prev.map(contact => {
              if (contact.id !== room_id) return contact;
              const updatedUnread = room_id === selectedContact?.id ? 0 : Math.max((contact.unread ?? 0) - 1, 0);
              persistUnreadCount(contact.id, updatedUnread);
              return {
                ...contact,
                unread: updatedUnread > 0 ? updatedUnread : undefined,
                lastMessage: '[消息已撤回]',
              };
            })
          );
        } else if (data.type === 'status_update') {
          const statusEvent = new CustomEvent('userStatusUpdate', {
            detail: { userId: data.user_id, status: data.status },
          });
          window.dispatchEvent(statusEvent);
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
    
    ws.onclose = () => {
      console.log('WebSocket closed');
    };
    
    return () => {
      ws.close();
    };
  }, [persistUnreadCount, selectedContact?.id, syncUnreadCountsFromServer, userInfo.id]);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!selectedContact) return;
    const trimmedMessage = inputMessage.trim();

    if (editingMessage) {
      if (!trimmedMessage) {
        alert('请输入新的消息内容');
        return;
      }
      try {
        const updated = await messagesAPI.updateMessage(editingMessage.id, { content: trimmedMessage });
        const formatted = formatApiMessage(updated);
        setMessages(prev => prev.map(msg => (msg.id === formatted.id ? formatted : msg)));
        setContacts(prev =>
          prev.map(contact =>
            contact.id === selectedContact.id
              ? {
                  ...contact,
                  lastMessage: buildLastMessagePreview(formatted.message_type, formatted.content),
                }
              : contact
          )
        );
        setEditingMessage(null);
        setInputMessage('');
      } catch (error) {
        console.error('Failed to edit message:', error);
        alert('编辑消息失败，请稍后重试');
      }
      return;
    }

    if (!trimmedMessage) return;

    try {
      const newMessage = await messagesAPI.sendMessage({
        room_id: selectedContact.id,
        content: trimmedMessage,
        message_type: 'text',
      });

      const formattedMessage = formatApiMessage(newMessage);

      setMessages(prev => [...prev, formattedMessage]);
      setContacts(prev =>
        prev.map(contact =>
          contact.id === selectedContact.id
            ? {
                ...contact,
                lastMessage: buildLastMessagePreview(formattedMessage.message_type, formattedMessage.content),
                time: formatTime(newMessage.created_at),
                unread: undefined,
              }
            : contact
        )
      );
      persistUnreadCount(selectedContact.id, 0);
      setInputMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('发送消息失败，请重试');
    }
  };

  const handleRecallMessage = async (messageId: number) => {
    try {
      await messagesAPI.recallMessage(messageId);
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    } catch (error) {
      console.error('Failed to recall message:', error);
      alert('撤回失败，请稍后重试');
    }
  };

  const handleAttachmentUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    type: 'image' | 'file'
  ) => {
    if (!selectedContact) return;
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setAttachmentUploading(true);
      const uploadResult =
        type === 'image' ? await uploadAPI.uploadImage(file) : await uploadAPI.uploadDocument(file);

      const newMessage = await messagesAPI.sendMessage({
        room_id: selectedContact.id,
        content: uploadResult.filename,
        message_type: type === 'image' ? 'image' : 'file',
        file_url: uploadResult.url,
      });

      const formattedMessage = formatApiMessage(newMessage);
      setMessages(prev => [...prev, formattedMessage]);
      setContacts(prev =>
        prev.map(contact =>
          contact.id === selectedContact.id
            ? {
                ...contact,
                lastMessage: buildLastMessagePreview(formattedMessage.message_type, formattedMessage.content),
                time: formatTime(newMessage.created_at),
                unread: undefined,
              }
            : contact
        )
      );
      persistUnreadCount(selectedContact.id, 0);
    } catch (error) {
      console.error('Failed to upload file:', error);
      alert('发送附件失败，请重试');
    } finally {
      setAttachmentUploading(false);
      event.target.value = '';
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setInputMessage(prev => prev + emoji);
    setShowEmojiPicker(false);
    messageInputRef.current?.focus();
  };

  const startEditingMessage = (message: Message) => {
    if (message.message_type !== 'text') return;
    setEditingMessage(message);
    setInputMessage(message.content);
    setShowEmojiPicker(false);
    messageInputRef.current?.focus();
  };

  const cancelEditing = () => {
    setEditingMessage(null);
    setInputMessage('');
  };

  const handleSelectContact = (contact: Contact) => {
    setSelectedContact(contact);
    setContacts(prev => prev.map(c => (c.id === contact.id ? { ...c, unread: undefined } : c)));
    persistUnreadCount(contact.id, 0);
    messagesAPI.markRoomRead(contact.id).catch(err => console.warn('markRoomRead failed:', err));
  };

  const handleLogout = () => {
    setAuthToken(null);
    if (wsRef.current) {
      wsRef.current.close();
    }
    onLogout();
  };

  return (
    <>
      <input
        type="file"
        ref={imageInputRef}
        accept="image/*"
        className="hidden"
        onChange={(event) => handleAttachmentUpload(event, 'image')}
      />
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        onChange={(event) => handleAttachmentUpload(event, 'file')}
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex h-screen overflow-hidden transition-colors duration-300"
        style={{ backgroundColor: 'var(--color-background)' }}
      >
      {/* 左侧导航栏 */}
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="w-20 flex flex-col items-center py-6 space-y-6 shadow-lg"
        style={{ background: `linear-gradient(180deg, var(--color-primary), var(--color-primary-dark))` }}
      >
        {/* Logo */}
        <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mb-4">
          <MessageCircle className="w-7 h-7 text-white" strokeWidth={2.5} />
        </div>

        {/* 导航按钮 */}
        <div className="flex-1 flex flex-col space-y-4">
          <NavButton
            icon={MessageCircle}
            label="消息"
            active={activeTab === 'chat'}
            onClick={() => setActiveTab('chat')}
          />
          <NavButton
            icon={Sparkles}
            label="AI 助手"
            active={activeTab === 'ai'}
            onClick={() => setActiveTab('ai')}
          />
          <NavButton
            icon={Users}
            label="好友"
            active={activeTab === 'friends'}
            onClick={() => setActiveTab('friends')}
          />
          <NavButton
            icon={ImageIcon}
            label="朋友圈"
            active={activeTab === 'moments'}
            onClick={() => setActiveTab('moments')}
          />
          <NavButton
            icon={User}
            label="我的"
            active={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
          />
        </div>

        {/* 用户头像 */}
        <div className="mt-auto">
          <Avatar className="w-11 h-11 ring-2 ring-white/30 cursor-pointer hover:ring-white/60 transition-all">
            {userInfo.avatarUrl && (
              <AvatarImage src={userInfo.avatarUrl} alt={userInfo.username} />
            )}
            <AvatarFallback className="bg-white/20 backdrop-blur-sm text-white">
              {userInfo.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
      </motion.div>

      {/* 主内容区域 */}
      <div className="flex-1 flex overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-1"
            >
              <ChatContent
                userInfo={userInfo}
                selectedContact={selectedContact}
                onSelectContact={handleSelectContact}
                messages={messages}
                inputMessage={inputMessage}
                setInputMessage={setInputMessage}
                handleSendMessage={handleSendMessage}
                contacts={contacts}
                loadingRooms={loadingRooms}
                loadingMessages={loadingMessages}
                onCreateGroup={() => setShowCreateGroup(true)}
                messagesEndRef={messagesEndRef}
                onShowFriends={() => setActiveTab('friends')}
                editingMessage={editingMessage}
                onCancelEditing={cancelEditing}
                onStartEditing={startEditingMessage}
                onRecallMessage={handleRecallMessage}
                attachmentUploading={attachmentUploading}
                showEmojiPicker={showEmojiPicker}
                setShowEmojiPicker={setShowEmojiPicker}
                onEmojiSelect={handleEmojiSelect}
                imageInputRef={imageInputRef}
                fileInputRef={fileInputRef}
                messageInputRef={messageInputRef}
              />
            </motion.div>
          )}

          {activeTab === 'ai' && (
            <motion.div
              key="ai"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1"
            >
              <AIChat userInfo={userInfo} />
            </motion.div>
          )}

          {activeTab === 'moments' && (
            <motion.div
              key="moments"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1"
            >
              <Moments userInfo={userInfo} />
            </motion.div>
          )}

          {activeTab === 'friends' && (
            <motion.div
              key="friends"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1"
            >
              <FriendsList
                currentUserId={userInfo.id}
                onSelectFriend={async (friend) => {
                  // 选择好友后，创建或切换到私聊
                  try {
                    // 使用专门的API创建私聊
                    const chatResult = await friendsAPI.createPrivateChat(friend.id);
                    
                    // 重新加载房间列表
                    const roomList = await roomsAPI.getRooms();
                    setRooms(roomList);

                    let serverCounts: Array<{ room_id: number; unread: number }> = [];
                    try {
                      serverCounts = await messagesAPI.getUnreadCounts();
                    } catch (error) {
                      console.warn('Failed to sync unread counts from server:', error);
                    }
                    const countMap = new Map(serverCounts.map((item) => [item.room_id, item.unread]));
                    const contactList: Contact[] = roomList.map(room => {
                      const unread = countMap.has(room.id)
                        ? countMap.get(room.id) ?? 0
                        : readUnreadFromStorage(room.id);
                      persistUnreadCount(room.id, unread);
                      return {
                        id: room.id,
                        name: room.name,
                        lastMessage: '',
                        time: formatTime(room.created_at),
                        online: false,
                        isGroup: room.is_group,
                        unread,
                      };
                    });
                    setContacts(contactList);
                    
                    // 找到刚创建的房间
                    const privateRoom = roomList.find(r => r.id === chatResult.room_id);
                    if (privateRoom) {
                      const contact: Contact = {
                        id: privateRoom.id,
                        name: friend.username,
                        lastMessage: '',
                        time: '',
                        online: friend.status === 'online',
                        avatar: friend.avatar_url,
                        isGroup: privateRoom.is_group,
                        unread: readUnreadFromStorage(privateRoom.id),
                      };
                      setSelectedContact(contact);
                      setActiveTab('chat');
                    }
                  } catch (error: any) {
                    console.error('Failed to create/switch to private chat:', error);
                    alert(error.message || '创建私聊失败，请重试');
                  }
                }}
              />
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1"
            >
              <ProfileCenter
                userInfo={userInfo}
                onLogout={handleLogout}
                onUserInfoChange={onUserInfoUpdate}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 创建群聊对话框 */}
      {showCreateGroup && (
        <CreateGroup
          onClose={() => setShowCreateGroup(false)}
          onGroupCreated={() => {
            // 重新加载聊天室列表
            const loadRooms = async () => {
              try {
                setLoadingRooms(true);
                const roomList = await roomsAPI.getRooms();
                setRooms(roomList);

                let serverCounts: Array<{ room_id: number; unread: number }> = [];
                try {
                  serverCounts = await messagesAPI.getUnreadCounts();
                } catch (error) {
                  console.warn('Failed to sync unread counts from server:', error);
                }
                const countMap = new Map(serverCounts.map((item) => [item.room_id, item.unread]));
                const contactList: Contact[] = roomList.map(room => {
                  const unread = countMap.has(room.id)
                    ? countMap.get(room.id) ?? 0
                    : readUnreadFromStorage(room.id);
                  persistUnreadCount(room.id, unread);
                  return {
                    id: room.id,
                    name: room.name,
                    lastMessage: '',
                    time: formatTime(room.created_at),
                    online: false,
                    isGroup: room.is_group,
                    unread,
                  };
                });
                setContacts(contactList);
              } catch (error) {
                console.error('Failed to load rooms:', error);
              } finally {
                setLoadingRooms(false);
              }
            };
            loadRooms();
            setShowCreateGroup(false);
          }}
        />
      )}
    </motion.div>
    </>
  );
}

// 导航按钮组件
function NavButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: any;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 group ${
        active ? 'bg-white shadow-lg' : 'hover:bg-white/10'
      }`}
    >
      <Icon className={`w-6 h-6 ${active ? 'text-[#667EEA]' : 'text-white/80 group-hover:text-white'}`} />
      {active && (
        <motion.div
          layoutId="activeTab"
          className="absolute inset-0 bg-white rounded-2xl -z-10"
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        />
      )}
      <span className="sr-only">{label}</span>
    </button>
  );
}

// 聊天界面内容组件
function ChatContent({
  userInfo,
  selectedContact,
  onSelectContact,
  messages,
  inputMessage,
  setInputMessage,
  handleSendMessage,
  contacts,
  loadingRooms,
  loadingMessages,
  onCreateGroup,
  messagesEndRef,
  onShowFriends,
  editingMessage,
  onCancelEditing,
  onStartEditing,
  onRecallMessage,
  attachmentUploading,
  showEmojiPicker,
  onEmojiSelect,
  setShowEmojiPicker,
  imageInputRef,
  fileInputRef,
  messageInputRef,
}: {
  userInfo: UserInfo;
  selectedContact: Contact | null;
  onSelectContact: (contact: Contact) => void;
  messages: Message[];
  inputMessage: string;
  setInputMessage: (message: string) => void;
  handleSendMessage: () => void;
  contacts: Contact[];
  loadingRooms: boolean;
  loadingMessages: boolean;
  onCreateGroup: () => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  onShowFriends: () => void;
  editingMessage: Message | null;
  onCancelEditing: () => void;
  onStartEditing: (message: Message) => void;
  onRecallMessage: (messageId: number) => void;
  attachmentUploading: boolean;
  showEmojiPicker: boolean;
  onEmojiSelect: (emoji: string) => void;
  setShowEmojiPicker: React.Dispatch<React.SetStateAction<boolean>>;
  imageInputRef: React.RefObject<HTMLInputElement>;
  fileInputRef: React.RefObject<HTMLInputElement>;
  messageInputRef: React.RefObject<HTMLInputElement>;
}) {
  return (
    <>
      {/* 侧边栏 - 联系人列表 */}
      <div className="w-80 flex flex-col bg-white border-r border-slate-200 hidden sm:flex min-h-0 overflow-hidden">
        {/* 用户信息头部 */}
        <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-[#667EEA]/5 to-[#764BA2]/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12 ring-2 ring-[#667EEA]/20">
                {userInfo.avatarUrl && (
                  <AvatarImage src={userInfo.avatarUrl} alt={userInfo.username} />
                )}
                <AvatarFallback className="bg-gradient-to-br from-[#667EEA] to-[#764BA2] text-white">
                  {userInfo.username.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-slate-900" style={{ fontWeight: '600' }}>
                  {userInfo.username}
                </h3>
                <p className="text-xs text-slate-500">在线</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="w-9 h-9 hover:bg-purple-50">
              <Settings className="w-4 h-4 text-slate-600" />
            </Button>
          </div>

          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="搜索联系人或消息..."
              className="pl-10 h-10 bg-white border-slate-200 focus:border-[#667EEA]"
            />
          </div>
          
          {/* 操作按钮 */}
          <div className="flex space-x-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={onShowFriends}
              className="flex-1 border-[#667EEA] text-[#667EEA] hover:bg-[#667EEA]/10"
            >
              <UserPlus className="w-4 h-4 mr-1" />
              好友列表
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onCreateGroup}
              className="flex-1 border-[#667EEA] text-[#667EEA] hover:bg-[#667EEA]/10"
            >
              <Users className="w-4 h-4 mr-1" />
              创建群聊
            </Button>
          </div>
        </div>

        {/* 联系人列表 */}
        <ScrollArea className="flex-1 min-h-0 h-full overflow-y-auto">
          <div className="p-2">
            {loadingRooms ? (
              <div className="text-center py-8 text-slate-500">加载中...</div>
            ) : contacts.length === 0 ? (
              <div className="text-center py-8 text-slate-500">暂无聊天室，创建或加入一个开始聊天吧</div>
            ) : (
              contacts.map((contact) => {
                const hasUnread = typeof contact.unread === 'number' && contact.unread > 0;
                return (
                  <motion.div
                    key={contact.id}
                    whileHover={{ x: 4 }}
                    onClick={() => {
                      onSelectContact(contact);
                    }}
                    className={`flex items-center space-x-3 p-3 rounded-xl cursor-pointer transition-colors ${
                      selectedContact?.id === contact.id
                        ? 'bg-gradient-to-r from-[#667EEA]/10 to-[#764BA2]/10 border border-[#667EEA]/20'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        {contact.avatar && (
                          <AvatarImage src={contact.avatar} alt={contact.name} />
                        )}
                        <AvatarFallback className="bg-gradient-to-br from-slate-200 to-slate-300 text-slate-700">
                          {contact.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      {contact.online && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="text-slate-900 truncate" style={{ fontWeight: '600' }}>
                          {contact.name}
                        </h4>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {contact.isGroup && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                              群聊
                            </span>
                          )}
                          <span className="text-xs text-slate-400">{contact.time}</span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-500 truncate">{contact.lastMessage || '暂无消息'}</p>
                    </div>
                    {hasUnread && (
                      <div className="flex-shrink-0 min-w-[22px] h-5 px-1.5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                        {contact.unread}
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </div>

      {/* 聊天区域 */}
      <div className="flex-1 flex flex-col bg-slate-50 min-h-0 overflow-hidden">
        {selectedContact ? (
          <>
            {/* 聊天头部 */}
            <div className="flex items-center justify-between p-4 bg-white border-b border-slate-200 shadow-sm">
              <div className="flex items-center space-x-3">
                <Avatar className="w-10 h-10">
                  {selectedContact.avatar && (
                    <AvatarImage src={selectedContact.avatar} alt={selectedContact.name} />
                  )}
                  <AvatarFallback className="bg-gradient-to-br from-slate-200 to-slate-300">
                    {selectedContact.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-slate-900" style={{ fontWeight: '600' }}>
                    {selectedContact.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedContact.isGroup ? '群聊' : selectedContact.online ? '在线' : '离线'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="icon" className="hover:bg-purple-50">
                  <Phone className="w-5 h-5 text-slate-600" />
                </Button>
                <Button variant="ghost" size="icon" className="hover:bg-purple-50">
                  <Video className="w-5 h-5 text-slate-600" />
                </Button>
                <Button variant="ghost" size="icon" className="hover:bg-purple-50">
                  <MoreVertical className="w-5 h-5 text-slate-600" />
                </Button>
              </div>
            </div>

            {/* 消息列表 */}
            <ScrollArea className="flex-1 p-4 min-h-0 h-full overflow-y-auto">
              {loadingMessages ? (
                <div className="text-center py-8 text-slate-500">加载消息中...</div>
              ) : messages.length === 0 ? (
                <div className="text-center py-8 text-slate-500">暂无消息，开始对话吧</div>
              ) : (
                messages.map((message, index) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`flex mb-4 ${message.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex flex-col max-w-md ${message.sender === 'me' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`text-xs mb-1 flex items-center gap-2 ${
                        message.sender === 'me' ? 'text-purple-300 justify-end' : 'text-slate-500'
                      }`}
                    >
                      <span>{message.sender === 'me' ? userInfo.username : message.sender_name || '好友'}</span>
                      <span>·</span>
                      <span>{message.time}</span>
                    </div>
                    <div className="relative w-full">
                      <div
                        className={`w-full px-4 py-3 rounded-2xl shadow-sm ${
                          message.sender === 'me'
                            ? 'bg-gradient-to-r from-[#667EEA] to-[#764BA2] text-white rounded-br-sm'
                            : 'bg-white text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        {message.message_type === 'image' && message.file_url ? (
                          <img
                            src={message.file_url}
                            alt={message.content}
                            className="rounded-xl max-h-60 object-cover"
                          />
                        ) : message.message_type === 'file' && message.file_url ? (
                          <a
                            href={message.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center space-x-3 text-left"
                          >
                            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                              <FileText
                                className={`w-5 h-5 ${
                                  message.sender === 'me' ? 'text-white' : 'text-[#667EEA]'
                                }`}
                              />
                            </div>
                            <div>
                              <p className="font-semibold truncate">{message.content || '文件'}</p>
                              <p className="text-xs opacity-80">点击下载</p>
                            </div>
                          </a>
                        ) : (
                          <p>{message.content}</p>
                        )}
                      </div>
                      {message.sender === 'me' && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="absolute -top-2 -right-2 w-7 h-7 flex items-center justify-center rounded-full bg-white shadow hover:bg-slate-100"
                              aria-label="消息操作"
                            >
                              <MoreVertical className="w-4 h-4 text-slate-500" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {message.message_type === 'text' && (
                              <DropdownMenuItem
                                onSelect={(event) => {
                                  event.preventDefault();
                                  onStartEditing(message);
                                }}
                              >
                                编辑
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-red-600"
                              onSelect={(event) => {
                                event.preventDefault();
                                onRecallMessage(message.id);
                              }}
                            >
                              撤回
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                </motion.div>
                ))
              )}
              <div ref={messagesEndRef} />
            </ScrollArea>

            {/* 输入区域 */}
            <div className="p-4 bg-white border-t border-slate-200">
              {editingMessage && (
                <div className="flex items-center justify-between text-sm text-amber-600 mb-2">
                  <span>正在编辑一条消息</span>
                  <button onClick={cancelEditing} className="underline">取消编辑</button>
                </div>
              )}
              <div className="flex items-end space-x-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-purple-50 flex-shrink-0"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={attachmentUploading}
                >
                  <ImageIcon className="w-5 h-5 text-slate-600" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-purple-50 flex-shrink-0"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachmentUploading}
                >
                  <Paperclip className="w-5 h-5 text-slate-600" />
                </Button>
                <div className="flex-1 relative">
                  <Input
                    ref={messageInputRef}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={editingMessage ? '编辑消息...' : '输入消息...'}
                    className="pr-12 resize-none border-slate-200 focus:border-[#667EEA]"
                    disabled={attachmentUploading}
                  />
                  {showEmojiPicker && (
                    <div className="absolute bottom-14 left-0 bg-white border border-slate-200 rounded-xl shadow-lg p-2 flex flex-wrap gap-2 w-56 z-10">
                      {emojiOptions.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => handleEmojiSelect(emoji)}
                          className="text-xl hover:scale-110 transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-purple-50 flex-shrink-0"
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                >
                  <Smile className="w-5 h-5 text-slate-600" />
                </Button>
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim()}
                  className="h-10 bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white shadow-lg shadow-purple-500/30"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {editingMessage ? '保存' : '发送'}
                </Button>
              </div>
              {attachmentUploading && (
                <p className="text-xs text-slate-400 mt-2">附件上传中...</p>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="w-20 h-20 text-slate-300 mx-auto mb-4" />
              <h3 className="text-slate-500 text-lg">选择一个联系人开始聊天</h3>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
