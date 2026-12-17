import { useState } from 'react';
import ApiKeySetup from '@/components/ApiKeySetup';
import ChatInterface from '@/components/ChatInterface';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { isLiveMode } from '@/services/apiKeys';

const SETUP_DONE = 'samarth_setup_done';

export default function App() {
  const [showSetup, setShowSetup] = useState(
    () => !isLiveMode() && !localStorage.getItem(SETUP_DONE)
  );

  const completeSetup = () => {
    localStorage.setItem(SETUP_DONE, 'true');
    setShowSetup(false);
  };

  return (
    <div className="bg-gradient-to-br from-white via-blue-50/30 to-green-50/30">
      {showSetup ? (
        <ApiKeySetup onComplete={completeSetup} />
      ) : (
        <div className="flex h-dvh flex-col">
          <Header onEditKeys={() => setShowSetup(true)} />
          <main className="container mx-auto flex min-h-0 max-w-5xl flex-1 flex-col px-4">
            <ChatInterface isLive={isLiveMode()} />
          </main>
          <Footer />
        </div>
      )}
    </div>
  );
}
