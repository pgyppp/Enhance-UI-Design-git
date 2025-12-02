import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { momentsAPI } from '../services/moments';
import { Heart, MessageCircle, Share2, MoreHorizontal, Send, Image as ImageIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { Textarea } from './ui/textarea';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface MomentCommentOut {
  id: number;
  moment_id: number;
  user_id: number;
  content: string;
  created_at: string;
  username: string;
}

interface Moment {
  id: number;
  user_id: number;
  username: string;
  avatarUrl?: string;
  content: string;
  image_url?: string;
  created_at: string;
  likes_count: number;
  comments_count: number;
  is_liked: boolean;
  comments?: MomentCommentOut[];
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) {
    return `${seconds} 秒前`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes} 分钟前`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} 小时前`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} 天前`;
  }

  const weeks = Math.floor(days / 7);
  if (weeks < 4) {
    return `${weeks} 周前`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return `${months} 月前`;
  }

  const years = Math.floor(days / 365);
  return `${years} 年前`;
}

export function Moments() {
  const { currentUser } = useAuth();
  const [moments, setMoments] = useState<Moment[]>([]);
  const [newPost, setNewPost] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [showNewPost, setShowNewPost] = useState(false);
  const [commentsVisibility, setCommentsVisibility] = useState<{ [key: number]: boolean }>({});
  const [newCommentText, setNewCommentText] = useState<{ [key: number]: string }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const toggleComments = async (momentId: number) => {
    setCommentsVisibility(prev => ({
      ...prev,
      [momentId]: !prev[momentId]
    }));

    if (!commentsVisibility[momentId]) {
      try {
        const fetchedComments = await momentsAPI.getMomentComments(momentId);
        setMoments(prevMoments => prevMoments.map(moment =>
          moment.id === momentId ? { ...moment, comments: fetchedComments } : moment
        ));
      } catch (err) {
        console.error('Failed to fetch comments:', err);
        setError('Failed to load comments.');
      }
    }
  };

  const handleComment = async (momentId: number) => {
    const content = newCommentText[momentId];
    if (!content || !currentUser) return;

    try {
      const newComment = await momentsAPI.commentMoment(momentId, { content });
      setMoments(prevMoments => prevMoments.map(moment =>
        moment.id === momentId
          ? { ...moment, comments: [...(moment.comments || []), newComment], comments_count: moment.comments_count + 1 }
          : moment
      ));
      setNewCommentText(prev => ({ ...prev, [momentId]: '' }));
    } catch (error) {
      console.error('Failed to post comment:', error);
      setError('Failed to post comment.');
    }
  };

  const loadMoments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await momentsAPI.getMoments();
      setMoments(data);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch moments:', err);
      setError('Failed to fetch moments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMoments();
  }, [loadMoments]);

  const handleLike = async (id: number) => {
    if (!currentUser) return;

    try {
      const momentToUpdate = moments.find((moment) => moment.id === id);
      if (!momentToUpdate) return;

      if (momentToUpdate.is_liked) {
        await momentsAPI.unlikeMoment(id);
        setMoments(
          moments.map((moment) =>
            moment.id === id
              ? { ...moment, is_liked: false, likes_count: moment.likes_count - 1 }
              : moment
          )
        );
      } else {
        await momentsAPI.likeMoment(id);
        setMoments(
          moments.map((moment) =>
            moment.id === id
              ? { ...moment, is_liked: true, likes_count: moment.likes_count + 1 }
              : moment
          )
        );
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
      setError('Failed to like/unlike moment.');
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedImage(event.target.files[0]);
    }
  };

  // 🔧 核心修复：优化发布逻辑
  const handlePost = async () => {
    console.log('🚀 发布按钮被点击'); // 调试日志
    console.log('📝 文本内容:', newPost);
    console.log('🖼️ 图片:', selectedImage);
    console.log('👤 当前用户:', currentUser);
    console.log('⏳ 发布中状态:', posting);

    // 验证条件
    const hasContent = newPost.trim().length > 0;
    const hasImage = selectedImage !== null;
    
    if (!hasContent && !hasImage) {
      console.warn('⚠️ 没有内容或图片');
      setSubmitError('请输入内容或选择图片');
      setTimeout(() => setSubmitError(null), 3000);
      return;
    }

    if (!currentUser) {
      console.warn('⚠️ 用户未登录');
      setSubmitError('请先登录');
      return;
    }

    if (posting) {
      console.warn('⚠️ 正在发布中，请勿重复点击');
      return;
    }

    setPosting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      console.log('📤 开始发送请求...');
      const createdMoment = await momentsAPI.createMoment(newPost.trim(), selectedImage || undefined);
      console.log('✅ 发布成功:', createdMoment);

      setMoments(prev => [createdMoment, ...prev]);
      setNewPost('');
      setSelectedImage(null);
      setShowNewPost(false);
      setSubmitSuccess('发布成功！');
      
      setTimeout(() => setSubmitSuccess(null), 2000);
      
      // 重新加载动态列表
      await loadMoments();
    } catch (error: any) {
      console.error('❌ 发布失败:', error);
      const message = error?.response?.data?.detail || error?.message || '发布失败，请稍后再试';
      setSubmitError(message);
      
      // 3秒后自动清除错误提示
      setTimeout(() => setSubmitError(null), 3000);
    } finally {
      setPosting(false);
      console.log('🏁 发布流程结束');
    }
  };

  // 🔧 新增：检查按钮是否应该被禁用
  const isPostButtonDisabled = posting || (!newPost.trim() && !selectedImage);

  return (
    <div className="flex h-full bg-slate-50">
      {/* 主内容区 */}
      <div className="flex-1 flex flex-col">
        {/* 顶部横幅 */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="relative h-64 bg-gradient-to-br from-[#667EEA] to-[#764BA2] overflow-hidden"
        >
          <div className="absolute inset-0 bg-black/10" />
          <div className="absolute bottom-6 left-6 flex items-end space-x-4">
            <Avatar className="w-24 h-24 ring-4 ring-white/50 overflow-hidden">
              {currentUser?.avatar_url && (
                <AvatarImage src={currentUser.avatar_url} alt={currentUser.username} className="object-cover" />
              )}
              <AvatarFallback className="bg-white/20 backdrop-blur-sm text-white text-2xl">
                {currentUser?.username?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="mb-2">
              <h2 className="text-white text-2xl mb-1" style={{ fontWeight: '700' }}>
                {currentUser?.username}
              </h2>
              <p className="text-white/80">分享生活，记录精彩</p>
            </div>
          </div>
        </motion.div>

        {/* 发布按钮 */}
        <div className="bg-white border-b border-slate-200 p-4">
          {!showNewPost ? (
            <Button
              onClick={() => setShowNewPost(true)}
              className="w-full h-12 bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white shadow-lg shadow-purple-500/20"
            >
              <ImageIcon className="w-5 h-5 mr-2" />
              发布新动态
            </Button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <Textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="分享你的想法..."
                className="min-h-24 resize-none border-slate-200 focus:border-[#667EEA]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="hover:bg-purple-50"
                    onClick={() => document.getElementById('imageUpload')?.click()}
                  >
                    <input
                      id="imageUpload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageChange}
                    />
                    <ImageIcon className="w-4 h-4 mr-2" />
                    {selectedImage ? selectedImage.name : '图片'}
                  </Button>
                </div>

                <div className="flex flex-col items-end space-y-1">
                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={posting}
                      onClick={() => {
                        setShowNewPost(false);
                        setNewPost('');
                        setSelectedImage(null);
                        setSubmitError(null);
                        setSubmitSuccess(null);
                      }}
                    >
                      取消
                    </Button>
                    {/* 🔧 修复：确保按钮可点击 */}
                    <Button
                      type="button"
                      size="sm"
                      onClick={handlePost}
                      disabled={isPostButtonDisabled}
                      className={`bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white ${
                        isPostButtonDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      {posting ? '发布中...' : '发布'}
                    </Button>
                  </div>
                  {/* 🔧 改进：更明显的错误提示 */}
                  {submitError && (
                    <motion.span 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-500 font-medium"
                    >
                      {submitError}
                    </motion.span>
                  )}
                  {!submitError && submitSuccess && (
                    <motion.span 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-green-600 font-medium"
                    >
                      {submitSuccess}
                    </motion.span>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* 动态列表 */}
        <ScrollArea className="flex-1 min-h-0 h-full overflow-y-auto">
          <div className="max-w-2xl mx-auto p-4 space-y-4">
            {loading && (
              <div className="text-center py-8 text-slate-500">
                加载中...
              </div>
            )}
            
            {!loading && moments && moments.length > 0 ? (
              moments.map((moment, index) => (
                <motion.div
                  key={moment.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* 作者信息 */}
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-gradient-to-br from-slate-200 to-slate-300 text-slate-700">
                          {moment.username.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="text-slate-900" style={{ fontWeight: '600' }}>
                          {moment.username}
                        </h4>
                        <p className="text-sm text-slate-500">{formatTimeAgo(moment.created_at)}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="hover:bg-purple-50">
                      <MoreHorizontal className="w-5 h-5 text-slate-400" />
                    </Button>
                  </div>

                  {/* 内容 */}
                  <div className="px-4 pb-3">
                    <p className="text-slate-700 leading-relaxed">{moment.content}</p>
                  </div>

                  {/* 图片 */}
                  {moment.image_url && (
                    <div className="px-4 pb-3 grid gap-2 grid-cols-1">
                      <div className="relative overflow-hidden rounded-xl aspect-video">
                        <ImageWithFallback
                          src={moment.image_url}
                          alt="Moment image"
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    </div>
                  )}

                  {/* 互动栏 */}
                  <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={() => handleLike(moment.id)}
                        className={`flex items-center space-x-2 transition-colors ${
                          moment.is_liked ? 'text-red-500' : 'text-slate-500 hover:text-red-500'
                        }`}
                      >
                        <Heart
                          className={`w-5 h-5 ${moment.is_liked ? 'fill-current' : ''}`}
                          strokeWidth={2}
                        />
                        <span className="text-sm">{moment.likes_count}</span>
                      </button>
                      <button
                        onClick={() => toggleComments(moment.id)}
                        className="flex items-center space-x-2 text-slate-500 hover:text-[#667EEA] transition-colors"
                      >
                        <MessageCircle className="w-5 h-5" strokeWidth={2} />
                        <span className="text-sm">{moment.comments_count}</span>
                      </button>
                    </div>
                    <button className="flex items-center space-x-2 text-slate-500 hover:text-[#667EEA] transition-colors">
                      <Share2 className="w-5 h-5" strokeWidth={2} />
                      <span className="text-sm">分享</span>
                    </button>
                  </div>

                  {commentsVisibility[moment.id] && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="space-y-3">
                        {moment.comments && moment.comments.map(comment => (
                          <div key={comment.id} className="flex items-start space-x-3">
                            <Avatar className="w-8 h-8">
                              <AvatarFallback className="bg-slate-200 text-slate-700 text-xs">
                                {comment.username.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <p className="text-sm">
                                <span className="font-semibold text-slate-800">{comment.username}</span>
                                <span className="text-slate-700">: {comment.content}</span>
                              </p>
                              <p className="text-xs text-slate-500">{formatTimeAgo(comment.created_at)}</p>
                            </div>
                          </div>
                        ))}

                        <div className="flex items-center space-x-2 pt-2">
                          <Textarea
                            value={newCommentText[moment.id] || ''}
                            onChange={(e) => setNewCommentText(prev => ({ ...prev, [moment.id]: e.target.value }))}
                            placeholder="写下你的评论..."
                            rows={1}
                            className="flex-1 resize-none border-slate-200 focus:border-[#667EEA]"
                          />
                          <Button
                            size="sm"
                            onClick={() => handleComment(moment.id)}
                            disabled={!newCommentText[moment.id]?.trim()}
                            className="bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              ))
            ) : !loading && moments.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                暂无动态，快来发布第一条吧！
              </div>
            ) : null}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
