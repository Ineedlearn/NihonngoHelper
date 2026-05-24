import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { client } from '@/lib/client';
import { useJLPT, JLPTLevel } from '@/context/JLPTContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

const navItems: NavItem[] = [
  { path: '/', label: '首页', icon: '🏠' },
  { path: '/vocabulary', label: '单词', icon: '📚' },
  { path: '/grammar', label: '语法', icon: '✏️' },
  { path: '/photo', label: '图片识别', icon: '📷' },
  { path: '/books', label: '读书', icon: '📖' },
  { path: '/media', label: '影视推荐', icon: '🎬' },
];

const levels: JLPTLevel[] = ['ALL', 'N5', 'N4', 'N3', 'N2', 'N1'];

interface DailySentence {
  id: number;
  japanese: string;
  reading: string;
  chinese: string;
  level: string;
  category: string;
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedLevel, setSelectedLevel } = useJLPT();
  const { toast } = useToast();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [dailySentence, setDailySentence] = useState<DailySentence | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    checkAuth();
    fetchDailySentence();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await client.auth.me();
      if (res?.data) setUser(res.data);
    } catch {
      setUser(null);
    }
  };

  const fetchDailySentence = async () => {
    try {
      const res = await client.entities.daily_sentences.query({ limit: 50 });
      const items = res?.data?.items || [];
      if (items.length > 0) {
        const idx = new Date().getDate() % items.length;
        setDailySentence(items[idx]);
      }
    } catch {
      // silent
    }
  };

  const handleLogin = async () => {
    await client.auth.toLogin();
  };

  const handleLogout = async () => {
    await client.auth.logout();
    setUser(null);
    toast({ title: '已退出登录' });
  };

  // Calendar helpers
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };
  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const today = new Date();
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i);

  const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const dayNames = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--sakura-bg)' }}>
      {/* 左侧导航栏 */}
      <aside
        className="flex flex-col w-56 flex-shrink-0 h-full overflow-y-auto"
        style={{
          background: 'linear-gradient(180deg, #FDF0F5 0%, #F5E6EC 100%)',
          borderRight: '1px solid var(--sakura-border)',
        }}
      >
        {/* Logo */}
        <div className="p-5 pb-3 text-center">
          <div className="text-2xl mb-1">🌸</div>
          <h1 className="font-bold text-lg leading-tight" style={{ color: 'var(--sakura-primary)' }}>
            日语学习助手
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--sakura-muted)' }}>坚持就是力量</p>
        </div>

        {/* 分隔线 */}
        <div className="mx-4 mb-3" style={{ height: '1px', background: 'var(--sakura-border)' }} />

        {/* 导航菜单 */}
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <div
              key={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </div>
          ))}
        </nav>

        {/* 装饰 */}
        <div className="p-4 text-center opacity-30 text-2xl select-none">
          🌸 🌺 🌸
        </div>
      </aside>

      {/* 主内容区 */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {/* 顶部栏 */}
        <header
          className="flex items-center justify-between px-6 py-3 flex-shrink-0"
          style={{
            background: 'white',
            borderBottom: '1px solid var(--sakura-border)',
            boxShadow: '0 1px 8px rgba(139,90,107,0.06)',
          }}
        >
          {/* JLPT 级别选择器 */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium mr-2" style={{ color: 'var(--sakura-muted)' }}>
              级别筛选：
            </span>
            {levels.map((lvl) => (
              <button
                key={lvl}
                className={`jlpt-btn ${selectedLevel === lvl ? 'active' : ''}`}
                onClick={() => setSelectedLevel(lvl)}
              >
                {lvl === 'ALL' ? '全部' : lvl}
              </button>
            ))}
          </div>

          {/* 登录/用户 */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ background: 'var(--sakura-primary)' }}
                >
                  👤
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-xs"
                  style={{ color: 'var(--sakura-muted)' }}
                >
                  退出登录
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleLogin}
                style={{ background: 'var(--sakura-primary)', color: 'white' }}
              >
                登录
              </Button>
            )}
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>

      {/* 右侧面板 */}
      <aside
        className="flex flex-col w-64 flex-shrink-0 h-full overflow-y-auto p-4 space-y-4"
        style={{
          background: 'white',
          borderLeft: '1px solid var(--sakura-border)',
        }}
      >
        {/* 每日一句 */}
        <div className="sakura-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <span>💬</span>
            <h3 className="font-bold text-sm" style={{ color: 'var(--sakura-primary)' }}>每日一句</h3>
          </div>
          {dailySentence ? (
            <div>
              <p className="font-bold text-base mb-1" style={{ color: 'var(--sakura-text)' }}>
                {dailySentence.japanese}
              </p>
              <p className="text-xs mb-2" style={{ color: 'var(--sakura-muted)' }}>
                {dailySentence.reading}
              </p>
              <p className="text-sm" style={{ color: 'var(--sakura-accent)' }}>
                {dailySentence.chinese}
              </p>
              <span className={`level-badge level-${dailySentence.level} mt-2 inline-block`}>
                {dailySentence.level}
              </span>
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>加载中...</p>
          )}
        </div>

        {/* 学习日历 */}
        <div className="sakura-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <span>📅</span>
            <h3 className="font-bold text-sm" style={{ color: 'var(--sakura-primary)' }}>学习日历</h3>
          </div>
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}
              className="text-xs px-1 rounded hover:bg-pink-50"
              style={{ color: 'var(--sakura-muted)' }}
            >
              ◀
            </button>
            <span className="text-xs font-semibold" style={{ color: 'var(--sakura-text)' }}>
              {currentDate.getFullYear()}年 {monthNames[currentDate.getMonth()]}
            </span>
            <button
              onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}
              className="text-xs px-1 rounded hover:bg-pink-50"
              style={{ color: 'var(--sakura-muted)' }}
            >
              ▶
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {dayNames.map((d) => (
              <div key={d} className="text-center text-xs font-semibold py-1" style={{ color: 'var(--sakura-muted)' }}>
                {d}
              </div>
            ))}
            {emptyDays.map((i) => (
              <div key={`e-${i}`} />
            ))}
            {calendarDays.map((day) => {
              const isToday =
                day === today.getDate() &&
                currentDate.getMonth() === today.getMonth() &&
                currentDate.getFullYear() === today.getFullYear();
              return (
                <div
                  key={day}
                  className="text-center text-xs py-1 rounded-full cursor-pointer"
                  style={{
                    background: isToday ? 'var(--sakura-primary)' : 'transparent',
                    color: isToday ? 'white' : 'var(--sakura-text)',
                    fontWeight: isToday ? '700' : '400',
                  }}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        {/* 学习小贴士 */}
        <div className="sakura-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <span>⭐</span>
            <h3 className="font-bold text-sm" style={{ color: 'var(--sakura-primary)' }}>学习小贴士</h3>
          </div>
          <ul className="space-y-2 text-xs" style={{ color: 'var(--sakura-text)' }}>
            <li className="flex items-start gap-1.5">
              <span className="text-pink-400 mt-0.5">🌸</span>
              <span>每天坚持学习，积少成多</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-pink-400 mt-0.5">🌸</span>
              <span>结合语境记忆单词效果更好</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-pink-400 mt-0.5">🌸</span>
              <span>多看日剧动漫，锻炼听力</span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}