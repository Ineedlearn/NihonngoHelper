import { useState, useRef } from 'react';
import { client } from '@/lib/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface RecognizedWord {
  word: string;
  reading: string;
  meaning: string;
}

export default function PhotoRecognition() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [ocrResult, setOcrResult] = useState('');
  const [recognizedWords, setRecognizedWords] = useState<RecognizedWord[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [user, setUser] = useState<{ id?: string } | null>(null);

  useState(() => {
    checkAuth();
  });

  const checkAuth = async () => {
    try {
      const res = await client.auth.me();
      if (res?.data) setUser(res.data);
    } catch {
      setUser(null);
    }
  };

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({ title: '请选择图片文件', variant: 'destructive' });
      return;
    }
    setImageFile(file);
    setOcrResult('');
    setRecognizedWords([]);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleRecognize = async () => {
    if (!imagePreview) return;
    setIsRecognizing(true);
    setOcrResult('');
    setRecognizedWords([]);

    const prompt = `请识别这张图片中的所有日语文字。
请按以下格式输出：
1. 首先列出识别到的完整文本
2. 然后列出重要词汇，每个词汇格式为：【单词】(读音) - 中文意思

请用中文解释，格式要清晰。`;

    let fullText = '';
    try {
      await client.ai.gentxt({
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imagePreview } },
            ],
          },
        ],
        model: 'gemini-2.5-pro',
        stream: true,
        onChunk: (chunk: { content: string }) => {
          fullText += chunk.content;
          setOcrResult(fullText);
        },
        onComplete: (final: { content: string }) => {
          const text = final.content || fullText;
          setOcrResult(text);
          const wordMatches = text.matchAll(/【(.+?)】\((.+?)\)\s*[-－]\s*(.+)/g);
          const words: RecognizedWord[] = [];
          for (const match of wordMatches) {
            words.push({ word: match[1], reading: match[2], meaning: match[3].trim() });
          }
          setRecognizedWords(words);
          setIsRecognizing(false);
        },
        onError: (err: { message: string }) => {
          toast({ title: '识别失败', description: err.message, variant: 'destructive' });
          setIsRecognizing(false);
        },
        timeout: 120000,
      });
    } catch {
      setIsRecognizing(false);
    }
  };

  const saveWord = async (word: RecognizedWord) => {
    if (!user) {
      toast({ title: '请先登录' });
      return;
    }
    try {
      await client.entities.vocabulary_items.create({
        data: {
          word: word.word,
          reading: word.reading,
          meaning: word.meaning,
          level: 'N3',
          part_of_speech: '未知',
          example_sentence: '',
          example_meaning: '',
          is_favorite: false,
          is_learned: false,
        },
      });
      toast({ title: `「${word.word}」已保存 🌸` });
    } catch {
      toast({ title: '保存失败', variant: 'destructive' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">📷</span>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sakura-primary)' }}>图片文字识别</h1>
          <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>上传图片，AI自动识别日语文字</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 上传区域 */}
        <div className="space-y-4">
          <div
            className={`upload-area p-8 text-center ${isDragOver ? 'drag-over' : ''}`}
            style={{ minHeight: 280 }}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="预览"
                className="max-h-56 mx-auto rounded-xl object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-8">
                <div className="text-5xl mb-4">📸</div>
                <p className="font-semibold" style={{ color: 'var(--sakura-primary)' }}>
                  拖拽图片到此处
                </p>
                <p className="text-sm mt-1" style={{ color: 'var(--sakura-muted)' }}>
                  或点击选择图片
                </p>
                <p className="text-xs mt-2" style={{ color: 'var(--sakura-muted)' }}>
                  支持 JPG、PNG、GIF 格式
                </p>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
          />

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => { setImageFile(null); setImagePreview(''); setOcrResult(''); setRecognizedWords([]); }}
              className="flex-1"
              style={{ borderColor: 'var(--sakura-border)' }}
            >
              清除
            </Button>
            <Button
              onClick={handleRecognize}
              disabled={!imagePreview || isRecognizing}
              className="flex-1"
              style={{ background: 'var(--sakura-primary)', color: 'white' }}
            >
              {isRecognizing ? '识别中...' : '🔍 开始识别'}
            </Button>
          </div>
        </div>

        {/* 识别结果 */}
        <div className="space-y-4">
          {(isRecognizing || ocrResult) && (
            <div className="sakura-card p-5">
              <div className="flex items-center gap-2 mb-3">
                {isRecognizing && (
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--sakura-primary)' }} />
                )}
                <h3 className="font-bold text-sm" style={{ color: 'var(--sakura-primary)' }}>
                  {isRecognizing ? 'AI识别中...' : '识别结果'}
                </h3>
              </div>
              <div
                className="rounded-xl p-3 max-h-48 overflow-y-auto"
                style={{ background: 'var(--sakura-light)' }}
              >
                <pre className="ai-response text-xs whitespace-pre-wrap" style={{ color: 'var(--sakura-text)' }}>
                  {ocrResult}
                </pre>
              </div>
            </div>
          )}

          {recognizedWords.length > 0 && (
            <div className="sakura-card p-5">
              <h3 className="font-bold text-sm mb-3" style={{ color: 'var(--sakura-primary)' }}>
                提取的单词（共{recognizedWords.length}个）
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {recognizedWords.map((word, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg"
                    style={{ background: 'var(--sakura-light)' }}
                  >
                    <div>
                      <span className="font-bold text-sm" style={{ color: 'var(--sakura-text)' }}>
                        {word.word}
                      </span>
                      <span className="text-xs ml-1" style={{ color: 'var(--sakura-muted)' }}>
                        ({word.reading})
                      </span>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--sakura-accent)' }}>
                        {word.meaning}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => saveWord(word)}
                      className="text-xs ml-2"
                      style={{ color: 'var(--sakura-primary)' }}
                    >
                      保存
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!imagePreview && !ocrResult && (
            <div className="sakura-card p-8 text-center">
              <div className="text-4xl mb-3">🖼️</div>
              <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>
                上传含有日语文字的图片，AI将自动识别并提取单词
              </p>
              <div className="mt-4 text-xs space-y-1" style={{ color: 'var(--sakura-muted)' }}>
                <p>📖 教科书、参考书照片</p>
                <p>🪧 路牌、广告牌照片</p>
                <p>📰 杂志、报纸照片</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}