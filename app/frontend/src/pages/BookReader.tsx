import { useState, useRef } from 'react';
import { client } from '@/lib/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

export default function BookReader() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfDataUri, setPdfDataUri] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');
  const [customQuestion, setCustomQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [qaResult, setQaResult] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileSelect = (file: File) => {
    if (file.type !== 'application/pdf') {
      toast({ title: '请选择PDF文件', variant: 'destructive' });
      return;
    }
    setPdfFile(file);
    setAnalysisResult('');
    setQaResult('');
    const reader = new FileReader();
    reader.onload = (e) => setPdfDataUri(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleAnalyze = async () => {
    if (!pdfDataUri) return;
    setIsAnalyzing(true);
    setAnalysisResult('');

    try {
      const res = await client.apiCall.invoke({
        url: '/api/v1/aihub/analyzepdf',
        method: 'POST',
        data: {
          pdf: pdfDataUri,
          instruction:
            '请分析这本日语书的内容，提取重要词汇和语法点，并用中文解释。请列出：\n1. 主要内容概要（2-3句话）\n2. 重要词汇（至少10个，格式：日语单词 (读音) - 中文意思）\n3. 语法要点（至少5个，格式：语法形式 - 用法说明）\n4. 学习建议',
          mode: 'extract',
        },
        options: { timeout: 600000 },
      });
      setAnalysisResult(res?.data?.result || '暂无分析结果');
    } catch (e: unknown) {
      const msg = (e as { data?: { detail?: string }; message?: string })?.data?.detail || (e as { message?: string })?.message || '分析出错，请重试';
      toast({ title: '分析失败', description: msg, variant: 'destructive' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!pdfDataUri || !customQuestion.trim()) return;
    setIsAsking(true);
    setQaResult('');

    try {
      const res = await client.apiCall.invoke({
        url: '/api/v1/aihub/analyzepdf',
        method: 'POST',
        data: {
          pdf: pdfDataUri,
          instruction: `请用中文回答以下关于这本日语书的问题：${customQuestion}`,
          mode: 'qa',
        },
        options: { timeout: 600000 },
      });
      setQaResult(res?.data?.result || '暂无回答');
    } catch (e: unknown) {
      const msg = (e as { data?: { detail?: string }; message?: string })?.data?.detail || (e as { message?: string })?.message || '提问出错，请重试';
      toast({ title: '提问失败', description: msg, variant: 'destructive' });
    } finally {
      setIsAsking(false);
    }
  };

  const formatAnalysisResult = (text: string) => {
    return text.split('\n').map((line, i) => {
      if (line.match(/^[1-4]\./)) {
        return (
          <h3 key={i} className="font-bold text-base mt-4 mb-2" style={{ color: 'var(--sakura-primary)' }}>
            {line}
          </h3>
        );
      }
      if (line.startsWith('-') || line.startsWith('•')) {
        return (
          <p key={i} className="text-sm ml-4 my-0.5" style={{ color: 'var(--sakura-text)' }}>
            {line}
          </p>
        );
      }
      return (
        <p key={i} className="text-sm my-0.5" style={{ color: 'var(--sakura-text)' }}>
          {line}
        </p>
      );
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <span className="text-3xl">📖</span>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sakura-primary)' }}>日语书籍阅读</h1>
          <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>上传PDF，AI智能分析书籍内容</p>
        </div>
      </div>

      {/* 上传区域 */}
      <div
        className={`upload-area p-10 text-center ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !pdfFile && fileInputRef.current?.click()}
      >
        {pdfFile ? (
          <div className="flex items-center justify-center gap-4">
            <span className="text-4xl">📄</span>
            <div className="text-left">
              <p className="font-bold" style={{ color: 'var(--sakura-text)' }}>{pdfFile.name}</p>
              <p className="text-sm" style={{ color: 'var(--sakura-muted)' }}>
                {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setPdfFile(null);
                setPdfDataUri('');
                setAnalysisResult('');
                setQaResult('');
              }}
              style={{ color: 'var(--sakura-muted)' }}
            >
              ✕
            </Button>
          </div>
        ) : (
          <div>
            <div className="text-5xl mb-4">📚</div>
            <p className="font-semibold" style={{ color: 'var(--sakura-primary)' }}>
              拖拽PDF文件到此处
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--sakura-muted)' }}>
              或点击选择文件（仅支持PDF）
            </p>
          </div>
        )}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
      />

      {pdfFile && (
        <Button
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className="w-full"
          style={{ background: 'var(--sakura-primary)', color: 'white' }}
        >
          {isAnalyzing ? '⏳ AI分析中，请稍候...' : '🔍 AI智能分析'}
        </Button>
      )}

      {/* 分析结果 */}
      {(isAnalyzing || analysisResult) && (
        <div className="sakura-card p-6">
          <div className="flex items-center gap-2 mb-4">
            {isAnalyzing && (
              <div className="w-3 h-3 rounded-full animate-pulse" style={{ background: 'var(--sakura-primary)' }} />
            )}
            <h3 className="font-bold" style={{ color: 'var(--sakura-primary)' }}>
              {isAnalyzing ? 'AI分析中...' : '📊 分析结果'}
            </h3>
          </div>
          {isAnalyzing ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-4 rounded animate-pulse"
                  style={{ background: 'var(--sakura-light)', width: `${70 + i * 10}%` }}
                />
              ))}
            </div>
          ) : (
            <div
              className="rounded-xl p-4 max-h-96 overflow-y-auto"
              style={{ background: 'var(--sakura-light)' }}
            >
              {formatAnalysisResult(analysisResult)}
            </div>
          )}
        </div>
      )}

      {/* 问答区域 */}
      {analysisResult && (
        <div className="sakura-card p-5">
          <h3 className="font-bold mb-3" style={{ color: 'var(--sakura-primary)' }}>
            💬 向AI提问关于本书的问题
          </h3>
          <div className="flex gap-3 mb-4">
            <Input
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder="例：这本书的主要内容是什么？有哪些重要语法？"
              style={{ borderColor: 'var(--sakura-border)' }}
              onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
            />
            <Button
              onClick={handleAskQuestion}
              disabled={isAsking || !customQuestion.trim()}
              style={{ background: 'var(--sakura-accent)', color: 'white', minWidth: 80 }}
            >
              {isAsking ? '回答中...' : '提问'}
            </Button>
          </div>
          {qaResult && (
            <div className="rounded-xl p-4" style={{ background: '#E8F4F8' }}>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--sakura-text)', whiteSpace: 'pre-wrap' }}>
                {qaResult}
              </p>
            </div>
          )}
        </div>
      )}

      {!pdfFile && (
        <div className="sakura-card p-8 text-center">
          <div className="text-4xl mb-3">📚</div>
          <p className="font-semibold mb-2" style={{ color: 'var(--sakura-text)' }}>
            用AI分析日语书籍
          </p>
          <div className="text-sm space-y-1" style={{ color: 'var(--sakura-muted)' }}>
            <p>📖 提取重要单词和词汇</p>
            <p>✏️ 解析语法要点</p>
            <p>💬 支持就书籍内容提问</p>
          </div>
        </div>
      )}
    </div>
  );
}