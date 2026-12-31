import type { UnoCardView as UnoCardModel } from "../../services/lobbyApi";

const COLOR_CLASS: Record<string, string> = {
  RED: "uno-card--red",
  YELLOW: "uno-card--yellow",
  GREEN: "uno-card--green",
  BLUE: "uno-card--blue",
  WILD: "uno-card--wild",
};

function face(card: UnoCardModel): string {
  switch (card.rank) {
    case "SKIP":
      return "⊘";
    case "REVERSE":
      return "⇄";
    case "DRAW_TWO":
      return "+2";
    case "WILD":
      return "W";
    case "WILD_DRAW_FOUR":
      return "+4";
    default:
      return card.label;
  }
}

export default function UnoCardView({
  card,
  playable,
  faceDown,
  onClick,
}: {
  card?: UnoCardModel | null;
  playable?: boolean;
  faceDown?: boolean;
  onClick?: () => void;
}) {
  if (faceDown || !card) {
    return <div className="uno-card uno-card--back" aria-hidden="true">UNO</div>;
  }
  const className = [
    "uno-card",
    COLOR_CLASS[card.color] ?? "uno-card--wild",
    playable ? "is-playable" : "",
    onClick ? "is-button" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const body = (
    <>
      <span className="uno-card__corner">{face(card)}</span>
      <span className="uno-card__face">{face(card)}</span>
      <span className="uno-card__corner uno-card__corner--flip">{face(card)}</span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} data-card-id={card.id} disabled={!playable}>
        {body}
      </button>
    );
  }
  return <div className={className}>{body}</div>;
}
