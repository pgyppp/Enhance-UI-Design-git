import { useState } from 'react';
import { motion } from 'motion/react';
import { Search, UserPlus, X, Check } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Avatar, AvatarFallback } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { friendsAPI, UserSearchResult } from '../services/api';

interface AddFriendProps {
  onClose: () => void;
  onFriendAdded?: () => void;
}

export function AddFriend({ onClose, onFriendAdded }: AddFriendProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);

  const handleSearch = async () => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      setSearching(true);
      const results = await friendsAPI.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleAddFriend = async (userId: number) => {
    try {
      setAdding(userId);
      await friendsAPI.addFriend(userId);
      if (onFriendAdded) {
        onFriendAdded();
      }
      // 更新搜索结果
      setSearchResults(prev => prev.map(u => 
        u.id === userId ? { ...u, is_friend: true, friendship_status: 'accepted' } : u
      ));
    } catch (error: any) {
      alert(error.message || '添加好友失败');
    } finally {
      setAdding(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
      >
        {/* 头部 */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">添加好友</h2>
            <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-slate-100">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* 搜索框 */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex space-x-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="搜索用户名或邮箱..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
            <Button onClick={handleSearch} disabled={searching || !searchQuery.trim()}>
              {searching ? '搜索中...' : '搜索'}
            </Button>
          </div>
        </div>

        {/* 搜索结果 */}
        <ScrollArea className="max-h-96">
          <div className="p-4">
            {searchResults.length === 0 && searchQuery && !searching ? (
              <div className="text-center py-8 text-slate-500">未找到用户</div>
            ) : searchResults.length === 0 ? (
              <div className="text-center py-8 text-slate-500">输入用户名或邮箱搜索</div>
            ) : (
              <div className="space-y-2">
                {searchResults.map((user) => (
                  <motion.div
                    key={user.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center space-x-3 flex-1">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback className="bg-gradient-to-br from-[#667EEA] to-[#764BA2] text-white">
                          {user.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-slate-900 truncate">{user.username}</h4>
                        {user.email && (
                          <p className="text-sm text-slate-500 truncate">{user.email}</p>
                        )}
                      </div>
                    </div>
                    {user.is_friend ? (
                      <div className="flex items-center space-x-2 text-green-600">
                        <Check className="w-5 h-5" />
                        <span className="text-sm">已添加</span>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleAddFriend(user.id)}
                        disabled={adding === user.id}
                        className="bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white"
                      >
                        {adding === user.id ? (
                          '添加中...'
                        ) : (
                          <>
                            <UserPlus className="w-4 h-4 mr-1" />
                            添加
                          </>
                        )}
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </motion.div>
    </motion.div>
  );
}

