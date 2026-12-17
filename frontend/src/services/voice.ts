export type SupportedLang = 'hi' | 'en' | 'mr';

const LANG_CODES: Record<SupportedLang, string> = {
  hi: 'hi-IN',
  en: 'en-IN',
  mr: 'mr-IN',
};

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakText(text: string, lang: SupportedLang, onStart?: () => void, onEnd?: () => void): void {
  if (!isSpeechSynthesisSupported()) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = LANG_CODES[lang] || 'hi-IN';
  utterance.rate = 0.98;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeechRecognizerHandle {
  stop: () => void;
}

export function startListening(
  lang: SupportedLang,
  onInterim: (text: string) => void,
  onFinal: (text: string) => void,
  onError: (errMsg: string) => void
): SpeechRecognizerHandle | null {
  if (!isSpeechRecognitionSupported()) {
    onError('Browser speech recognition is not supported. Please type your message below.');
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const recognition = new SpeechRec();
  recognition.lang = LANG_CODES[lang] || 'hi-IN';
  recognition.interimResults = true;
  recognition.continuous = false;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onresult = (event: any) => {
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalText += transcript;
      } else {
        interim += transcript;
      }
    }
    if (interim) onInterim(interim);
    if (finalText) onFinal(finalText);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onerror = (event: any) => {
    if (event.error === 'not-allowed') {
      onError('Microphone permission denied. Please allow microphone access or use text input.');
    } else if (event.error === 'no-speech') {
      onError('No speech detected. Please try again or type your question.');
    } else {
      onError(`Voice input error (${event.error}). You can type your message below.`);
    }
  };

  recognition.start();
  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
  };
}
