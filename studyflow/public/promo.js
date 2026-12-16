const promo = document.querySelector('#promo')
const film = promo.querySelector('video')
document.querySelector('#watch-promo').onclick = () => {
  promo.showModal()
  // Keep the media off the network until the visitor chooses to play it.
  if (!film.hasAttribute('src')) {
    film.poster = 'studyflow-cover.webp'
    film.src = 'studyflow.mp4'
  }
  film.play().catch(() => {
    // Native controls remain available if a browser requires a second tap.
  })
}
promo.querySelector('button').onclick = () => promo.close()
promo.onclose = () => {
  film.pause()
  film.currentTime = 0
  promo.querySelector('details').open = false
}
film.addEventListener('error', () => {
  const fallback = document.createElement('a')
  fallback.href = 'studyflow.mp4'
  fallback.textContent = 'Open the video directly'
  film.after(fallback)
}, {once:true})
