document.querySelectorAll('.bz-video-player').forEach((player) => {
  const video = player.querySelector('video');
  const button = player.querySelector('.bz-video-play');
  if (!video || !button) return;

  const updateButton = () => {
    button.hidden = !video.paused && !video.ended;
  };

  button.addEventListener('click', async () => {
    try {
      await video.play();
      video.focus({ preventScroll: true });
    } catch {
      updateButton();
    }
  });

  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  video.addEventListener('ended', updateButton);
  video.addEventListener('error', updateButton);
  updateButton();
});
