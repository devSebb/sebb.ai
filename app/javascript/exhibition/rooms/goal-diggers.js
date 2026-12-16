(function(){
  /* The film is five recordings of the live game. core.js runs the chapters and sets .run on the film
     while it is on screen and not paused; this plays the active clip from its start and pauses the rest. */
  var root = document.getElementById('goal-diggers'); if (!root) return;
  var film = root.querySelector('[data-film]'); if (!film) return;
  var clips = [].slice.call(film.querySelectorAll('.gd-clip')), scenes = [].slice.call(film.querySelectorAll('.stage > .scene'));
  var on = Math.max(0, scenes.findIndex(function(s){ return s.classList.contains('on'); }));

  function sync(){
    var run = film.classList.contains('run');
    clips.forEach(function(v, i){
      /* only the active clip and the next one are fetched, and only once the film has played */
      if (run && (i === on || i === (on + 1) % clips.length)) v.preload = 'auto';
      if (run && i === on){
        /* a clip that cannot play keeps showing its poster */
        var p = v.play(); if (p) p.catch(function(){});
      } else v.pause();
    });
  }

  film.addEventListener('scenechange', function(e){
    on = scenes.indexOf(e.detail.scene);
    if (clips[on]) clips[on].currentTime = 0;
    sync();
  });
  new MutationObserver(sync).observe(film, { attributes: true, attributeFilter: ['class'] });
  sync();
})();
