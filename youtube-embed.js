/* Trail & Terrain homepage YouTube player.
   Uses one IFrame API player instance and one sound-button handler. */
(() => {
  'use strict';

  const frame = document.getElementById('hero-youtube');
  const button = document.getElementById('hero-video-sound');
  if (!frame || !button) return;

  const label = button.querySelector('.sound-label');
  const icon = button.querySelector('.sound-icon');
  let player = null;
  let soundOn = false;
  let playerReady = false;
  button.disabled = true;
  button.setAttribute('aria-disabled', 'true');

  function paintButton() {
    button.setAttribute('aria-pressed', String(soundOn));
    button.setAttribute('aria-label', soundOn ? 'Mute video' : 'Turn video sound on');
    if (label) label.textContent = soundOn ? 'Sound on' : 'Sound off';
    if (icon) icon.textContent = soundOn ? '♪' : '◖';
  }

  function handlePlayerReady(event) {
    playerReady = true;
    button.disabled = false;
    button.setAttribute('aria-disabled', 'false');
    event.target.mute();
    event.target.playVideo();
  }

  function initPlayer() {
    if (player || !window.YT || typeof window.YT.Player !== 'function') return;

    player = new window.YT.Player(frame, {
      events: {
        onReady: handlePlayerReady,
        onStateChange(event) {
          // The playlist parameter loops the video; this is a fallback.
          if (event.data === window.YT.PlayerState.ENDED) {
            event.target.seekTo(0);
            event.target.playVideo();
          }
        },
        onError(event) {
          console.warn('Trail & Terrain hero video could not be played. YouTube error:', event.data);
          button.disabled = true;
          button.setAttribute('aria-disabled', 'true');
          if (label) label.textContent = 'Video unavailable';
          button.setAttribute('aria-label', 'Video unavailable');
        }
      }
    });
  }

  button.addEventListener('click', () => {
    if (!playerReady || !player) return;

    soundOn = !soundOn;
    if (soundOn) {
      player.unMute();
      player.setVolume(100);
      player.playVideo();
    } else {
      player.mute();
    }
    paintButton();
  });

  paintButton();

  // Preserve any other page callback, but initialize this player only once.
  const previousReadyCallback = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    try {
      if (typeof previousReadyCallback === 'function') previousReadyCallback();
    } finally {
      initPlayer();
    }
  };

  if (window.YT && typeof window.YT.Player === 'function') {
    initPlayer();
  } else if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    const apiScript = document.createElement('script');
    apiScript.src = 'https://www.youtube.com/iframe_api';
    apiScript.async = true;
    document.head.appendChild(apiScript);
  }
})();
