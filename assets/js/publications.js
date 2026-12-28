/* Search and filters for the Publications page. Without JavaScript the full list still shows. */
(function () {
  var form = document.getElementById('pub-tools');
  if (!form) return;

  var search = document.getElementById('pub-search');
  var type = document.getElementById('pub-type');
  var count = document.getElementById('pub-count');
  var clear = document.getElementById('pub-clear');
  var empty = document.getElementById('pub-empty');
  var buttons = [].slice.call(form.querySelectorAll('.pub-topic'));
  var years = [].slice.call(document.querySelectorAll('.pub-year'));
  var topic = '';

  function plain(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'");
  }

  var items = [].slice.call(document.querySelectorAll('.pub')).map(function (el) {
    var year = el.parentNode.parentNode.querySelector('.pub-year__title').textContent;
    var topics = el.getAttribute('data-topics').split(' ');
    return { el: el, type: el.getAttribute('data-type'), topics: topics, text: plain(el.textContent + ' ' + year) };
  });

  function setTopic(value) {
    topic = buttons.some(function (b) { return b.getAttribute('data-topic') === value; }) ? value : '';
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-topic') === topic));
    });
  }

  function apply() {
    var words = plain(search.value).split(/\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (item) {
      var match = (!topic || item.topics.indexOf(topic) !== -1) &&
        (!type.value || item.type === type.value) &&
        words.every(function (w) { return item.text.indexOf(w) !== -1; });
      item.el.hidden = !match;
      if (match) shown++;
    });
    years.forEach(function (y) { y.hidden = !y.querySelector('.pub:not([hidden])'); });

    var filtered = Boolean(words.length || topic || type.value);
    count.textContent = filtered ? 'Showing ' + shown + ' of ' + items.length + ' publications' : items.length + ' publications';
    clear.hidden = !filtered;
    empty.hidden = shown > 0;

    var params = new URLSearchParams();
    if (search.value.trim()) params.set('q', search.value.trim());
    if (topic) params.set('topic', topic);
    if (type.value) params.set('type', type.value);
    var query = params.toString();
    try {
      history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
    } catch (e) { /* file previews do not allow this */ }
  }

  var start = new URLSearchParams(location.search);
  search.value = start.get('q') || '';
  type.value = start.get('type') || '';
  if (type.selectedIndex < 0) type.value = '';
  setTopic(start.get('topic') || '');

  search.addEventListener('input', apply);
  type.addEventListener('change', apply);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setTopic(b.getAttribute('data-topic')); apply(); });
  });
  clear.addEventListener('click', function () {
    search.value = ''; type.value = ''; setTopic(''); apply(); search.focus();
  });

  form.hidden = false;
  apply();
})();
