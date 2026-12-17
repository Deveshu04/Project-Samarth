import { KeyRound, LeafyGreen } from 'lucide-react';
import { Button } from './ui/button';
import DataSources from './DataSources';

export default function Header({ onEditKeys }: { onEditKeys: () => void }) {
  return (
    <header className="container mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5">
      <div>
        <div className="flex items-center gap-3">
          <LeafyGreen className="h-7 w-7 text-green-700" />
          <h1 className="relative text-2xl font-bold text-gray-800">
            Project Samarth
            <span className="absolute -bottom-1 left-0 h-1 w-full bg-gradient-to-r from-orange-400 via-white to-green-500" />
          </h1>
        </div>
        <p className="mt-2 text-sm text-gray-600">
          Ask questions about India’s farms and rainfall, answered from open government data.
        </p>
      </div>
      <div className="flex gap-2">
        <DataSources />
        <Button variant="outline" onClick={onEditKeys}>
          <KeyRound className="mr-2 h-4 w-4" />
          API keys
        </Button>
      </div>
    </header>
  );
}
