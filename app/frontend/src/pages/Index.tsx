import { useState, useEffect } from 'react';
import { client } from '@/lib/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface StudyGoal {
  id: number;
  goal_text: string;
  is_completed: boolean;
  goal_date: string;
}

interface DailySentence {
  id: number;
  japanese: string;
  reading: string;
  chinese: string;
  level: string;
  category: string;
}

interface VocabItem {
  id: number;
  word: string;
  reading: string;
  meaning: string;
  level: string;
}

export default function Index() {
  const { toast } = useToast();
  const [goals, setGoals] = useState<StudyGoal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [dailySentence, setDailySentence] = useState<DailySentence | null>(null);
  const [recentVocab, setRecentVocab] = useState<VocabItem[]>([]);
  const [user, setUser] = useState<{ id?: string } | null>(null);
  const [statsWords, setStatsWords] = useState(0);
  const [statsGrammar, setStatsGrammar] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    initPage();
  }, []);

  const initPage = async () => {
    try {
      const res = await client.auth.me();
      if (res?.data) {
        setUser(res.data);
        fetchGoals();
        fetchRecentVocab();
        fetchStats();
      }
    } catch {
      setUser(null);
    }
    fetchDailySentence();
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

  const fetchGoals = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await client.entities.study_goals.query({
        query: { goal_date: today },
        sort: '-created_at',
        limit: 10,
      });
      setGoals(res?.data?.items || []);
    } catch {
      // silent
    }
  };

  const fetchRecentVocab = async () => {
    try {
      const res = await client.entities.vocabulary_items.query({
        sort: '-created_at',
        limit: 5,
      });
      setRecentVocab(res?.data?.items || []);
    } catch {
      // silent
    }
  };

  const fetchStats = async () => {
    try {
      const [vocabRes, grammarRes] = await Promise.all([
        client.entities.vocabulary_items.query({ query: { is_learned: true }, limit: 1 }),
        client.entities.grammar_items.query({ query: { is_learned: true }, limit: 1 }),
      ]);
      setStatsWords(vocabRes?.data?.total || 0);
      setStatsGrammar(grammarRes?.data?.total || 0);
    } catch {
      // silent
    }
  };

  const addGoal = async () => {
    if (!newGoal.trim()) return;
    if (!user) {
      toast({ title: '请先登录', description: '登录后才能设置学习目标' });
      return;
    }
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await client.entities.study_goals.create({
        data: {
          goal_text: newGoal.trim(),
          is_completed: false,
          goal_date: today,
        },
      });
      if (res?.data) {
        setGoals((prev) => [...prev, res.data as StudyGoal]);
        setNewGoal('');
        toast({ title: '目标已添加 🌸' });
      }
    } catch {
      toast({ title: '添加失败', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const toggleGoal = async (goal: StudyGoal) => {
    try {
      const res = await client.entities.study_goals.update({
        id: String(goal.id),
        data: { is_completed: !goal.is_completed },
      });
      if (res?.data) {
        setGoals((prev) => prev.map((g) => (g.id === goal.id ? { ...g, is_completed: !g.is_completed } : g)));
      }
    } catch {
      toast({ title: '操作失败', variant: 'destructive' });
    }
  };

  const deleteGoal = async (id: number) => {
    try {
      await client.entities.study_goals.delete({ id: String(id) });
      setGoals((prev) => prev.filter((g) => g.id !== id));
    } catch {
      toast({ title: '删除失败', variant: 'destructive' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 欢迎横幅 */}
      <div
        className="rounded-2xl p-6 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #8B5A6B 0%, #C8A4B4 50%, #4A7C8E 100%)',
          color: 'white',
        }}
      >
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-1">欢迎使用日语学习助手！</h1>
          <p className="text-white/80 text-sm">坚持就是力量 — 今天也一起加油吧！</p>
          <div className="flex gap-6 mt-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{statsWords}</div>
              <div className="text-xs text-white/70">已学单词</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{statsGrammar}</div>
              <div className="text-xs text-white/70">已学语法</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{goals.filter((g) => g.is_completed).length}/{goals.length}</div>
              <div className="text-xs text-white/70">今日目标</div>
            </div>
          </div>
        </div>
        <div className="absolute top-2 right-4 text-6xl opacity-20 select-none">🌸</div>
        <div className="absolute bottom-2 right-16 text-4xl opacity-20 select-none">🌺</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 今日目标 */}
        <div className="sakura-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">⭐</span>
            <h2 className="font-bold text-base" style={{ color: 'var(--sakura-primary)' }}>今日学习目标</h2>
          </div>

          {!user ? (
            <p className="text-sm text-center py-4" style={{ color: 'var(--sakura-muted)' }}>
              登录后即可设置学习目标
            </p>
          ) : (
            <>
              <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                {goals.length === 0 ? (
                  <p className="text-sm text-center py-2" style={{ color: 'var(--sakura-muted)' }}>
                    还没有目标，快来添加吧～
                  </p>
                ) : (
                  goals.map((goal) => (
                    <div
                      key={goal.id}
                      className="flex items-center gap-2 p-2 rounded-lg"
                      style={{ background: 'var(--sakura-light)' }}
                    >
                      <button
                        onClick={() => toggleGoal(goal)}
                        className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all"
                        style={{
                          borderColor: goal.is_completed ? 'var(--sakura-primary)' : 'var(--sakura-secondary)',
                          background: goal.is_completed ? 'var(--sakura-primary)' : 'transparent',
                        }}
                      >
                        {goal.is_completed && <span className="text-white text-xs">✓</span>}
                      </button>
                      <span
                        className="flex-1 text-sm"
                        style={{
                          color: goal.is_completed ? 'var(--sakura-muted)' : 'var(--sakura-text)',
                          textDecoration: goal.is_completed ? 'line-through' : 'none',
                        }}
                      >
                        {goal.goal_text}
                      </span>
                      <button
                        onClick={() => deleteGoal(goal.id)}
                        className="text-xs opacity-40 hover:opacity-80"
                        style={{ color: 'var(--sakura-primary)' }}
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  placeholder="输入新的学习目标..."
                  className="text-sm"
                  style={{ borderColor: 'var(--sakura-border)' }}
                  onKeyDown={(e) => e.key === 'Enter' && addGoal()}
                />
                <Button
                  size="sm"
                  onClick={addGoal}
                  disabled={loading}
                  style={{ background: 'var(--sakura-primary)', color: 'white' }}
                >
                  添加
                </Button>
              </div>
            </>
          )}
        </div>

        {/* 每日一句 */}
        <div className="sakura-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">💬</span>
            <h2 className="font-bold text-base" style={{ color: 'var(--sakura-primary)' }}>每日一句</h2>
          </div>
          {dailySentence ? (
            <div
              className="rounded-xl p-4"
              style={{ background: 'linear-gradient(135deg, var(--sakura-light), #E8F4F8)' }}
            >
              <p className="text-xl font-bold mb-2" style={{ color: 'var(--sakura-text)' }}>
                {dailySentence.japanese}
              </p>
              <p className="text-sm mb-3" style={{ color: 'var(--sakura-muted)' }}>
                {dailySentence.reading}
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--sakura-accent)' }}>
                {dailySentence.chinese}
              </p>
              <div className="flex items-center justify-between mt-3">
                <span className={`level-badge level-${dailySentence.level}`}>{dailySentence.level}</span>
                <span className="text-xs" style={{ color: 'var(--sakura-muted)' }}>
                  {dailySentence.category === 'proverb' ? '谚语' : '日常会话'}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-6" style={{ color: 'var(--sakura-muted)' }}>
              <div className="text-3xl mb-2">🌸</div>
              <p className="text-sm">加载中...</p>
            </div>
          )}
        </div>
      </div>

      {/* 最近添加的单词 */}
      {user && recentVocab.length > 0 && (
        <div className="sakura-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">📚</span>
            <h2 className="font-bold text-base" style={{ color: 'var(--sakura-primary)' }}>最近添加的单词</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {recentVocab.map((v) => (
              <div
                key={v.id}
                className="rounded-xl p-3 text-center"
                style={{ background: 'var(--sakura-light)' }}
              >
                <p className="font-bold text-base" style={{ color: 'var(--sakura-text)' }}>{v.word}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--sakura-muted)' }}>{v.reading}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--sakura-accent)' }}>{v.meaning}</p>
                <span className={`level-badge level-${v.level} mt-2`}>{v.level}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 快速入口 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: '📚', label: '单词学习', desc: '用AI查询单词', path: '/vocabulary', color: '#FFE4EC' },
          { icon: '✏️', label: '语法学习', desc: '掌握JLPT语法', path: '/grammar', color: '#E8F4F8' },
          { icon: '📷', label: '图片识别', desc: '识别日语文字', path: '/photo', color: '#FFF3E0' },
          { icon: '🎬', label: '影视推荐', desc: '日剧动漫推荐', path: '/media', color: '#E8F5E9' },
        ].map((card) => (
          <a
            key={card.path}
            href={card.path}
            className="sakura-card p-4 text-center block no-underline"
            style={{ background: card.color }}
          >
            <div className="text-3xl mb-2">{card.icon}</div>
            <p className="font-bold text-sm" style={{ color: 'var(--sakura-text)' }}>{card.label}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--sakura-muted)' }}>{card.desc}</p>
          </a>
        ))}
      </div>
    </div>
  );
}