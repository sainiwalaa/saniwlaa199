import React, { Suspense, useCallback, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { AssistantContextData } from '../../types/assistant';
import '../../styles/assistant.css';

const LazySainiwalaaAssistant = React.lazy(() => import('./SainiwalaaAssistant'));

interface AssistantLauncherProps {
  context: AssistantContextData;
}

export const AssistantLauncher: React.FC<AssistantLauncherProps> = ({ context }) => {
  const [isOpen, setIsOpen] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleReturnFocus = useCallback(() => {
    if (fabRef.current && fabRef.current.isConnected) {
      fabRef.current.focus();
    }
  }, []);

  return (
    <>
      {!isOpen && (
        <button
          ref={fabRef}
          type="button"
          className="sw-ai-fab"
          aria-label="Open SAINIWALAA AI assistant"
          aria-expanded={isOpen}
          aria-controls="sainiwalaa-ai-panel"
          onClick={() => setIsOpen(true)}
        >
          <Sparkles size={18} color="#f59e0b" />
          <span className="sw-ai-fab-label">SAINIWALAA AI</span>
          <span className="sw-ai-fab-dot" aria-hidden="true" />
        </button>
      )}

      {isOpen && (
        <Suspense
          fallback={
            <div className="sw-ai-fallback-card" role="status" aria-live="polite">
              <Loader2 size={16} className="sw-ai-spinner" />
              <span>Opening SAINIWALAA AI…</span>
            </div>
          }
        >
          <LazySainiwalaaAssistant
            context={context}
            onClose={handleClose}
            onReturnFocus={handleReturnFocus}
          />
        </Suspense>
      )}
    </>
  );
};
