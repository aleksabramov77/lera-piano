const SITES: [url: string, name: string, about: string][] = [
  [
    'https://musescore.com/sheetmusic',
    'MuseScore',
    'огромный каталог переложений для фортепиано; кнопка Download → MIDI (для части нот нужен вход)',
  ],
  ['https://bitmidi.com/', 'BitMidi', 'поиск по названию, скачивание без регистрации'],
  ['https://onlinesequencer.net/sequences', 'Online Sequencer', 'много свежих хитов; на странице мелодии — Export → MIDI'],
  ['https://freemidi.org/', 'FreeMIDI', 'популярные песни по жанрам и исполнителям'],
  ['https://www.midiworld.com/', 'MIDIWorld', 'классика, рок и поп'],
];

/** Справка «Где взять MIDI»: современные песни защищены авторским правом, поэтому их нет во встроенной библиотеке. */
export function MidiHelp() {
  return (
    <div className="midi-help">
      <b>Где взять MIDI-файлы с современными песнями</b>
      <p>
        Найдите песню по названию и добавьте к запросу «midi» или «piano midi», скачайте файл .mid и откройте его кнопкой «Открыть
        MIDI-файл». Файл сохранится в «Мои мелодии» в этом браузере. Удобнее всего брать «piano»-версии: в них меньше лишних дорожек.
      </p>
      <ul>
        {SITES.map(([url, name, about]) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>{' '}
            — {about}
          </li>
        ))}
      </ul>
      <p>
        Что сейчас популярно в TikTok (конец 2026): Ariana Grande — «hate that i made you love me» (песня года TikTok), KATSEYE — «PINKY
        UP», «Jingle Bell Rock Brazil» (DJ Paul Bigata), Pink Floyd — «Time». Эти песни защищены авторским правом, поэтому их нет во
        встроенной библиотеке: MIDI-переложения берите на сайтах выше, для занятий в классе.
      </p>
      <p>
        Классика, которая тоже часто звучит в TikTok («Лунный свет», «Гимнопедия», «Лунная соната», «Для Элизы» и другие), уже есть в
        разделе «Классика целиком» — эти ноты в общественном достоянии.
      </p>
      <p className="hint">Барабаны из файла пропускаются. Если мелодия слишком плотная, включите «Играю сам» и уменьшите темп.</p>
    </div>
  );
}
