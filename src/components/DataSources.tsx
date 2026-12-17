import { useState } from 'react';
import { CloudRain, Database, ExternalLink, Wheat } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { DATASETS } from '@/services/datasets';
import { Button } from './ui/button';

const FILTERS = ['all', 'agriculture', 'climate'] as const;

export default function DataSources() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const datasets = DATASETS.filter((d) => filter === 'all' || d.category === filter);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          <Database className="mr-2 h-4 w-4" />
          Data sources
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Data sources</SheetTitle>
          <SheetDescription>The data.gov.in datasets Samarth can query.</SheetDescription>
        </SheetHeader>

        <div className="my-4 flex gap-2">
          {FILTERS.map((name) => (
            <Button
              key={name}
              size="sm"
              variant={filter === name ? 'default' : 'outline'}
              aria-pressed={filter === name}
              className="capitalize"
              onClick={() => setFilter(name)}
            >
              {name}
            </Button>
          ))}
        </div>

        <ul className="space-y-3">
          {datasets.map((dataset) => {
            const Icon = dataset.category === 'climate' ? CloudRain : Wheat;
            return (
              <li key={dataset.id} className="rounded-lg border p-4">
                <a
                  href={dataset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 text-sm font-medium text-gray-800 hover:underline"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                  <span className="flex-1">{dataset.title}</span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
                </a>
                <p className="mt-1 text-xs text-gray-600">{dataset.description}</p>
                <p className="mt-2 text-xs text-gray-500">
                  {dataset.organization} · {dataset.coverage}
                </p>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
