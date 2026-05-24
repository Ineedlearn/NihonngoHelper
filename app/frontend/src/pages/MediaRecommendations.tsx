import { useState, useEffect } from 'react';
import { client } from '@/lib/client';
import { useJLPT } from '@/context/JLPTContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface MediaItem {
  id: number;
  title: string;
  title_chinese: string;
  type: string;
  level: string;
  description: string;
  difficulty: string;
  learning_points: string;
  image_url: string;
  year: number;
  rating: string;
}

const typeEmoji: Record<string, string> = {
  drama: '🎭',
  anime: '🎌',
  movie: '🎬',
};

const typeLabel: Record<string, string> = {
  drama: '日剧',
  anime: '动漫',
  movie: '电影',
};

export default function MediaRecommendations() {
  const { selectedLevel } = useJLPT();
  const { toast } = useToast();
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [filteredList, setFilteredList] = useState<MediaItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | 'drama' | 'anime' | 'movie'>('all');
  const [loading, setLoading] = useState(true);
  const [aiExplanation, setAiExplanation] = useState<Record<number, string>>({});
  const [loadingExplanation, setLoadingExplanation] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    fetchMedia();
  }, []);

  useEffect(() => {
    filterMedia();
  }, [mediaList, typeFilter, selectedLevel]);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await client.entities.media_recommendations.query({
        sort: '-rating',
        limit: 50,
      });
      setMediaList(res?.data?.items || []);
    } catch {
      toast({ title: '数据加载失败', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const filterMedia = () => {
    let list = [...mediaList];
    if (typeFilter !== 'all') list = list.filter((m) => m.type === typeFilter);
    if (selectedLevel !== 'ALL') list = list.filter((m) => m.level === selectedLevel);
    setFilteredList(list);
  };

  const getAiExplanation = async (media: MediaItem) => {
    if (aiExplanation[media.id]) {
      setExpandedId(expandedId === media.id ? null : media.id);
      return;
    }
    setLoadingExplanation(media.id);
    setExpandedId(media.id);

    let fullText = '';
    try {
      await client.ai.gentxt({
        messages: [
          {
            role: 'system',
            content: '你是一个日语学习顾问，专门推荐适合不同水平学习者的日本影视作品。',
          },
          {
            role: 'user',
            content: `请详细说明为什么「${media.title}（${media.title_chinese}）」适合${media.level}水平的日语学习者？
包括：1.语言特点 2.学习价值 3.具体学习建议 4.适合的学习场景。请用中文回答，控制在200字以内。`,
          },
        ],
        model: 'deepseek-v3.2',
        stream: true,
        onChunk: (chunk: { content: string }) => {
          fullText += chunk.content;
          setAiExplanation((prev) => ({ ...prev, [media.id]: fullText }));
        },
        onComplete: (final: { content: string }) => {
          const text = final.content || fullText;
          setAiExplanation((prev) => ({ ...prev, [media.id]: text }));
          setLoadingExplanation(null);
        },
        onError: (err: { message: string }) => {
          toast({ title: '获取解说失败', description: err.message, variant: 'destructive' });
          setLoadingExplanation(null);
        },
        timeout: 60000,
      });
    } catch {
      setLoadingExplanation(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">🎬</span>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sakura-primary)' }}>影视推荐</h1>
          <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>按JLPT级别推荐日剧与动漫</p>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm font-medium" style={{ color: 'var(--sakura-muted)' }}>类型：</span>
        {(['all', 'drama', 'anime', 'movie'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTypeFilter(t)}
            className="px-4 py-1.5 rounded-full text-sm font-semibold transition-all"
            style={{
              background: typeFilter === t ? 'var(--sakura-primary)' : 'white',
              color: typeFilter === t ? 'white' : 'var(--sakura-text)',
              border: '1.5px solid var(--sakura-border)',
            }}
          >
            {t === 'all' ? '全部' : `${typeEmoji[t]} ${typeLabel[t]}`}
          </button>
        ))}
        <span className="text-xs ml-2" style={{ color: 'var(--sakura-muted)' }}>
          共{filteredList.length}部
        </span>
      </div>

      {/* 影视列表 */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="sakura-card p-5 animate-pulse">
              <div className="h-5 rounded mb-2" style={{ background: 'var(--sakura-light)', width: '60%' }} />
              <div className="h-4 rounded mb-2" style={{ background: 'var(--sakura-light)', width: '40%' }} />
              <div className="h-12 rounded" style={{ background: 'var(--sakura-light)' }} />
            </div>
          ))}
        </div>
      ) : filteredList.length === 0 ? (
        <div className="sakura-card p-8 text-center">
          <div className="text-4xl mb-3">🔍</div>
          <p style={{ color: 'var(--sakura-muted)' }}>
            {selectedLevel !== 'ALL'
              ? `暂无${selectedLevel}级别的${typeFilter !== 'all' ? typeLabel[typeFilter] : '影视'}推荐`
              : '暂无符合条件的推荐'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((media) => (
            <div key={media.id} className="sakura-card p-5">
              {/* 标题行 */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg">{typeEmoji[media.type] || '🎬'}</span>
                    <h3 className="font-bold text-base" style={{ color: 'var(--sakura-text)' }}>
                      {media.title}
                    </h3>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: 'var(--sakura-muted)' }}>
                    {media.title_chinese}
                    {media.year ? ` (${media.year})` : ''}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 ml-2 flex-shrink-0">
                  <span className={`level-badge level-${media.level}`}>{media.level}</span>
                  {media.rating && (
                    <span className="text-xs font-semibold" style={{ color: '#F39C12' }}>
                      ⭐ {media.rating}
                    </span>
                  )}
                </div>
              </div>

              {/* 类型与难度 */}
              <div className="flex gap-2 mb-3">
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--sakura-light)', color: 'var(--sakura-primary)' }}
                >
                  {typeLabel[media.type] || media.type}
                </span>
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: '#E8F4F8', color: 'var(--sakura-accent)' }}
                >
                  难度：{media.difficulty}
                </span>
              </div>

              {/* 简介 */}
              <p className="text-sm mb-3 leading-relaxed" style={{ color: 'var(--sakura-text)' }}>
                {media.description}
              </p>

              {/* 学习要点 */}
              {media.learning_points && (
                <div
                  className="rounded-lg p-2 mb-3 text-xs"
                  style={{ background: 'var(--sakura-light)', color: 'var(--sakura-accent)' }}
                >
                  <span className="font-semibold">学习要点：</span>
                  {media.learning_points}
                </div>
              )}

              {/* AI解说按钮 */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => getAiExplanation(media)}
                disabled={loadingExplanation === media.id}
                className="w-full text-xs"
                style={{
                  border: '1px solid var(--sakura-border)',
                  color: 'var(--sakura-primary)',
                }}
              >
                {loadingExplanation === media.id
                  ? 'AI解说生成中...'
                  : expandedId === media.id
                  ? '▲ 收起解说'
                  : '✨ AI详细解说'}
              </Button>

              {/* AI解说内容 */}
              {expandedId === media.id && aiExplanation[media.id] && (
                <div
                  className="mt-3 rounded-xl p-3 text-sm leading-relaxed"
                  style={{ background: '#E8F4F8', color: 'var(--sakura-text)' }}
                >
                  {aiExplanation[media.id]}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}