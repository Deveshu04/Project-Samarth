import { useState } from 'react';
import { Key } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearKeys, getDataGovKey, getGeminiKey, saveKeys } from '@/services/apiKeys';

const FIELDS = [
  {
    id: 'gemini',
    label: 'Gemini API key',
    href: 'https://aistudio.google.com/apikey',
    linkText: 'Get a key from Google AI Studio',
  },
  {
    id: 'dataGov',
    label: 'data.gov.in API key',
    href: 'https://www.data.gov.in/apis',
    linkText: 'Get a key from data.gov.in',
  },
] as const;

export default function ApiKeySetup({ onComplete }: { onComplete: () => void }) {
  const [keys, setKeys] = useState({ gemini: getGeminiKey(), dataGov: getDataGovKey() });
  const [isIncomplete, setIsIncomplete] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keys.gemini.trim() || !keys.dataGov.trim()) {
      setIsIncomplete(true);
      return;
    }
    saveKeys(keys.gemini, keys.dataGov);
    onComplete();
  };

  const handleDemo = () => {
    clearKeys();
    onComplete();
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Key className="mx-auto mb-2 h-10 w-10 text-green-700" />
          <CardTitle className="text-2xl">Set up Project Samarth</CardTitle>
          <CardDescription>Add two API keys to query live government data.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6" onSubmit={handleSubmit}>
            {FIELDS.map(({ id, label, href, linkText }) => (
              <div key={id} className="space-y-2">
                <Label htmlFor={id}>{label}</Label>
                <Input
                  id={id}
                  type="password"
                  autoComplete="off"
                  value={keys[id]}
                  onChange={(e) => setKeys({ ...keys, [id]: e.target.value })}
                />
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm text-blue-700 hover:underline"
                >
                  {linkText}
                </a>
              </div>
            ))}
            {isIncomplete && (
              <Alert variant="destructive">
                <AlertDescription>
                  Live data needs both keys. You can use demo mode without them.
                </AlertDescription>
              </Alert>
            )}
            <p className="text-xs text-gray-600">
              Keys are kept in this browser’s local storage and sent only to Google and data.gov.in.
            </p>
            <div className="space-y-3">
              <Button type="submit" className="w-full bg-green-700 hover:bg-green-800">
                Save and continue
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={handleDemo}>
                Use demo mode
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
