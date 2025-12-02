import { useState, useRef, useEffect, ChangeEvent } from 'react';
import { motion } from 'motion/react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Edit,
  Settings,
  Bell,
  Shield,
  Moon,
  Globe,
  LogOut,
  ChevronRight,
  Camera,
  Palette,
} from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';
import { ThemeSelector } from './ThemeSelector';
import { useTheme } from '../contexts/ThemeContext';
import { uploadAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface UserInfo {
  username: string;
  userId: string;
  id: number;
  avatarUrl?: string;
}

interface ProfileCenterProps {
  userInfo: UserInfo;
  onLogout: () => void;
  onUserInfoChange?: (userInfo: UserInfo) => void;
}

export function ProfileCenter({ userInfo, onLogout, onUserInfoChange }: ProfileCenterProps) {
  const { theme, toggleMode } = useTheme();
  const { refreshCurrentUser } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(userInfo.avatarUrl);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvatarUrl(userInfo.avatarUrl);
  }, [userInfo.avatarUrl]);

  const handleAvatarButtonClick = () => {
    if (!avatarUploading) {
      fileInputRef.current?.click();
    }
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setAvatarUploading(true);
    setAvatarMessage(null);

    try {
      const uploadResult = await uploadAPI.uploadImage(file);
      const updatedUser = await authAPI.updateProfile({ avatar_url: uploadResult.url });
      await refreshCurrentUser();
      const nextAvatar = updatedUser.avatar_url || uploadResult.url;
      setAvatarUrl(nextAvatar);
      onUserInfoChange?.({
        ...userInfo,
        username: updatedUser.username,
        avatarUrl: nextAvatar,
      });
      setAvatarMessage({ type: 'success', text: '头像已更新' });
      setTimeout(() => setAvatarMessage(null), 2500);
    } catch (error: any) {
      setAvatarMessage({ type: 'error', text: error?.message || '头像更新失败，请稍后再试' });
    } finally {
      setAvatarUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="flex h-full transition-colors duration-300" style={{ backgroundColor: 'var(--color-background)' }}>
      <ScrollArea className="flex-1">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />
        <div className="max-w-4xl mx-auto p-6 space-y-6">
          {/* 个人信息卡片 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl shadow-sm overflow-hidden transition-colors duration-300"
            style={{ 
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)'
            }}
          >
            {/* 背景横幅 */}
            <div className="relative h-32" style={{ 
              background: `linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))`
            }}>
              <div className="absolute inset-0 bg-black/10" />
            </div>

            {/* 用户信息 */}
            <div className="relative px-6 pb-6">
              <div className="flex items-end justify-between -mt-16 mb-4">
                <div className="relative">
                  <Avatar className="w-32 h-32 ring-4 shadow-lg overflow-hidden" style={{ 
                    ringColor: 'var(--color-surface)'
                  }}>
                    {avatarUrl && (
                      <AvatarImage src={avatarUrl} alt={`${userInfo.username} avatar`} className="object-cover" />
                    )}
                    <AvatarFallback className="text-white text-4xl" style={{
                      background: `linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))`
                    }}>
                      {userInfo.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {avatarUploading && (
                    <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
                      <div className="w-8 h-8 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleAvatarButtonClick}
                    disabled={avatarUploading}
                    className="absolute bottom-2 right-2 w-10 h-10 rounded-full shadow-lg flex items-center justify-center transition-colors disabled:opacity-60"
                    style={{ 
                      backgroundColor: 'var(--color-surface)',
                      color: 'var(--color-text-secondary)'
                    }}
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  {avatarMessage && (
                    <p
                      className={`text-xs mt-2 ${
                        avatarMessage.type === 'success' ? 'text-green-600' : 'text-red-500'
                      }`}
                    >
                      {avatarMessage.text}
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  className="transition-colors hover:opacity-80"
                  style={{
                    borderColor: 'var(--color-border)',
                    backgroundColor: 'var(--color-surface)',
                    color: 'var(--color-text)'
                  }}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  编辑资料
                </Button>
              </div>

              <div className="space-y-3">
                <div>
                  <h2 className="text-2xl mb-1" style={{ fontWeight: '700', color: 'var(--color-text)' }}>
                    {userInfo.username}
                  </h2>
                  <p style={{ color: 'var(--color-text-secondary)' }}>用户ID: {userInfo.userId}</p>
                </div>

                <p className="leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                  热爱生活，享受科技带来的便利 ✨
                </p>

                {/* 用户统计 */}
                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div className="text-center">
                    <div className="text-2xl" style={{ fontWeight: '700', color: 'var(--color-text)' }}>
                      128
                    </div>
                    <div className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>好友</div>
                  </div>
                  <div className="text-center" style={{ 
                    borderLeft: '1px solid var(--color-border)',
                    borderRight: '1px solid var(--color-border)'
                  }}>
                    <div className="text-2xl" style={{ fontWeight: '700', color: 'var(--color-text)' }}>
                      256
                    </div>
                    <div className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>动态</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl" style={{ fontWeight: '700', color: 'var(--color-text)' }}>
                      1.2K
                    </div>
                    <div className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>获赞</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 个人详情 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl shadow-sm p-6 transition-colors duration-300"
            style={{ 
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)'
            }}
          >
            <h3 className="mb-4" style={{ fontWeight: '600', fontSize: '18px', color: 'var(--color-text)' }}>
              个人详情
            </h3>
            <div className="space-y-4">
              <InfoItem icon={Mail} label="邮箱" value="user@example.com" />
              <InfoItem icon={Phone} label="手机" value="+86 138 0000 0000" />
              <InfoItem icon={MapPin} label="地区" value="中国 · 北京" />
              <InfoItem icon={Calendar} label="注册时间" value="2024年1月" />
            </div>
          </motion.div>

          {/* 主题设置 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-2xl shadow-sm p-6 transition-colors duration-300"
            style={{ 
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 style={{ fontWeight: '600', fontSize: '18px', color: 'var(--color-text)' }}>
                主题外观
              </h3>
              <button
                onClick={() => setShowThemeSelector(!showThemeSelector)}
                className="text-sm transition-colors"
                style={{ 
                  color: 'var(--color-primary)',
                  fontWeight: '500'
                }}
              >
                {showThemeSelector ? '收起' : '展开'}
              </button>
            </div>
            {showThemeSelector && <ThemeSelector />}
          </motion.div>

          {/* 设置选项 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl shadow-sm p-6 transition-colors duration-300"
            style={{ 
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)'
            }}
          >
            <h3 className="mb-4" style={{ fontWeight: '600', fontSize: '18px', color: 'var(--color-text)' }}>
              设置与偏好
            </h3>
            <div className="space-y-1">
              <SettingItem
                icon={Bell}
                label="消息通知"
                action={
                  <Switch checked={notifications} onCheckedChange={setNotifications} />
                }
              />
              <SettingItem
                icon={Moon}
                label="深色模式"
                action={<Switch checked={theme.mode === 'dark'} onCheckedChange={toggleMode} />}
              />
              <Separator className="my-2" style={{ backgroundColor: 'var(--color-border)' }} />
              <SettingItem icon={Settings} label="账户设置" showChevron />
              <SettingItem icon={Shield} label="隐私与安全" showChevron />
              <SettingItem icon={Globe} label="语言设置" value="简体中文" showChevron />
            </div>
          </motion.div>

          {/* 其他选项 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="rounded-2xl shadow-sm p-6 transition-colors duration-300"
            style={{ 
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)'
            }}
          >
            <div className="space-y-1">
              <SettingItem icon={Settings} label="帮助中心" showChevron />
              <SettingItem icon={Settings} label="关于我们" showChevron />
              <Separator className="my-2" style={{ backgroundColor: 'var(--color-border)' }} />
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-red-50 transition-colors group"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center group-hover:bg-red-100 transition-colors">
                    <LogOut className="w-5 h-5 text-red-600" />
                  </div>
                  <span className="text-red-600" style={{ fontWeight: '500' }}>
                    退出登录
                  </span>
                </div>
              </button>
            </div>
          </motion.div>

          {/* 版本信息 */}
          <div className="text-center text-sm pb-6" style={{ color: 'var(--color-text-secondary)' }}>
            智能聊天 v1.0.0
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

// 信息项组件
function InfoItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center space-x-3 p-3 rounded-xl transition-colors" style={{
      backgroundColor: 'transparent'
    }}
    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'}
    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
    >
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
        background: `linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))`,
        opacity: 0.1
      }}>
        <Icon className="w-5 h-5" style={{ color: 'var(--color-primary)', opacity: 10 }} />
      </div>
      <div className="flex-1">
        <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{label}</div>
        <div style={{ fontWeight: '500', color: 'var(--color-text)' }}>
          {value}
        </div>
      </div>
    </div>
  );
}

// 设置项组件
function SettingItem({
  icon: Icon,
  label,
  value,
  action,
  showChevron,
}: {
  icon: any;
  label: string;
  value?: string;
  action?: React.ReactNode;
  showChevron?: boolean;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl transition-colors cursor-pointer"
      style={{ backgroundColor: 'transparent' }}
      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-surface-hover)'}
      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
    >
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
          background: `linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))`,
          opacity: 0.1
        }}>
          <Icon className="w-5 h-5" style={{ color: 'var(--color-primary)', opacity: 10 }} />
        </div>
        <span style={{ fontWeight: '500', color: 'var(--color-text)' }}>
          {label}
        </span>
      </div>
      <div className="flex items-center space-x-2">
        {value && <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{value}</span>}
        {action}
        {showChevron && <ChevronRight className="w-5 h-5" style={{ color: 'var(--color-text-secondary)' }} />}
      </div>
    </div>
  );
}