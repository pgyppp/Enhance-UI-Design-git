import { useEffect } from 'react';
import { motion, useDragControls } from 'motion/react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  X,
  MessageCircle,
  UserMinus,
} from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Separator } from './ui/separator';
import { Friend } from '../services/api';

interface UserProfileProps {
  user: Friend;
  onClose: () => void;
  onSendMessage?: () => void;
  onRemoveFriend?: () => void;
  currentUserId: number;
}

export function UserProfile({ 
  user, 
  onClose, 
  onSendMessage, 
  onRemoveFriend, 
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  currentUserId 
}: UserProfileProps) {
  
  // 用于控制拖拽的手柄
  const dragControls = useDragControls();

  // 监听 ESC 键关闭弹窗
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6">
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.2 }}
          // 启用拖拽功能
          drag
          dragListener={false} // 关闭默认的全卡片拖拽监听，改用 dragControls
          dragControls={dragControls} // 绑定控制器
          dragElastic={0.1} // 拖拽边界弹性
          dragMomentum={false} // 关闭惯性，停止即停
          className="w-full max-w-[320px] transform rounded-xl bg-white text-left align-middle shadow-2xl relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 头部 - 作为拖拽手柄区域 */}
          {/* 添加 cursor-move 和 touch-none 优化体验 */}
          <div 
            className="relative h-20 bg-gradient-to-r from-[#667EEA] to-[#764BA2] cursor-move touch-none rounded-t-xl"
            onPointerDown={(e) => dragControls.start(e)}
          >
            <button
              onClick={onClose}
              // 阻止事件冒泡，防止点击关闭按钮时触发拖拽
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2 right-2 w-6 h-6 bg-black/20 hover:bg-black/30 text-white rounded-full flex items-center justify-center transition-colors z-10 focus:outline-none cursor-pointer"
              aria-label="关闭"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 内容区域 */}
          <div className="px-4 pb-5">
            {/* 用户头像和基本信息 */}
            <div className="relative -mt-9 mb-4">
              <div className="flex flex-col items-center gap-3">
                <div className="relative flex-shrink-0 pointer-events-none"> {/* 头像不可点击，避免误触 */}
                  <Avatar className="w-18 h-18 ring-3 ring-white shadow-md bg-white overflow-hidden">
                    {user.avatar_url && (
                      <AvatarImage src={user.avatar_url} alt={user.username} className="object-cover" />
                    )}
                    <AvatarFallback className="bg-gradient-to-br from-[#667EEA] to-[#764BA2] text-white text-xl">
                      {user.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {user.status === 'online' && (
                    <div className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-500 border-[2px] border-white rounded-full" title="在线" />
                  )}
                </div>
                
                {/* 用户名区域 */}
                <div className="text-center space-y-1">
                  <div className="flex items-center justify-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 break-words tracking-tight">
                      {user.username}
                    </h2>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      ID: {user.id}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      user.status === 'online' ? 'bg-green-500' : 'bg-slate-400'
                    }`} />
                    <span className="text-xs text-slate-600 font-medium">
                      {user.status === 'online' ? '在线' : user.status === 'away' ? '离开' : '离线'}
                    </span>
                  </div>
                </div>

                {/* 按钮 - 居中显示 */}
                <div className="flex w-full gap-2 justify-center px-4">
                  {onSendMessage && (
                    <Button
                      onClick={onSendMessage}
                      size="sm"
                      className="bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white flex-1 h-8 px-3 text-xs shadow-sm"
                    >
                      <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
                      发消息
                    </Button>
                  )}
                  {onRemoveFriend && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onRemoveFriend}
                      className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 flex-1 h-8 px-3 text-xs"
                    >
                      <UserMinus className="w-3.5 h-3.5 mr-1.5" />
                      删除
                    </Button>
                  )}
                </div>
              </div>

              {/* 个人简介 */}
              <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-center">
                <p className="text-slate-600 leading-relaxed italic text-xs">
                  “这个人很懒,什么都没有留下 ~”
                </p>
              </div>
            </div>

            <Separator className="my-4" />

            {/* 用户统计 */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <StatCard 
                value={Math.floor(Math.random() * 200) + 50} 
                label="好友" 
                bgClass="bg-blue-50 text-blue-700"
              />
              <StatCard 
                value={Math.floor(Math.random() * 300) + 100} 
                label="动态" 
                bgClass="bg-purple-50 text-purple-700"
              />
              <StatCard 
                value={(Math.random() * 2 + 0.5).toFixed(1) + 'K'} 
                label="获赞" 
                bgClass="bg-orange-50 text-orange-700"
              />
            </div>

            <Separator className="my-4" />

            {/* 详细信息 */}
            <div className="space-y-1">
              <h3 className="text-[10px] font-bold text-slate-900 mb-2 flex items-center uppercase tracking-wider opacity-60 pl-1">
                <User className="w-3 h-3 mr-1.5" />
                详细信息
              </h3>
              
              {user.email && (
                <InfoItem 
                  icon={Mail} 
                  label="邮箱" 
                  value={user.email} 
                />
              )}
              
              <InfoItem 
                icon={Phone} 
                label="手机" 
                value="138 **** 8888" 
              />
              
              <InfoItem 
                icon={MapPin} 
                label="地区" 
                value="中国 • 上海" 
              />
              
              <InfoItem 
                icon={Calendar} 
                label="加入" 
                value={user.created_at ? new Date(user.created_at).toLocaleDateString('zh-CN', { 
                  year: '2-digit', 
                  month: 'numeric',
                  day: 'numeric'
                }) : '24/1/1'} 
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// 统计卡片组件
function StatCard({ value, label, bgClass }: { value: string | number, label: string, bgClass: string }) {
  return (
    <div className={`text-center p-2 rounded-lg transition-transform active:scale-95 ${bgClass}`}>
      <div className="text-base font-bold">
        {value}
      </div>
      <div className="text-[10px] opacity-80 mt-0.5 font-medium">{label}</div>
    </div>
  );
}

// 信息项组件 - 更加紧凑
function InfoItem({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-slate-50 transition-colors group cursor-default border border-transparent hover:border-slate-100">
      <div className="w-7 h-7 bg-slate-100 group-hover:bg-white group-hover:shadow-sm rounded-lg flex items-center justify-center flex-shrink-0 transition-all text-slate-500 group-hover:text-[#667EEA]">
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 min-w-0 text-left">
        <div className="flex items-baseline justify-between">
          <div className="text-[10px] text-slate-400 mr-2">{label}</div>
          <div className="font-medium text-slate-700 break-words text-xs sm:text-sm">{value}</div>
        </div>
      </div>
    </div>
  );
}