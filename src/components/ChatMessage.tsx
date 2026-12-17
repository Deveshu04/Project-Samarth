import { lazy, Suspense } from 'react';
import Markdown from 'react-markdown';
import { Badge } from '@/components/ui/badge';
import type { Answer } from '@/types';

const DataChart = lazy(() => import('./DataChart'));

export type Message =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; answer: Answer };

export function AssistantRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-700 text-sm text-white"
      >
        S
      </span>
      <div className="min-w-0 max-w-2xl flex-1 rounded-2xl rounded-tl-none bg-gray-100 px-4 py-3 text-sm text-gray-800">
        {children}
      </div>
    </div>
  );
}

export default function ChatMessage({ message }: { message: Message }) {
  if (message.role === 'user') {
    return (
      <p
        data-question
        className="ml-auto w-fit scroll-mt-4 max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-none bg-green-100 px-4 py-3 text-sm text-green-950"
      >
        {message.text}
      </p>
    );
  }

  const { text, chart, citations, isSample } = message.answer;
  return (
    <AssistantRow>
      {isSample && chart && (
        <Badge className="mb-2 bg-amber-100 text-amber-900 hover:bg-amber-100">
          Sample data, not real figures
        </Badge>
      )}
      <div className="space-y-2 [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
        <Markdown>{text}</Markdown>
      </div>
      {chart && (
        <Suspense fallback={<div className="mt-4 h-72 rounded-xl border bg-white" />}>
          <DataChart chart={chart} />
        </Suspense>
      )}
      {citations.length > 0 && (
        <div className="mt-4 border-t border-gray-200 pt-3 text-xs">
          <p className="mb-1 font-semibold text-gray-600">
            {isSample ? 'Datasets used in live mode' : 'Sources'}
          </p>
          <ul className="space-y-1">
            {citations.map(({ title, url }) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:underline"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AssistantRow>
  );
}
