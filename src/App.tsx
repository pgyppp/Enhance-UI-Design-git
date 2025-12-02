import { useState, useEffect } from 'react';
import { SplashScreen } from './components/SplashScreen';
import { LoginWindow } from './components/LoginWindow';
import { MainWindow } from './components/MainWindow';
import { ThemeProvider } from './contexts/ThemeContext';

type AppState = 'splash' | 'login' | 'main';

interface UserInfo {
  username: string;
  userId: string;
  id: number;
  avatarUrl?: string;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>('splash');
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  useEffect(() => {
    // 启动画面显示 3 秒后切换到登录
    const timer = setTimeout(() => {
      setAppState('login');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const handleLoginSuccess = (user: UserInfo) => {
    setUserInfo(user);
    setAppState('main');
  };

  const handleLogout = () => {
    setUserInfo(null);
    setAppState('login');
  };

  return (
    <ThemeProvider>
      <div className="min-h-screen transition-colors duration-300" style={{ backgroundColor: 'var(--color-background)' }}>
        {appState === 'splash' && <SplashScreen />}
        {appState === 'login' && <LoginWindow onLoginSuccess={handleLoginSuccess} />}
        {appState === 'main' && userInfo && (
          <MainWindow
            userInfo={userInfo}
            onLogout={handleLogout}
            onUserInfoUpdate={(updated) => setUserInfo(updated)}
          />
        )}
      </div>
    </ThemeProvider>
  );
}