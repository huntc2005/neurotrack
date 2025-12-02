export const VoiceService = {
  speak: (text: string) => {
    if (!window.speechSynthesis) return;
    
    // Cancel current speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.9; // Slower for elderly
    utterance.pitch = 1.0;
    
    // Try to find a Vietnamese voice
    const voices = window.speechSynthesis.getVoices();
    const vnVoice = voices.find(v => v.lang.includes('vi'));
    if (vnVoice) utterance.voice = vnVoice;

    window.speechSynthesis.speak(utterance);
  },

  stop: () => {
      window.speechSynthesis.cancel();
  }
};
