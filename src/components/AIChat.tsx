import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Sparkles,
  Lightbulb,
  Code,
  FileText,
  Image as ImageIcon,
  Music,
  Zap,
  RefreshCw,
  Copy,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Avatar, AvatarFallback } from './ui/avatar';
import { aiAPI } from '../services/api';

interface UserInfo {
  username: string;
  userId: string;
  id: number;
  avatarUrl?: string;
}

interface AIChatProps {
  userInfo: UserInfo;
}

interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  time: string;
  isTyping?: boolean;
}

const quickPrompts = [
  { icon: Lightbulb, text: '给我一些创意想法', color: 'from-amber-500 to-orange-500' },
  { icon: Code, text: '帮我写一段代码', color: 'from-blue-500 to-cyan-500' },
  { icon: FileText, text: '总结一篇文章', color: 'from-green-500 to-emerald-500' },
  { icon: Music, text: '推荐一些音乐', color: 'from-purple-500 to-pink-500' },
];

const aiFeatures = [
  { icon: Zap, title: '快速响应', desc: '毫秒级AI回复' },
  { icon: Sparkles, title: '智能理解', desc: '上下文感知' },
  { icon: RefreshCw, title: '持续学习', desc: '不断进化' },
];

export function AIChat({ userInfo }: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      content: `你好你好 ${userInfo.username}！我是你的AI助手 ✨\n\n我可以帮你：\n• 回答各种问题\n• 提供创意灵感\n• 编写代码\n• 翻译文本\n• 分析数据\n\n随时告诉我你需要什么帮助！`,
      sender: 'ai',
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isAITyping, setIsAITyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || inputMessage;
    if (!textToSend.trim() || isAITyping) return;

    // 添加用户消息
    const userMessage: ChatMessage = {
      id: `${Date.now()}`,
      content: textToSend,
      sender: 'user',
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!messageText) {
    setInputMessage('');
    }
    setIsAITyping(true);

    try {
      // 调用真实AI API
      const response = await aiAPI.chat({
        message: textToSend,
        model: 'llama2',
      });

      const aiMessage: ChatMessage = {
        id: `${Date.now() + 1}`,
        content: response.response || '抱歉，我暂时无法回答这个问题。',
        sender: 'ai',
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error: any) {
      console.error('AI chat error:', error);
      const errorMessage: ChatMessage = {
        id: `${Date.now() + 1}`,
        content: `抱歉，发生了错误：${error.message || '无法连接到AI服务'}\n\n请确保Ollama服务正在运行，并且已安装llama2模型。`,
        sender: 'ai',
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsAITyping(false);
    }
  };

  const handleQuickPrompt = (text: string) => {
    handleSendMessage(text);
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: '1',
        content: `你好你好 ${userInfo.username}！我是你的AI助手 ✨\n\n我可以帮你：\n• 回答各种问题\n• 提供创意灵感\n• 编写代码\n• 翻译文本\n• 分析数据\n\n随时告诉我你需要什么帮助！`,
        sender: 'ai',
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="flex h-full min-h-0 bg-slate-50">
      {/* 侧边栏 - AI功能 */}
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-80 bg-white border-r border-slate-200 flex flex-col hidden lg:flex"
      >
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[#667EEA] to-[#764BA2] rounded-2xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-slate-900" style={{ fontWeight: '700', fontSize: '18px' }}>
                AI 助手
              </h2>
              <p className="text-sm text-slate-500">智能对话伙伴</p>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4 min-h-0 h-full overflow-y-auto">
          {/* 快捷提示 */}
          <div className="mb-6">
            <h3 className="text-slate-700 mb-3" style={{ fontWeight: '600', fontSize: '14px' }}>
              快捷提示
            </h3>
            <div className="space-y-2">
              {quickPrompts.map((prompt, index) => (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleQuickPrompt(prompt.text)}
                  className="w-full p-3 rounded-xl bg-gradient-to-r hover:shadow-md transition-all text-left group"
                  style={{ background: `linear-gradient(135deg, var(--tw-gradient-stops))` }}
                >
                  <div className={`bg-gradient-to-r ${prompt.color} bg-clip-text`}>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-white/90 rounded-lg flex items-center justify-center">
                        <prompt.icon className={`w-4 h-4 bg-gradient-to-r ${prompt.color} bg-clip-text`} style={{ color: 'transparent' }} />
                      </div>
                      <span className="text-slate-700 text-sm group-hover:text-slate-900 transition-colors" style={{ fontWeight: '500' }}>
                        {prompt.text}
                      </span>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* AI特性 */}
          <div>
            <h3 className="text-slate-700 mb-3" style={{ fontWeight: '600', fontSize: '14px' }}>
              AI 特性
            </h3>
            <div className="space-y-3">
              {aiFeatures.map((feature, index) => (
                <div key={index} className="p-3 rounded-xl bg-gradient-to-br from-purple-50 to-blue-50 border border-purple-100">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#667EEA] to-[#764BA2] rounded-lg flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-slate-900 text-sm mb-1" style={{ fontWeight: '600' }}>
                        {feature.title}
                      </h4>
                      <p className="text-xs text-slate-600">{feature.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 使用提示 */}
          <div className="mt-6 p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
            <div className="flex items-start space-x-2">
              <Lightbulb className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-amber-900 text-sm mb-1" style={{ fontWeight: '600' }}>
                  使用提示
                </h4>
                <p className="text-xs text-amber-700 leading-relaxed">
                  提问越具体，AI的回答越准确。可以随时打断对话重新提问。
                </p>
              </div>
            </div>
          </div>
        </ScrollArea>
      </motion.div>

      {/* 主聊天区域 */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* 头部 */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 bg-white border-b border-slate-200 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Avatar className="w-11 h-11">
                  <AvatarFallback className="bg-gradient-to-br from-[#667EEA] to-[#764BA2] text-white">
                    <Sparkles className="w-6 h-6" />
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full" />
              </div>
              <div>
                <h3 className="text-slate-900" style={{ fontWeight: '600' }}>
                  AI 智能助手
                </h3>
                <p className="text-xs text-green-600 flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-1.5 animate-pulse" />
                  在线服务中
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearChat}
                className="border-slate-200 hover:bg-purple-50"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                清空对话
              </Button>
            </div>
          </div>
        </motion.div>

        {/* 消息列表 */}
        <ScrollArea className="flex-1 p-4 min-h-0">
          <div className="max-w-3xl mx-auto space-y-4">
            <AnimatePresence>
              {messages.map((message, index) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl ${
                      message.sender === 'user' ? 'order-2' : 'order-1'
                    }`}
                  >
                    <div
                      className={`px-4 py-3 rounded-2xl shadow-sm ${
                        message.sender === 'user'
                          ? 'bg-gradient-to-r from-[#667EEA] to-[#764BA2] text-white rounded-br-sm'
                          : 'bg-white text-slate-900 rounded-bl-sm border border-slate-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                      <p
                        className={`text-xs mt-2 ${
                          message.sender === 'user' ? 'text-purple-100' : 'text-slate-400'
                        }`}
                      >
                        {message.time}
                      </p>
                    </div>
                    
                    {/* AI消息操作按钮 */}
                    {message.sender === 'ai' && (
                      <div className="flex items-center space-x-2 mt-2 ml-2">
                        <button
                          onClick={() => handleCopyMessage(message.content)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                          title="复制"
                        >
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button
                          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                          title="好评"
                        >
                          <ThumbsUp className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button
                          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                          title="差评"
                        >
                          <ThumbsDown className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {/* AI 正在输入 */}
              {isAITyping && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-white border border-slate-200 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
                    <div className="flex space-x-2">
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
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* 输入区域 */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 bg-white border-t border-slate-200"
        >
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end space-x-2">
              <Button variant="ghost" size="icon" className="hover:bg-purple-50 flex-shrink-0">
                <ImageIcon className="w-5 h-5 text-slate-600" />
              </Button>
              <div className="flex-1 relative">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="向 AI 提问任何问题..."
                  className="pr-12 resize-none border-slate-200 focus:border-[#667EEA] h-12"
                  disabled={isAITyping}
                />
              </div>
              <Button
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isAITyping}
                className="h-12 px-6 bg-gradient-to-r from-[#667EEA] to-[#764BA2] hover:from-[#5568D3] hover:to-[#6941A5] text-white shadow-lg shadow-purple-500/30"
              >
                <Send className="w-4 h-4 mr-2" />
                发送
              </Button>
            </div>
            <p className="text-xs text-slate-400 mt-2 text-center">
              AI 可能会出错，请核实重要信息
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
