import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { EXAMPLE_PROMPTS } from '@/services/demo';
import { processQuery } from '@/services/queryProcessor';
import type { Answer } from '@/types';
import ChatMessage, { AssistantRow, type Message } from './ChatMessage';

const plainAnswer = (text: string): Answer => ({ text, citations: [], isSample: false });

const GREETING: Message = {
  id: 0,
  role: 'assistant',
  answer: plainAnswer(
    'Hello, I’m Samarth. Ask me about crop production, rainfall, mandi prices or national yields in India.'
  ),
};

export default function ChatInterface({ isLive }: { isLive: boolean }) {
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const questions = scrollRef.current?.querySelectorAll('[data-question]');
    const latest = questions?.item(questions.length - 1);
    latest?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [messages, isLoading]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || isLoading) return;

    setMessages((prev) => [...prev, { id: prev.length, role: 'user', text }]);
    setInput('');
    setIsLoading(true);

    let answer: Answer;
    try {
      answer = await processQuery(text);
    } catch (error) {
      console.error(error);
      const reason = error instanceof Error ? error.message : 'Unknown error.';
      answer = plainAnswer(`I couldn’t answer that. ${reason}`);
    }
    setMessages((prev) => [...prev, { id: prev.length, role: 'assistant', answer }]);
    setIsLoading(false);
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-200 bg-white shadow-sm">
      {!isLive && (
        <p className="rounded-t-2xl border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
          Demo mode: answers use made-up sample figures. Add your API keys for live data.
        </p>
      )}

      <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6" aria-live="polite">
        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))}
        {isLoading && (
          <AssistantRow>
            <span className="animate-pulse text-gray-500">Reading the data…</span>
          </AssistantRow>
        )}
      </div>

      <div className="border-t border-gray-200 p-4">
        <div className="mb-3 flex gap-2 overflow-x-auto sm:flex-wrap">
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isLoading}
              onClick={() => ask(prompt)}
              className="shrink-0 rounded-full border px-3 py-1 text-xs text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <Textarea
            aria-label="Your question"
            placeholder="Ask about crops, rainfall or prices"
            className="max-h-32 min-h-[44px] resize-none"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            className="h-11 w-11 shrink-0 bg-green-700 hover:bg-green-800"
            disabled={isLoading || !input.trim()}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </section>
  );
}
