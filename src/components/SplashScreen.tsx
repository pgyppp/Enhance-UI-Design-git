import { motion } from 'motion/react';
import { MessageCircle } from 'lucide-react';

export function SplashScreen() {
  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative w-full max-w-2xl"
      >
        {/* 主卡片 */}
        <div className="relative bg-gradient-to-b from-white/95 to-slate-50/95 rounded-[30px] shadow-2xl p-12 backdrop-blur-sm">
          {/* 装饰性渐变圆圈 */}
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-48 h-48 bg-gradient-to-br from-[#667EEA] to-[#764BA2] rounded-full blur-3xl opacity-20" />
          
          {/* Logo 区域 */}
          <div className="relative flex flex-col items-center space-y-8 z-10">
            {/* Logo 圆形背景 */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
              className="relative"
            >
              {/* 主 Logo 圆 */}
              <div className="relative w-48 h-48 bg-gradient-to-br from-[#667EEA] to-[#764BA2] rounded-full flex items-center justify-center shadow-lg">
                {/* 装饰小气泡 - 左下 */}
                <motion.div
                  initial={{ scale: 0, x: 0, y: 0 }}
                  animate={{ scale: 1, x: -40, y: 40 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                  className="absolute w-9 h-9 bg-gradient-to-br from-[#764BA2] to-[#667EEA] rounded-full"
                />
                
                {/* 装饰小气泡 - 右上 */}
                <motion.div
                  initial={{ scale: 0, x: 0, y: 0 }}
                  animate={{ scale: 1, x: 50, y: -50 }}
                  transition={{ delay: 0.7, duration: 0.5 }}
                  className="absolute w-11 h-11 bg-gradient-to-br from-[#667EEA] to-[#764BA2] rounded-full"
                />

                {/* 对话框图标 */}
                <div className="relative">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9, duration: 0.5 }}
                    className="bg-white rounded-2xl p-6 shadow-lg"
                  >
                    <MessageCircle className="w-16 h-16 text-[#667EEA]" strokeWidth={2} />
                    
                    {/* 消息点点 */}
                    <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 flex space-x-2">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 1.1 + i * 0.1, duration: 0.3 }}
                          className="w-3 h-3 bg-[#667EEA] rounded-full"
                        />
                      ))}
                    </div>
                  </motion.div>
                  
                  {/* 对话框尾巴 */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9, duration: 0.5 }}
                    className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[16px] border-t-white"
                  />
                </div>
              </div>
            </motion.div>

            {/* 应用名称 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.6 }}
              className="text-center space-y-4"
            >
              <h1 className="text-slate-900" style={{ fontSize: '48px', fontWeight: '700' }}>
                聊一聊
              </h1>
              <p className="text-slate-400" style={{ fontSize: '18px' }}>
                简洁 · 优雅 · 智能通讯
              </p>
            </motion.div>

            {/* 加载进度 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 0.5 }}
              className="flex items-center space-x-3 text-[#667EEA]"
            >
              <div className="flex space-x-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0.3 }}
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.5,
                      delay: i * 0.2,
                    }}
                    className="w-2 h-2 bg-[#667EEA] rounded-full"
                  />
                ))}
              </div>
              <span className="text-sm">正在加载系统资源...</span>
            </motion.div>

            {/* 版本号 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.8, duration: 0.5 }}
              className="text-slate-300 text-xs"
            >
              Version 1.0.0
            </motion.div>
          </div>
        </div>

        {/* 外部阴影光晕 */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#667EEA]/20 to-[#764BA2]/20 rounded-[30px] blur-2xl -z-10 scale-105" />
      </motion.div>
    </div>
  );
}
