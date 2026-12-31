import type { ReactNode } from "react";

export type PortraitCard = {
  id: string;
  title: string;
  character: string;
  portrait: string;
  line: string;
};

export function AnimePortraitStage({
  eyebrow,
  headline,
  copy,
  cards,
  selectedId,
  onSelect,
  onBack,
  backLabel = "Back to the greetings",
  renderFx,
}: {
  eyebrow: string;
  headline: string;
  copy: string;
  cards: PortraitCard[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBack: () => void;
  backLabel?: string;
  renderFx: (id: string) => ReactNode;
}) {
  const selected = cards.find((card) => card.id === selectedId) ?? null;

  if (selected) {
    return (
      <div className={`leader-character anime-${selected.id}`} role="dialog" aria-labelledby="portrait-character-name">
        <div className={`leader-fx fx-${selected.id}`} aria-hidden="true">
          {renderFx(selected.id)}
        </div>
        <img
          className="leader-character-art"
          src={selected.portrait}
          alt={`Portrait of ${selected.character}`}
        />
        <div className="leader-speech">
          <h3 id="portrait-character-name">{selected.character}</h3>
          <p>{selected.line}</p>
        </div>
        <button type="button" className="leader-back" onClick={onBack}>
          {backLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="leader-after">
      <span className="leader-kicker">{eyebrow}</span>
      <p className="leader-display-title">{headline}</p>
      <p className="leader-after-copy">{copy}</p>
      <div className="leader-anime-grid">
        {cards.map(({ id, title, character, portrait }) => (
          <button
            key={id}
            type="button"
            className={`leader-anime-btn anime-${id}`}
            onClick={() => onSelect(id)}
          >
            <img className="leader-anime-art" src={portrait} alt="" />
            <strong>{character}</strong>
            <span>{title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
