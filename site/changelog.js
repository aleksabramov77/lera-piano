// Номер версии в углу экрана и история изменений: самая новая версия сверху.
// Новую версию добавляйте в начало списка.
const CHANGELOG = [
  {
    version: '1.6.0',
    date: '21.12.2026',
    items: [
      'Новая раскладка клавиатуры компьютера: один верхний ряд. Q W E R T Y U I O P [ ] \\ — белые клавиши, Q — самая левая «до». Цифры 2 3 5 6 7 9 0 = и Backspace — чёрные. Получается почти 2 октавы: от «до» до «ля» следующей октавы. Стрелки ← → сдвигают ряд на октаву.',
    ],
  },
  {
    version: '1.5.2',
    date: '21.12.2026',
    items: [
      'Высота и положение клавиатуры больше не прыгают при переключении «Играть», «Подсказки» и «Обучение»: панель режима сверху больше не сжимает клавиатуру.',
    ],
  },
  {
    version: '1.5.1',
    date: '21.12.2026',
    items: [
      'Клавиатура больше не меняет размер и положение сама при переходе между режимами: как настроили, так и остаётся во всех режимах. Подогнать размер под упражнение можно кнопкой «✋ В одну руку» или галочкой «Подгонять размер» (по умолчанию выключена).',
    ],
  },
  {
    version: '1.5.0',
    date: '21.12.2026',
    items: [
      '«🖐 Пальцы»: на падающих нотах и подсвеченных клавишах написано, каким пальцем нажимать. L — левая рука, R — правая; 1 большой, 2 указательный, 3 средний, 4 безымянный, 5 мизинец (например, R1 — большой палец правой руки).',
      'Клавиатура компьютера задействована целиком. Левая рука: нижний ряд Z X C V B N M , . / и над ним S D G H J L ; (чёрные клавиши). Правая рука: ряд Q W E R T Y U I O P [ ] и цифры 2 3 5 6 7 9 0 = (чёрные). В ⚙ можно выбрать, на 1 или 2 октавы правая рука выше левой.',
      'Клавиши всегда заполняют всю ширину клавиатуры, пустых полос по краям больше нет. «↔ Вписать» растягивает клавиатуру на всю ширину экрана, а «+» увеличивает клавиши без ограничения, вплоть до одной клавиши на всю ширину.',
      'Пальцы подбираются автоматически для всех мелодий и для открытых MIDI-файлов: ноты ниже «До» первой октавы в MIDI играет левая рука.',
    ],
  },
  {
    version: '1.4.0',
    date: '21.12.2026',
    items: [
      'Новая группа «Аккорды двумя руками»: левая рука играет бас (основной тон и квинту), правая — аккорд. 6 последовательностей: C–Am–F–G, Am–F–C–G, Em–C–G–D, A–D–E–A, Dm–G–C–Am, Канон Пахельбеля.',
      'Над падающими аккордами подписано их название, а в углу видно: какие аккорды были, какой сейчас и какой дальше.',
    ],
  },
  {
    version: '1.3.0',
    date: '21.12.2026',
    items: [
      '«⌨ Как ноутбук»: клавиши размером с клавиши ноутбука, на них подписаны буквы, играть можно прямо с клавиатуры компьютера. Стрелки ← → сдвигают на октаву.',
      'Три режима падающих нот: «🔊 Показ» — мелодия играет сама, «✋ Ждать нажатия» — ноты ждут, пока нажмёшь, «🎹 Играю сам» — ноты идут не останавливаясь, звучат только нажатые клавиши.',
      '«📂 Открыть MIDI»: любой .mid файл превращается в падающие ноты и сохраняется в «Мои мелодии».',
      '«❓ Где взять MIDI»: сайты, где скачать современные песни, и что сейчас популярно в TikTok.',
      'Номер версии в углу и эта история изменений.',
    ],
  },
  {
    version: '1.2.0',
    date: '21.12.2026',
    items: ['Звук настоящего рояля (записи Yamaha C5, Salamander Grand Piano) вместо синтезатора. Работает и без интернета.'],
  },
  {
    version: '1.1.0',
    date: '21.12.2026',
    items: [
      'Пианино открывается по ссылке aleksabramov77.github.io/lera-piano в Edge или Chrome.',
      'Можно установить как приложение (значок «Установить» в адресной строке). После первого открытия работает без интернета.',
    ],
  },
  {
    version: '1.0.0',
    date: '20.12.2026',
    items: [
      'Клавиатура на 88 клавиш, игра несколькими пальцами сразу.',
      'Замок 🔒: в режиме настройки клавиатуру можно двигать и растягивать, кнопки + и − меняют размер клавиш.',
      'Педаль: выключена, полусустейн, максимальный сустейн; кнопка «Держать» и пробел.',
      'Подсказки: подсветка клавиш, наклейки, гаммы, сохранённые наборы.',
      'Доска для заметок: перо, маркер, ластик, страницы, листочки; можно двигать и скрыть.',
      'Обучение: аккорды с пальцами и подгонкой «в одну руку», падающие ноты, библиотека мелодий, свои мелодии.',
    ],
  },
];

(() => {
  const css = document.createElement('style');
  css.textContent = `
  .app-version{position:fixed;right:.5rem;bottom:.3rem;z-index:150;font-size:.7rem;color:#16202e;opacity:.35;cursor:pointer;user-select:none;background:none;border:0;padding:.2rem;min-width:0;min-height:0}
  .app-version:hover{opacity:.8}
  .changelog{position:fixed;inset:0;z-index:300;background:#0a101c8c;display:grid;place-items:center}
  .changelog>div{background:#fff;border-radius:1rem;width:min(40rem,94vw);max-height:85vh;overflow:auto;padding:1rem 1.4rem;font-size:1rem}
  .changelog h2{margin:.2rem 0 .6rem}.changelog h3{margin:1rem 0 .3rem}.changelog h3 small{color:#5b6a7e;font-weight:400}
  .changelog li{margin:.25rem 0}.changelog .close{float:right}`;
  document.head.append(css);
  const latest = CHANGELOG[0];
  const tag = document.createElement('button');
  tag.className = 'app-version';
  tag.textContent = `v${latest.version}`;
  tag.title = 'Что нового';
  tag.addEventListener('click', () => {
    const wrap = document.createElement('div');
    wrap.className = 'changelog';
    const box = document.createElement('div');
    const close = document.createElement('button');
    close.className = 'close';
    close.textContent = '✕ Закрыть';
    close.addEventListener('click', () => wrap.remove());
    const h = document.createElement('h2');
    h.textContent = 'Что нового';
    box.append(close, h);
    for (const v of CHANGELOG) {
      const h3 = document.createElement('h3');
      h3.innerHTML = `Версия ${v.version} <small>— ${v.date}</small>`;
      const ul = document.createElement('ul');
      for (const it of v.items) {
        const li = document.createElement('li');
        li.textContent = it;
        ul.append(li);
      }
      box.append(h3, ul);
    }
    wrap.append(box);
    wrap.addEventListener('pointerdown', (e) => e.target === wrap && wrap.remove());
    document.body.append(wrap);
    box.scrollTop = 0; // самая новая версия — первая
  });
  document.body.append(tag);
})();
