import { motion } from 'motion/react';
import { Check, Sun, Moon, Palette } from 'lucide-react';
import { useTheme, ThemeStyle, ThemeMode } from '../contexts/ThemeContext';

const themeStyles: { id: ThemeStyle; name: string; colors: [string, string] }[] = [
  { id: 'purple', name: '紫色梦幻', colors: ['#667EEA', '#764BA2'] },
  { id: 'blue', name: '蓝色科技', colors: ['#3B82F6', '#1D4ED8'] },
  { id: 'green', name: '绿色自然', colors: ['#10B981', '#059669'] },
  { id: 'pink', name: '粉色浪漫', colors: ['#EC4899', '#DB2777'] },
  { id: 'orange', name: '橙色活力', colors: ['#F59E0B', '#D97706'] },
  { id: 'slate', name: '灰色简约', colors: ['#475569', '#334155'] },
];

export function ThemeSelector() {
  const { theme, setThemeMode, setThemeStyle } = useTheme();

  return (
    <div className="space-y-6">
      {/* 明暗模式切换 */}
      <div>
        <h4 className="mb-3 flex items-center space-x-2" style={{ 
          fontWeight: '600', 
          fontSize: '15px',
          color: 'var(--color-text)'
        }}>
          <Palette className="w-4 h-4" />
          <span>明暗模式</span>
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <ModeButton
            mode="light"
            active={theme.mode === 'light'}
            onClick={() => setThemeMode('light')}
            icon={Sun}
            label="浅色模式"
          />
          <ModeButton
            mode="dark"
            active={theme.mode === 'dark'}
            onClick={() => setThemeMode('dark')}
            icon={Moon}
            label="深色模式"
          />
        </div>
      </div>

      {/* 主题风格选择 */}
      <div>
        <h4 className="mb-3" style={{ 
          fontWeight: '600', 
          fontSize: '15px',
          color: 'var(--color-text)'
        }}>
          主题风格
        </h4>
        <div className="grid grid-cols-2 gap-3">
          {themeStyles.map((style) => (
            <StyleButton
              key={style.id}
              style={style}
              active={theme.style === style.id}
              onClick={() => setThemeStyle(style.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ModeButton({
  mode,
  active,
  onClick,
  icon: Icon,
  label,
}: {
  mode: ThemeMode;
  active: boolean;
  onClick: () => void;
  icon: any;
  label: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="relative p-4 rounded-xl transition-all border-2"
      style={{
        backgroundColor: active ? 'var(--color-surface-hover)' : 'var(--color-surface)',
        borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
      }}
    >
      <div className="flex flex-col items-center space-y-2">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors"
          style={{
            backgroundColor: active
              ? 'var(--color-primary)'
              : mode === 'light'
              ? '#FEF3C7'
              : '#1E293B',
          }}
        >
          <Icon
            className="w-6 h-6"
            style={{ color: active ? 'white' : mode === 'light' ? '#F59E0B' : '#94A3B8' }}
          />
        </div>
        <span className="text-sm" style={{ 
          fontWeight: active ? '600' : '500',
          color: active ? 'var(--color-primary)' : 'var(--color-text-secondary)'
        }}>
          {label}
        </span>
      </div>
      {active && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          <Check className="w-4 h-4 text-white" strokeWidth={3} />
        </motion.div>
      )}
    </motion.button>
  );
}

function StyleButton({
  style,
  active,
  onClick,
}: {
  style: { id: ThemeStyle; name: string; colors: [string, string] };
  active: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="relative p-4 rounded-xl transition-all border-2"
      style={{
        backgroundColor: active ? 'var(--color-surface-hover)' : 'var(--color-surface)',
        borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
      }}
    >
      <div className="flex flex-col items-center space-y-2">
        <div
          className="w-12 h-12 rounded-xl"
          style={{
            background: `linear-gradient(135deg, ${style.colors[0]}, ${style.colors[1]})`,
          }}
        />
        <span className="text-sm" style={{ 
          fontWeight: active ? '600' : '500',
          color: active ? 'var(--color-primary)' : 'var(--color-text-secondary)'
        }}>
          {style.name}
        </span>
      </div>
      {active && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          <Check className="w-4 h-4 text-white" strokeWidth={3} />
        </motion.div>
      )}
    </motion.button>
  );
}
