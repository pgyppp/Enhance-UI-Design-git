import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, X, Check, Search } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Avatar, AvatarFallback } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { friendsAPI, Friend } from '../services/api';
import { roomsAPI } from '../services/api';

interface CreateGroupProps {
  onClose: () => void;
  onGroupCreated?: () => void;
}

export function CreateGroup({ onClose, onGroupCreated }: CreateGroupProps) {
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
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
    loadFriends();
  }, []);

  const filteredFriends = friends.filter(friend =>
    friend.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleFriend = (friendId: number) => {
    setSelectedFriends(prev =>
      prev.includes(friendId)
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      alert('请输入群聊名称');
      return;
    }

    if (selectedFriends.length === 0) {
      alert('请至少选择一个好友');
      return;
    }

    try {
      setCreating(true);
      // 创建群聊
      const room = await roomsAPI.createRoom({
        name: groupName,
        description: groupDescription || undefined,
        is_group: true,
        member_ids: selectedFriends,
      });

      if (onGroupCreated) {
        onGroupCreated();
      }
      onClose();
    } catch (error: any) {
      alert(error.message || '创建群聊失败');
    } finally {
      setCreating(false);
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
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
      >
        {/* 头部 */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="w-6 h-6 text-[#667EEA]" />
              <h2 className="text-xl font-bold text-slate-900">创建群聊</h2>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-slate-100">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-6">
            {/* 群聊信息 */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="groupName" className="text-slate-700 mb-2 block">
                  群聊名称 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="groupName"
                  placeholder="请输入群聊名称"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="h-12"
                />
              </div>
              <div>
                <Label htmlFor="groupDescription" className="text-slate-700 mb-2 block">
                  群聊描述（可选）
                </Label>
                <Input
                  id="groupDescription"
                  placeholder="请输入群聊描述"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  className="h-12"
                />
              </div>
            </div>

            {/* 选择好友 */}
            <div>
              <Label className="text-slate-700 mb-2 block">选择好友 <span className="text-red-500">*</span></Label>
              
              {/* 搜索框 */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="搜索好友..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* 好友列表 */}
              {loading ? (
                <div className="text-center py-8 text-slate-500">加载中...</div>
              ) : filteredFriends.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  {searchQuery ? '未找到好友' : '暂无好友，请先添加好友'}
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {filteredFriends.map((friend) => {
                    const isSelected = selectedFriends.includes(friend.id);
                    return (
                      <motion.div
                        key={friend.id}
                        whileHover={{ x: 4 }}
                        onClick={() => toggleFriend(friend.id)}
                        className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#667EEA]/10 to-[#764BA2]/10 border-2 border-[#667EEA]'
                            : 'hover:bg-slate-50 border-2 border-transparent'
                        }`}
                      >
                        <div className="flex items-center space-x-3 flex-1">
                          <Avatar className="w-10 h-10">
                            <AvatarFallback className="bg-gradient-to-br from-[#667EEA] to-[#764BA2] text-white">
                              {friend.username.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-slate-900 truncate">{friend.username}</h4>
                            {friend.email && (
                              <p className="text-sm text-slate-500 truncate">{friend.email}</p>
                            )}
                          </div>
                        </div>
                        {isSelected && (
                          <div className="w-6 h-6 bg-gradient-to-r from-[#667EEA] to-[#764BA2] rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {selectedFriends.length > 0 && (
                <div className="mt-4 text-sm text-slate-600">
                  已选择 {selectedFriends.length} 位好友
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* 底部按钮 */}
        <div className="p-6 border-t border-slate-200 flex justify-end space-x-3">
          <Button variant="outline" onClick={onClose} disabled={creating}>
            取消
          </Button>
          <Button
            onClick={handleCreateGroup}
            disabled={creating || !groupName.trim() || selectedFriends.length === 0}
            className="bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white"
          >
            {creating ? '创建中...' : '创建群聊'}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

