import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, User, Lock, LogIn, UserPlus, CheckCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface LoginWindowProps {
  onLoginSuccess: (userInfo: { username: string; userId: string; id: number; avatarUrl?: string }) => void;
}

export function LoginWindow({ onLoginSuccess }: LoginWindowProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const { refreshCurrentUser } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        // 登录
        const response = await authAPI.login({ username, password });
        await refreshCurrentUser();
        setShowSuccess(true);
        // 显示成功提示后跳转
        setTimeout(() => {
          onLoginSuccess({
            username: response.user.username,
            userId: String(response.user.id),
            id: response.user.id,
            avatarUrl: response.user.avatar_url || undefined,
          });
        }, 1500);
      } else {
        // 注册
        const user = await authAPI.register({ username, password, email: email || undefined });
        // 注册后自动登录
        const loginResponse = await authAPI.login({ username, password });
        await refreshCurrentUser();
        setShowSuccess(true);
        // 显示成功提示后跳转
        setTimeout(() => {
          onLoginSuccess({
            username: loginResponse.user.username,
            userId: loginResponse.user.username,
            id: loginResponse.user.id,
            avatarUrl: loginResponse.user.avatar_url || undefined,
          });
        }, 1500);
      }
    } catch (err: any) {
      setError(err.message || '操作失败，请重试');
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      {/* 成功提示弹窗 */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <CheckCircle className="w-12 h-12 text-white" strokeWidth={2.5} />
              </motion.div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">
                {isLogin ? '登录成功！' : '注册成功！'}
              </h3>
              <p className="text-slate-600 mb-4">
                {isLogin ? '欢迎回来' : '账户创建成功，正在跳转...'}
              </p>
              <div className="flex justify-center">
                <div className="w-8 h-8 border-4 border-[#667EEA] border-t-transparent rounded-full animate-spin" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        {/* 登录卡片 */}
        <div className="relative bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden">
          {/* 顶部渐变装饰 */}
          <div className="h-2 bg-gradient-to-r from-[#667EEA] to-[#764BA2]" />

          <div className="p-8 sm:p-10">
            {/* Logo 和标题 */}
            <div className="flex flex-col items-center mb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="w-20 h-20 bg-gradient-to-br from-[#667EEA] to-[#764BA2] rounded-2xl flex items-center justify-center mb-4 shadow-lg"
              >
                <MessageCircle className="w-10 h-10 text-white" strokeWidth={2.5} />
              </motion.div>
              
              <motion.h2
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-slate-900 text-center"
                style={{ fontSize: '28px', fontWeight: '700' }}
              >
                {isLogin ? '欢迎回来' : '创建账户'}
              </motion.h2>
              
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-slate-500 text-center mt-2"
              >
                {isLogin ? '登录到您的账户继续' : '注册新账户开始使用'}
              </motion.p>
            </div>

            {/* 错误提示 */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                {error}
              </div>
            )}

            {/* 表单 */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-slate-700">
                  用户名
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    id="username"
                    type="text"
                    placeholder="请输入用户名"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-11 h-12 border-slate-200 focus:border-[#667EEA] focus:ring-[#667EEA]/20"
                    required
                  />
                </div>
              </div>

              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-700">
                    邮箱（可选）
                  </Label>
                  <div className="relative">
                    <Input
                      id="email"
                      type="email"
                      placeholder="请输入邮箱"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 border-slate-200 focus:border-[#667EEA] focus:ring-[#667EEA]/20"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700">
                  密码
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="请输入密码"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-11 h-12 border-slate-200 focus:border-[#667EEA] focus:ring-[#667EEA]/20"
                    required
                  />
                </div>
              </div>

              {isLogin && (
                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-slate-300 text-[#667EEA] focus:ring-[#667EEA]/20"
                    />
                    <span className="text-slate-600">记住我</span>
                  </label>
                  <a href="#" className="text-[#667EEA] hover:text-[#764BA2] transition-colors">
                    忘记密码?
                  </a>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white shadow-lg shadow-purple-500/30 transition-all duration-300"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>处理中...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    {isLogin ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                    <span>{isLogin ? '登录' : '注册'}</span>
                  </div>
                )}
              </Button>
            </form>

            {/* 切换登录/注册 */}
            <div className="mt-6 text-center">
              <p className="text-slate-600">
                {isLogin ? '还没有账户?' : '已有账户?'}{' '}
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-[#667EEA] hover:text-[#764BA2] transition-colors"
                  style={{ fontWeight: '600' }}
                >
                  {isLogin ? '立即注册' : '立即登录'}
                </button>
              </p>
            </div>

            {/* 分割线 */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-slate-500">或使用第三方登录</span>
              </div>
            </div>

            {/* 第三方登录按钮 */}
            <div className="grid grid-cols-3 gap-3">
              {['微信', 'QQ', '微博'].map((platform) => (
                <button
                  key={platform}
                  type="button"
                  className="h-11 border border-slate-200 rounded-xl hover:border-[#667EEA] hover:bg-purple-50/50 transition-all duration-200 text-slate-600 hover:text-[#667EEA]"
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 外部光晕 */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#667EEA]/10 to-[#764BA2]/10 rounded-3xl blur-2xl -z-10 scale-105" />
      </motion.div>
    </div>
  );
}
