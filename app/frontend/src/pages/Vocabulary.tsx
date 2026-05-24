import { useState, useEffect } from 'react';
import { client } from '@/lib/client';
import { useJLPT } from '@/context/JLPTContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface VocabResult {
  word: string;
  reading: string;
  meaning: string;
  part_of_speech: string;
  level: string;
  example_sentence: string;
  example_meaning: string;
}

interface SavedVocab {
  id: number;
  word: string;
  reading: string;
  meaning: string;
  level: string;
  part_of_speech: string;
  example_sentence: string;
  example_meaning: string;
  is_favorite: boolean;
  is_learned: boolean;
}

export default function Vocabulary() {
  const { selectedLevel } = useJLPT();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [parsedResult, setParsedResult] = useState<VocabResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [savedVocab, setSavedVocab] = useState<SavedVocab[]>([]);
  const [user, setUser] = useState<{ id?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'search' | 'saved'>('search');

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) fetchSavedVocab();
  }, [user, selectedLevel]);

  const checkAuth = async () => {
    try {
      const res = await client.auth.me();
      if (res?.data) setUser(res.data);
    } catch {
      setUser(null);
    }
  };

  const fetchSavedVocab = async () => {
    try {
      const query: Record<string, string> = {};
      if (selectedLevel !== 'ALL') query.level = selectedLevel;
      const res = await client.entities.vocabulary_items.query({
        query,
        sort: '-created_at',
        limit: 50,
      });
      setSavedVocab(res?.data?.items || []);
    } catch {
      // silent
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setAiResult('');
    setParsedResult(null);

    const systemPrompt = `你是一个专业的日语词典助手。当用户输入一个日语单词或汉字时，请提供详细的词汇信息。
请严格按照以下JSON格式回复（只返回JSON，不要其他文字）：
{
  "word": "单词（日文）",
  "reading": "读音（平假名）",
  "meaning": "中文意思",
  "part_of_speech": "词性（名词/动词/形容词等）",
  "level": "JLPT级别（N1/N2/N3/N4/N5）",
  "example_sentence": "例句（日文）",
  "example_meaning": "例句中文翻译"
}`;

    let fullText = '';
    try {
      await client.ai.gentxt({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `请查询单词：${searchQuery}` },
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
              const parsed = JSON.parse(jsonMatch[0]) as VocabResult;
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

  const saveWord = async () => {
    if (!parsedResult) return;
    if (!user) {
      toast({ title: '请先登录' });
      return;
    }
    try {
      const res = await client.entities.vocabulary_items.create({
        data: {
          word: parsedResult.word,
          reading: parsedResult.reading,
          meaning: parsedResult.meaning,
          part_of_speech: parsedResult.part_of_speech,
          level: parsedResult.level,
          example_sentence: parsedResult.example_sentence,
          example_meaning: parsedResult.example_meaning,
          is_favorite: false,
          is_learned: false,
        },
      });
      if (res?.data) {
        toast({ title: '单词已保存 🌸' });
        fetchSavedVocab();
      }
    } catch {
      toast({ title: '保存失败', variant: 'destructive' });
    }
  };

  const toggleField = async (vocab: SavedVocab, field: 'is_learned' | 'is_favorite') => {
    try {
      await client.entities.vocabulary_items.update({
        id: String(vocab.id),
        data: { [field]: !vocab[field] },
      });
      setSavedVocab((prev) =>
        prev.map((v) => (v.id === vocab.id ? { ...v, [field]: !v[field] } : v))
      );
    } catch {
      toast({ title: '操作失败', variant: 'destructive' });
    }
  };

  const deleteVocab = async (id: number) => {
    try {
      await client.entities.vocabulary_items.delete({ id: String(id) });
      setSavedVocab((prev) => prev.filter((v) => v.id !== id));
      toast({ title: '已删除' });
    } catch {
      toast({ title: '删除失败', variant: 'destructive' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">📚</span>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sakura-primary)' }}>单词查询</h1>
          <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>用AI智能查询日语单词</p>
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
            {tab === 'search' ? '🔍 AI查询' : `📋 已保存 (${savedVocab.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'search' && (
        <div className="space-y-4">
          {/* 搜索框 */}
          <div className="sakura-card p-5">
            <div className="flex gap-3">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="输入日语单词（例：勉強、食べる、きれい）"
                className="flex-1 text-base"
                style={{ borderColor: 'var(--sakura-border)' }}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button
                onClick={handleSearch}
                disabled={isSearching}
                style={{ background: 'var(--sakura-primary)', color: 'white', minWidth: 80 }}
              >
                {isSearching ? '查询中...' : '查询'}
              </Button>
            </div>
          </div>

          {/* AI流式输出 */}
          {(isSearching || aiResult) && !parsedResult && (
            <div className="sakura-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--sakura-primary)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--sakura-primary)' }}>AI查询中...</span>
              </div>
              <pre className="ai-response text-sm" style={{ color: 'var(--sakura-text)' }}>{aiResult}</pre>
            </div>
          )}

          {/* 查询结果卡片 */}
          {parsedResult && (
            <div className="sakura-card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-baseline gap-3">
                    <h2 className="text-3xl font-bold" style={{ color: 'var(--sakura-text)' }}>
                      {parsedResult.word}
                    </h2>
                    <span className="text-lg" style={{ color: 'var(--sakura-muted)' }}>
                      ({parsedResult.reading})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`level-badge level-${parsedResult.level}`}>{parsedResult.level}</span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: 'var(--sakura-light)', color: 'var(--sakura-accent)' }}
                    >
                      {parsedResult.part_of_speech}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={saveWord}
                  size="sm"
                  style={{ background: 'var(--sakura-accent)', color: 'white' }}
                >
                  💾 保存单词
                </Button>
              </div>

              <div
                className="rounded-xl p-4 mb-4"
                style={{ background: 'var(--sakura-light)' }}
              >
                <p className="text-lg font-semibold" style={{ color: 'var(--sakura-accent)' }}>
                  {parsedResult.meaning}
                </p>
              </div>

              {parsedResult.example_sentence && (
                <div>
                  <p className="text-xs font-semibold mb-1" style={{ color: 'var(--sakura-muted)' }}>例句</p>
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
              <p style={{ color: 'var(--sakura-muted)' }}>登录后查看已保存的单词</p>
            </div>
          ) : savedVocab.length === 0 ? (
            <div className="sakura-card p-8 text-center">
              <div className="text-4xl mb-3">📭</div>
              <p style={{ color: 'var(--sakura-muted)' }}>还没有保存的单词，去AI查询页面查询并保存吧！</p>
            </div>
          ) : (
            savedVocab.map((vocab) => (
              <div key={vocab.id} className="sakura-card p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold" style={{ color: 'var(--sakura-text)' }}>
                        {vocab.word}
                      </span>
                      <span className="text-sm" style={{ color: 'var(--sakura-muted)' }}>
                        ({vocab.reading})
                      </span>
                      <span className={`level-badge level-${vocab.level}`}>{vocab.level}</span>
                    </div>
                    <p className="text-sm mt-1" style={{ color: 'var(--sakura-accent)' }}>{vocab.meaning}</p>
                    {vocab.example_sentence && (
                      <p className="text-xs mt-1" style={{ color: 'var(--sakura-muted)' }}>
                        {vocab.example_sentence}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <button
                      onClick={() => toggleField(vocab, 'is_favorite')}
                      className="text-lg transition-transform hover:scale-110"
                      title="收藏"
                    >
                      {vocab.is_favorite ? '❤️' : '🤍'}
                    </button>
                    <button
                      onClick={() => toggleField(vocab, 'is_learned')}
                      className="text-xs px-2 py-1 rounded-full font-semibold transition-all"
                      style={{
                        background: vocab.is_learned ? 'var(--sakura-primary)' : 'var(--sakura-light)',
                        color: vocab.is_learned ? 'white' : 'var(--sakura-muted)',
                      }}
                    >
                      {vocab.is_learned ? '已学会 ✓' : '未学习'}
                    </button>
                    <button
                      onClick={() => deleteVocab(vocab.id)}
                      className="text-xs opacity-40 hover:opacity-80 ml-1"
                      style={{ color: 'var(--sakura-primary)' }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}