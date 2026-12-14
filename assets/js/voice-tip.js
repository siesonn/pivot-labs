/* Speak instead of type (owner chose the hint line, December 14, 2026). The site never listens: the tip names
   the device's own dictation, so nothing leaves the page and the privacy line stays true. One line per device:
   phones and tablets tap the keyboard microphone, a Mac uses Edit > Start Dictation or the microphone key,
   Windows uses the Windows key and H, anything else gets a general line. The guided planner adds the tip after
   the first typed box of each step; board tools hold an empty <p data-voice-tip> that this fills. */
(function () {
  'use strict';
  const TIPS = {
    touch: 'Tip: on a phone or tablet, tap the microphone on your keyboard to speak instead of type.',
    mac: 'Tip: to speak instead of type, choose Edit > Start Dictation, or press the microphone key.',
    windows: 'Tip: to speak instead of type, press the Windows key and H together.',
    other: 'Tip: you can speak instead of type with your device’s dictation.'
  };

  function device() {
    const nav = window.navigator;
    const platform = (nav.userAgentData && nav.userAgentData.platform) || nav.platform || nav.userAgent || '';
    const mm = window.matchMedia ? q => window.matchMedia(q).matches : () => false;
    // iPads ask for the desktop site and call themselves a Mac, so count touch points too.
    if (/Mac/i.test(platform) && nav.maxTouchPoints > 1) return 'touch';
    if (/iPhone|iPad|iPod|Android/i.test(platform + ' ' + nav.userAgent)) return 'touch';
    if (mm('(pointer: coarse)') && !mm('(any-pointer: fine)')) return 'touch';
    if (/Mac/i.test(platform)) return 'mac';
    if (/Win/i.test(platform)) return 'windows';
    return 'other';
  }

  window.voiceTipText = function () { return TIPS[device()]; };

  function fill() {
    document.querySelectorAll('[data-voice-tip]').forEach(p => { p.textContent = window.voiceTipText(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})();
