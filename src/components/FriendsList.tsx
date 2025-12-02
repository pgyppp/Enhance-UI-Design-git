import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserPlus, Users, X, Trash2, User } from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { friendsAPI, Friend } from '../services/api';
import { AddFriend } from './AddFriend';
import { UserProfile } from './UserProfile';

interface FriendsListProps {
  onSelectFriend?: (friend: Friend) => void;
  currentUserId: number;
}

export function FriendsList({ onSelectFriend, currentUserId }: FriendsListProps) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [removing, setRemoving] = useState<number | null>(null);
  const [selectedUserProfile, setSelectedUserProfile] = useState<Friend | null>(null);

  const loadFriends = async () => {
    try {
      setLoading(true);
      const friendList = await friendsAPI.getFriends();
      setFriends(friendList);
    } catch (error) {
      console.error('Failed to load friends:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFriends();
  }, []);

  useEffect(() => {
    const handleStatusUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ userId: number; status: string }>;
      const { userId, status } = customEvent.detail || {};
      if (typeof userId !== 'number' || !status) return;
      setFriends(prev =>
        prev.map(friend =>
          friend.id === userId ? { ...friend, status } : friend
        )
      );
    };

    window.addEventListener('userStatusUpdate', handleStatusUpdate);
    return () => {
      window.removeEventListener('userStatusUpdate', handleStatusUpdate);
    };
  }, []);

  const handleRemoveFriend = async (friendId: number) => {
    if (!confirm('确定要删除这个好友吗？')) return;

    try {
      setRemoving(friendId);
      await friendsAPI.removeFriend(friendId);
      setFriends(prev => prev.filter(f => f.id !== friendId));
      setSelectedUserProfile(null); // 关闭个人信息页面
    } catch (error: any) {
      alert(error.message || '删除好友失败');
    } finally {
      setRemoving(null);
    }
  };

  const handleViewProfile = (friend: Friend, e: React.MouseEvent) => {
    e.stopPropagation(); // 防止触发 onSelectFriend
    setSelectedUserProfile(friend);
  };

  const handleSendMessage = () => {
    if (selectedUserProfile && onSelectFriend) {
      onSelectFriend(selectedUserProfile);
      setSelectedUserProfile(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* 头部 */}
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-[#667EEA]" />
            <h2 className="text-lg font-bold text-slate-900">我的好友</h2>
          </div>
          <Button
            size="sm"
            onClick={() => setShowAddFriend(true)}
            className="bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white"
          >
            <UserPlus className="w-4 h-4 mr-1" />
            添加好友
          </Button>
        </div>
      </div>

      {/* 好友列表 */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {loading ? (
            <div className="text-center py-8 text-slate-500">加载中...</div>
          ) : friends.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-4">还没有好友</p>
              <Button
                size="sm"
                onClick={() => setShowAddFriend(true)}
                className="bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white"
              >
                <UserPlus className="w-4 h-4 mr-1" />
                添加好友
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {friends.map((friend) => (
                <motion.div
                  key={friend.id}
                  whileHover={{ x: 4 }}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors group"
                >
                  <div
                    className="flex items-center space-x-3 flex-1 cursor-pointer"
                    onClick={(e) => handleViewProfile(friend, e)}
                  >
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        {friend.avatar_url && (
                          <AvatarImage src={friend.avatar_url} alt={friend.username} />
                        )}
                        <AvatarFallback className="bg-gradient-to-br from-[#667EEA] to-[#764BA2] text-white">
                          {friend.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {friend.status === 'online' && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-slate-900 truncate">{friend.username}</h4>
                      <p className="text-sm text-slate-500">
                        {friend.status === 'online' ? '在线' : friend.status === 'away' ? '离开' : '离线'}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveFriend(friend.id)}
                    disabled={removing === friend.id}
                    className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 hover:text-red-600"
                  >
                    {removing === friend.id ? (
                      <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* 添加好友对话框 */}
      {showAddFriend && (
        <AddFriend
          onClose={() => setShowAddFriend(false)}
          onFriendAdded={() => {
            loadFriends();
            setShowAddFriend(false);
          }}
        />
      )}

      {/* 用户信息弹窗 */}
      <AnimatePresence>
        {selectedUserProfile && (
          <UserProfile
            user={selectedUserProfile}
            currentUserId={currentUserId}
            onClose={() => setSelectedUserProfile(null)}
            onSendMessage={handleSendMessage}
            onRemoveFriend={() => {
              handleRemoveFriend(selectedUserProfile.id);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

