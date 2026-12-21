import { Volume2 } from 'lucide-react';
import { useLearning } from '@/entities/lesson';
import { ChordPicker } from '@/features/chord-picker';
import { playNotes } from '@/shared/audio';
import { chordNotes, chordSymbol, chordTitleRu } from '@/shared/lib/music';
import { MenuButton } from '@/shared/ui';
import { FingersToggle, MoreMenu } from './common';

/** Панель режима «Аккорды». */
export function ChordsBar() {
  const chord = useLearning((s) => s.chord);
  const inversion = useLearning((s) => s.inversion);
  const notes = () => chordNotes(chord, inversion);
  return (
    <>
      <MenuButton
        label={
          <>
            <b>{chordSymbol(chord)}</b>
            <small>{chordTitleRu(chord)}</small>
          </>
        }
        title="Выбрать аккорд"
        className="chord-btn"
        popoverClassName="popover-wide"
        testId="chord-menu"
        caret
      >
        <ChordPicker />
      </MenuButton>
      <button type="button" className="primary" data-testid="chord-listen" onClick={() => playNotes(notes())}>
        <Volume2 />
        <span className="lbl-keep">Прослушать</span>
      </button>
      <FingersToggle />
      <span className="bar-spacer" />
      <MoreMenu notes={notes} />
    </>
  );
}
