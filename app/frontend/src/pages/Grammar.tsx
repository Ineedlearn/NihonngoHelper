import { useState, useEffect } from 'react';
import { client } from '@/lib/client';
import { useJLPT } from '@/context/JLPTContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface GrammarResult {
  pattern: string;
  title: string;
  explanation: string;
  level: string;
  example_sentence: string;
  example_meaning: string;
}

interface SavedGrammar {
  id: number;
  pattern: string;
  title: string;
  explanation: string;
  level: string;
  example_sentence: string;
  example_meaning: string;
  is_favorite: boolean;
  is_learned: boolean;
}

export default function Grammar() {
  const { selectedLevel } = useJLPT();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [parsedResult, setParsedResult] = useState<GrammarResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [savedGrammar, setSavedGrammar] = useState<SavedGrammar[]>([]);
  const [user, setUser] = useState<{ id?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'search' | 'saved'>('search');

  const presetPatterns: Record<string, string[]> = {
    N5: ['〜は〜です', '〜が好きです', '〜てください', '〜ません', '〜ましょう'],
    N4: ['〜てみる', '〜ておく', '〜てしまう', '〜ながら', '〜ために'],
    N3: ['〜ようだ', '〜らしい', '〜はずだ', '〜ことになる', '〜わけだ'],
    N2: ['〜に反して', '〜をもとに', '〜に際して', '〜からには', '〜ものの'],
    N1: ['〜にほかならない', '〜をおいて', '〜ともなると', '〜ずにはおかない', '〜に至っては'],
  };

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) fetchSavedGrammar();
  }, [user, selectedLevel]);

  const checkAuth = async () => {
    try {
      const res = await client.auth.me();
      if (res?.data) setUser(res.data);
    } catch {
      setUser(null);
    }
  };

  const fetchSavedGrammar = async () => {
    try {
      const query: Record<string, string> = {};
      if (selectedLevel !== 'ALL') query.level = selectedLevel;
      const res = await client.entities.grammar_items.query({
        query,
        sort: '-created_at',
        limit: 50,
      });
      setSavedGrammar(res?.data?.items || []);
    } catch {
      // silent
    }
  };

  const handleSearch = async (pattern?: string) => {
    const query = pattern || searchQuery;
    if (!query.trim()) return;
    setIsSearching(true);
    setAiResult('');
    setParsedResult(null);

    const systemPrompt = `你是一个专业的日语语法教师。当用户输入一个日语语法点时，请提供详细的语法说明。
请严格按照以下JSON格式回复（只返回JSON，不要其他文字）：
{
  "pattern": "语法形式（如：〜てみる）",
  "title": "语法名称",
  "explanation": "详细的中文解释（包括用法、接续方式、注意事项）",
  "level": "JLPT级别（N1/N2/N3/N4/N5）",
  "example_sentence": "例句（日文）",
  "example_meaning": "例句中文翻译"
}`;

    let fullText = '';
    try {
      await client.ai.gentxt({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `请解释语法：${query}` },
        ],
        model: 'deepseek-v3.2',
        stream: true,
        onChunk: (chunk: { content: string }) => {
          fullText += chunk.content;
          setAiResult(fullText);
        },
        onComplete: (final: { content: string }) => {
          const text = final.content || fullText;
          try {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]) as GrammarResult;
              setParsedResult(parsed);
              setAiResult('');
            }
          } catch {
            setAiResult(text);
          }
          setIsSearching(false);
        },
        onError: (err: { message: string }) => {
          toast({ title: '查询失败', description: err.message, variant: 'destructive' });
          setIsSearching(false);
        },
        timeout: 60000,
      });
    } catch {
      setIsSearching(false);
    }
  };

  const saveGrammar = async () => {
    if (!parsedResult) return;
    if (!user) {
      toast({ title: '请先登录' });
      return;
    }
    try {
      const res = await client.entities.grammar_items.create({
        data: {
          pattern: parsedResult.pattern,
          title: parsedResult.title,
          explanation: parsedResult.explanation,
          level: parsedResult.level,
          example_sentence: parsedResult.example_sentence,
          example_meaning: parsedResult.example_meaning,
          is_favorite: false,
          is_learned: false,
        },
      });
      if (res?.data) {
        toast({ title: '语法已保存 🌸' });
        fetchSavedGrammar();
      }
    } catch {
      toast({ title: '保存失败', variant: 'destructive' });
    }
  };

  const toggleField = async (grammar: SavedGrammar, field: 'is_learned' | 'is_favorite') => {
    try {
      await client.entities.grammar_items.update({
        id: String(grammar.id),
        data: { [field]: !grammar[field] },
      });
      setSavedGrammar((prev) =>
        prev.map((g) => (g.id === grammar.id ? { ...g, [field]: !g[field] } : g))
      );
    } catch {
      toast({ title: '操作失败', variant: 'destructive' });
    }
  };

  const deleteGrammar = async (id: number) => {
    try {
      await client.entities.grammar_items.delete({ id: String(id) });
      setSavedGrammar((prev) => prev.filter((g) => g.id !== id));
      toast({ title: '已删除' });
    } catch {
      toast({ title: '删除失败', variant: 'destructive' });
    }
  };

  const displayLevel = selectedLevel === 'ALL' ? 'N3' : selectedLevel;
  const patterns = presetPatterns[displayLevel] || presetPatterns['N3'];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">✏️</span>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sakura-primary)' }}>语法学习</h1>
          <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>用AI学习JLPT语法要点</p>
        </div>
      </div>

      {/* 标签切换 */}
      <div className="flex gap-2">
        {(['search', 'saved'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-5 py-2 rounded-full text-sm font-semibold transition-all"
            style={{
              background: activeTab === tab ? 'var(--sakura-primary)' : 'white',
              color: activeTab === tab ? 'white' : 'var(--sakura-text)',
              border: '1.5px solid var(--sakura-border)',
            }}
          >
            {tab === 'search' ? '🔍 AI查询' : `📋 已保存 (${savedGrammar.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'search' && (
        <div className="space-y-4">
          {/* 搜索框 */}
          <div className="sakura-card p-5">
            <div className="flex gap-3 mb-4">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="输入语法形式（例：〜てみる、〜ようだ）"
                className="flex-1"
                style={{ borderColor: 'var(--sakura-border)' }}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button
                onClick={() => handleSearch()}
                disabled={isSearching}
                style={{ background: 'var(--sakura-primary)', color: 'white', minWidth: 80 }}
              >
                {isSearching ? '查询中...' : '查询'}
              </Button>
            </div>

            {/* 预设语法 */}
            <div>
              <p className="text-xs font-semibold mb-2" style={{ color: 'var(--sakura-muted)' }}>
                {displayLevel} 常用语法：
              </p>
              <div className="flex flex-wrap gap-2">
                {patterns.map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setSearchQuery(p);
                      handleSearch(p);
                    }}
                    className="text-xs px-3 py-1.5 rounded-full transition-all hover:opacity-80"
                    style={{
                      background: 'var(--sakura-light)',
                      color: 'var(--sakura-primary)',
                      border: '1px solid var(--sakura-border)',
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* AI流式输出 */}
          {(isSearching || aiResult) && !parsedResult && (
            <div className="sakura-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--sakura-primary)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--sakura-primary)' }}>AI解析中...</span>
              </div>
              <pre className="ai-response text-sm" style={{ color: 'var(--sakura-text)' }}>{aiResult}</pre>
            </div>
          )}

          {/* 结果卡片 */}
          {parsedResult && (
            <div className="sakura-card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold" style={{ color: 'var(--sakura-primary)' }}>
                    {parsedResult.pattern}
                  </h2>
                  <p className="text-base font-medium mt-1" style={{ color: 'var(--sakura-text)' }}>
                    {parsedResult.title}
                  </p>
                  <span className={`level-badge level-${parsedResult.level} mt-2 inline-block`}>
                    {parsedResult.level}
                  </span>
                </div>
                <Button
                  onClick={saveGrammar}
                  size="sm"
                  style={{ background: 'var(--sakura-accent)', color: 'white' }}
                >
                  💾 保存语法
                </Button>
              </div>

              <div className="rounded-xl p-4 mb-4" style={{ background: 'var(--sakura-light)' }}>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--sakura-text)' }}>
                  {parsedResult.explanation}
                </p>
              </div>

              {parsedResult.example_sentence && (
                <div className="rounded-xl p-4" style={{ background: '#E8F4F8' }}>
                  <p className="text-xs font-semibold mb-1" style={{ color: 'var(--sakura-accent)' }}>例句</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--sakura-text)' }}>
                    {parsedResult.example_sentence}
                  </p>
                  <p className="text-sm mt-1" style={{ color: 'var(--sakura-muted)' }}>
                    {parsedResult.example_meaning}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="space-y-3">
          {!user ? (
            <div className="sakura-card p-8 text-center">
              <div className="text-4xl mb-3">🔐</div>
              <p style={{ color: 'var(--sakura-muted)' }}>登录后查看已保存的语法</p>
            </div>
          ) : savedGrammar.length === 0 ? (
            <div className="sakura-card p-8 text-center">
              <div className="text-4xl mb-3">📭</div>
              <p style={{ color: 'var(--sakura-muted)' }}>还没有保存的语法，去AI查询页面学习并保存吧！</p>
            </div>
          ) : (
            savedGrammar.map((grammar) => (
              <div key={grammar.id} className="sakura-card p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold" style={{ color: 'var(--sakura-primary)' }}>
                        {grammar.pattern}
                      </span>
                      <span className={`level-badge level-${grammar.level}`}>{grammar.level}</span>
                    </div>
                    <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--sakura-text)' }}>
                      {grammar.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleField(grammar, 'is_favorite')} className="text-lg hover:scale-110 transition-transform">
                      {grammar.is_favorite ? '❤️' : '🤍'}
                    </button>
                    <button
                      onClick={() => toggleField(grammar, 'is_learned')}
                      className="text-xs px-2 py-1 rounded-full font-semibold"
                      style={{
                        background: grammar.is_learned ? 'var(--sakura-primary)' : 'var(--sakura-light)',
                        color: grammar.is_learned ? 'white' : 'var(--sakura-muted)',
                      }}
                    >
                      {grammar.is_learned ? '已掌握 ✓' : '未学习'}
                    </button>
                    <button
                      onClick={() => deleteGrammar(grammar.id)}
                      className="text-xs opacity-40 hover:opacity-80"
                      style={{ color: 'var(--sakura-primary)' }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <p className="text-sm" style={{ color: 'var(--sakura-text)' }}>{grammar.explanation}</p>
                {grammar.example_sentence && (
                  <div className="mt-2 rounded-lg p-2" style={{ background: 'var(--sakura-light)' }}>
                    <p className="text-xs" style={{ color: 'var(--sakura-text)' }}>{grammar.example_sentence}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--sakura-muted)' }}>{grammar.example_meaning}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}